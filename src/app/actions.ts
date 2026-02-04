'use server';

import { redirect } from 'next/navigation';
import { createSession, deleteSession, getSession } from '@/lib/auth';
import { z } from 'zod';
import type { DeliveryNoteItem, PurchaseOrderItem, Report, InventoryItem, User, DeliveryNote, PurchaseOrder, CancellationNote, InventoryCountReport, CountedItemForReport, Store, ConsumptionReportItem } from '@/lib/types';
import { revalidatePath } from 'next/cache';
import { adminDb, adminAuth } from '@/lib/firebase-admin';
import admin from 'firebase-admin';
import { getDeliveryNotes } from '@/lib/data';

// Helper function to capitalize words, converting slug to name
function capitalize(str: string) {
    return str.replace(/\b\w/g, l => l.toUpperCase());
}

export async function logoutAction() {
  await deleteSession();
  redirect('/login');
}

export async function createSessionAction(user: User) {
    await createSession(user);
}

export async function generateDescriptionAction(itemName: string, category: string) {
    // This will be re-implemented after the Firebase migration.
    return { error: 'AI features are temporarily disabled during migration.' };
}

export async function addUserAction(prevState: any, formData: FormData): Promise<{ success?: boolean; message?: string; errors?: any }> {
    const schema = z.object({
        username: z.string().min(1, 'Username is required.'),
        password: z.string().min(6, 'Password must be at least 6 characters.'),
        role: z.string().min(1, 'Role is required'),
        warehouse: z.string().optional(),
    }).refine(data => {
        if (data.role === 'Employé' && !data.warehouse) {
            return false;
        }
        return true;
    }, {
        message: "Warehouse is required for role 'Employé'",
        path: ['warehouse'],
    });

    const validatedFields = schema.safeParse(Object.fromEntries(formData.entries()));

    if (!validatedFields.success) {
        return {
            errors: validatedFields.error.flatten().fieldErrors,
            message: 'Invalid form data.',
        };
    }

    const { username, password, role, warehouse } = validatedFields.data;
    const email = `${username.trim()}@inventory.system`;

    try {
        // Check if user already exists in Auth
        try {
            await adminAuth.getUserByEmail(email);
            return { message: 'User with this username already exists.' };
        } catch (error: any) {
            if (error.code !== 'auth/user-not-found') {
                throw error; // Re-throw unexpected errors
            }
            // If user not found, proceed to create
        }

        // Create user in Firebase Auth
        const userRecord = await adminAuth.createUser({
            email: email,
            password: password,
            displayName: username.trim(),
        });

        // Create user document in Firestore
        await adminDb.collection('users').doc(userRecord.uid).set({
            email: username.trim(),
            role: role,
            warehouse: role === 'Employé' ? warehouse : '',
        });
        
        revalidatePath('/'); // Revalidate admin dashboard
        return { success: true, message: `User "${username.trim()}" created successfully.` };

    } catch (e: any) {
        console.error('Failed to add user:', e);
        return { message: e.message || 'Database error: Failed to add user.' };
    }
}


export async function editCategoryAction(prevState: any, formData: FormData): Promise<{ success?: boolean; message?: string; errors?: any }> {
    const schema = z.object({
        oldName: z.string(),
        newName: z.string().min(1, { message: 'New name cannot be empty.' }),
        warehouseId: z.string(),
    });

    const validatedFields = schema.safeParse({
        oldName: formData.get('oldName'),
        newName: formData.get('newName'),
        warehouseId: formData.get('warehouseId'),
    });

    if (!validatedFields.success) {
        return {
            errors: validatedFields.error.flatten().fieldErrors,
            message: 'Invalid form data.',
        };
    }

    const { oldName, newName, warehouseId } = validatedFields.data;

    if (oldName === newName) {
        return { message: 'New name is the same as the old name.', success: true };
    }
    
    const warehouseName = warehouseId.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());

    try {
        const itemsRef = adminDb.collection('inventoryItems');
        const q = itemsRef.where('warehouse', '==', warehouseName).where('category', '==', oldName);
        
        const snapshot = await q.get();

        if (snapshot.empty) {
            return { message: `No items found with category "${oldName}".`, success: true };
        }

        const batch = adminDb.batch();
        snapshot.docs.forEach(document => {
            batch.update(document.ref, { category: newName });
        });

        await batch.commit();

        revalidatePath(`/warehouse/${warehouseId}`);
        return { message: `Successfully renamed category "${oldName}" to "${newName}".`, success: true };

    } catch (e) {
        console.error(e);
        return { message: 'Database error: Failed to update categories.' };
    }
}

export async function importItemsAction(
  items: Omit<InventoryItem, 'id' | 'entryDate' | 'warehouse'>[],
  warehouseName: string
): Promise<{ success: boolean; message: string }> {
  try {
    const batch = adminDb.batch();
    const itemsRef = adminDb.collection('inventoryItems');
    const warehouseSlug = warehouseName.toLowerCase().replace(/ /g, '-');

    items.forEach(item => {
      const docRef = itemsRef.doc(); // Auto-generate ID
      const newItemData = {
        ...item,
        warehouse: warehouseName,
        entryDate: new Date().toISOString(),
      };
      batch.set(docRef, newItemData);
    });

    await batch.commit();

    revalidatePath(`/warehouse/${warehouseSlug}`);
    return {
      success: true,
      message: `${items.length} items imported successfully.`,
    };
  } catch (e) {
    console.error('Import failed:', e);
    return {
      success: false,
      message: 'An error occurred during the import process. Please check the server logs.',
    };
  }
}

export async function saveInventoryCountAction(
  countedItems: CountedItemForReport[],
  warehouseName: string
): Promise<{ success: boolean; message: string; report?: InventoryCountReport }> {
  try {
    const batch = adminDb.batch();
    const itemsRef = adminDb.collection('inventoryItems');

    // 1. Update inventory quantities for items with a difference
    countedItems.forEach(item => {
      if (item.difference !== 0) {
        const itemRef = itemsRef.doc(item.id);
        batch.update(itemRef, { qty: item.countedQty });
      }
    });

    await batch.commit();

    // 2. Create an inventory count report document
    const totalDifferenceValue = countedItems.reduce((acc, item) => acc + (item.difference * item.pmp), 0);
    const reportRef = adminDb.collection('inventoryCounts').doc();

    const reportData: Omit<InventoryCountReport, 'id'> = {
      date: new Date(),
      warehouseName: warehouseName,
      items: countedItems,
      totalDifferenceValue: totalDifferenceValue,
    };
    
    await reportRef.set(reportData);

    const warehouseSlug = warehouseName.toLowerCase().replace(/ /g, '-');
    revalidatePath(`/warehouse/${warehouseSlug}/inventory-count`);
    revalidatePath(`/warehouse/${warehouseSlug}`);
    revalidatePath(`/warehouse/${warehouseSlug}/history`);


    const reportWithId: InventoryCountReport = {
        id: reportRef.id,
        ...reportData
    };
    
    const serializableReport = JSON.parse(JSON.stringify(reportWithId));

    return {
      success: true,
      message: 'Inventory count saved successfully and stock updated.',
      report: serializableReport,
    };

  } catch (e: any) {
    console.error('Failed to save inventory count:', e);
    return {
      success: false,
      message: e.message || 'An error occurred while saving the inventory count.',
    };
  }
}

export async function savePurchaseOrderAction(
  payload: { id?: string; date: Date; items: PurchaseOrderItem[]; warehouseId: string; }
): Promise<{ success: boolean; message?: string; note?: PurchaseOrder; }> {
  try {
    const { id, date, items, warehouseId } = payload;

    if (id) {
      // Update existing order
      const orderRef = adminDb.collection('purchaseOrders').doc(id);
      const orderSnap = await orderRef.get();
      if (!orderSnap.exists) {
        return { success: false, message: 'Purchase Order not found.' };
      }
      
      const existingOrder = orderSnap.data() as PurchaseOrder;
      if (existingOrder.status !== 'pending') {
        return { success: false, message: 'Only pending purchase orders can be edited.' };
      }

      await orderRef.update({
        date: date,
        items: items,
      });

      const updatedNote: PurchaseOrder = {
        id: id,
        date,
        items,
        warehouseId,
        status: 'pending'
      };

      revalidatePath(`/warehouse/${warehouseId}/search-purchase-orders`);
      revalidatePath(`/warehouse/${warehouseId}/purchase-order`);
      revalidatePath(`/warehouse/${warehouseId}/statistics`);


      return {
        success: true,
        message: 'Purchase Order updated successfully.',
        note: JSON.parse(JSON.stringify(updatedNote)),
      };
    } else {
      // Create new order
      const orderRef = adminDb.collection('purchaseOrders').doc();
      const newOrderData: Omit<PurchaseOrder, 'id'> = {
        date: date,
        items: items,
        warehouseId: warehouseId,
        status: 'pending',
      };
      
      await orderRef.set(newOrderData);

      const newNote: PurchaseOrder = {
        id: orderRef.id,
        ...newOrderData
      };
      
      revalidatePath(`/warehouse/${warehouseId}/search-purchase-orders`);
      revalidatePath(`/warehouse/${warehouseId}/statistics`);

      return {
        success: true,
        message: 'Purchase Order created successfully.',
        note: JSON.parse(JSON.stringify(newNote)),
      };
    }
  } catch (e: any) {
    console.error('Failed to save purchase order:', e);
    return {
      success: false,
      message: e.message || 'An error occurred while saving the purchase order.',
    };
  }
}

export async function receivePurchaseOrderAction(orderId: string, warehouseId: string): Promise<{ success: boolean; message: string; }> {
  try {
    const poRef = adminDb.collection('purchaseOrders').doc(orderId);
    const poSnap = await poRef.get();

    if (!poSnap.exists) {
      return { success: false, message: 'Purchase Order not found.' };
    }

    const purchaseOrder = poSnap.data() as PurchaseOrder;

    if (purchaseOrder.status !== 'pending') {
      return { success: false, message: 'This order has already been completed.' };
    }
    
    const warehouseName = warehouseId.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    if(purchaseOrder.warehouseId !== warehouseId) {
        return { success: false, message: 'This purchase order does not belong to this warehouse.' };
    }

    const batch = adminDb.batch();
    const itemsRef = adminDb.collection('inventoryItems');

    for (const poItem of purchaseOrder.items) {
      const q = itemsRef
        .where('warehouse', '==', warehouseName)
        .where('itemName', '==', poItem.itemName)
        .where('category', '==', poItem.category)
        .limit(1);
        
      const itemSnapshot = await q.get();

      if (!itemSnapshot.empty) {
        const itemDoc = itemSnapshot.docs[0];
        const itemData = itemDoc.data() as InventoryItem;
        const oldQty = itemData.qty;
        const newQty = oldQty + poItem.quantity;
        const oldPmp = itemData.pmp;
        const newStockPrice = poItem.unitPrice;
        const newPmp = newQty > 0 ? ((oldQty * oldPmp) + (poItem.quantity * newStockPrice)) / newQty : 0;
        batch.update(itemDoc.ref, { qty: newQty, pmp: newPmp, lastUpdated: new Date().toISOString() });
      } else {
        const newItemRef = itemsRef.doc();
        const newItemData: Omit<InventoryItem, 'id'> = {
          itemName: poItem.itemName,
          category: poItem.category,
          ref: poItem.reference || `${poItem.category.substring(0,3).toUpperCase()}-NEW`,
          barcode: `BC${Date.now().toString().slice(-6)}${Math.floor(Math.random()*100)}`,
          qty: poItem.quantity,
          pmp: poItem.unitPrice,
          warehouse: warehouseName,
          supplier: '',
          entryDate: new Date().toISOString(),
          minStock: 10,
          unit: poItem.unit,
        };
        batch.set(newItemRef, newItemData);
      }
    }
    
    batch.update(poRef, { status: 'completed' });
    
    await batch.commit();
    
    revalidatePath(`/warehouse/${warehouseId}/search-purchase-orders`);
    revalidatePath(`/warehouse/${warehouseId}`);
    revalidatePath(`/warehouse/${warehouseId}/history`);
    revalidatePath(`/warehouse/${warehouseId}/statistics`);

    return { success: true, message: 'Purchase order received and inventory updated.' };

  } catch (e: any) {
    console.error('Failed to receive purchase order:', e);
    return {
      success: false,
      message: e.message || 'An error occurred while receiving the purchase order.',
    };
  }
}

export async function createCancellationNoteAction(
  originalNoteId: string,
  warehouseId: string,
  reason: string,
  itemsToReturnJSON: string
): Promise<{ success: boolean; message: string; cancellationNote?: CancellationNote }> {
  try {
    const itemsToReturn: { inventoryItemId: string, quantity: number }[] = JSON.parse(itemsToReturnJSON);

    const dnRef = adminDb.collection('deliveryNotes').doc(originalNoteId);
    const dnSnap = await dnRef.get();

    if (!dnSnap.exists) {
      return { success: false, message: 'Delivery Note not found.' };
    }
    const deliveryNote = { id: dnSnap.id, ...dnSnap.data() } as DeliveryNote;

    if (deliveryNote.status === 'cancelled') {
        return { success: false, message: 'This delivery note has already been fully cancelled.' };
    }

    const batch = adminDb.batch();
    const itemsRef = adminDb.collection('inventoryItems');
    const returnedItemsForNote: DeliveryNoteItem[] = [];

    let allItemsFullyReturned = true;

    for (const originalItem of (deliveryNote.items || [])) {
        const returned = itemsToReturn.find(i => i.inventoryItemId === originalItem.inventoryItem.id);
        const returnQty = returned?.quantity || 0;

        if(returnQty > 0) {
            const itemRef = itemsRef.doc(originalItem.inventoryItem.id);
            batch.update(itemRef, { qty: admin.firestore.FieldValue.increment(returnQty) });
            returnedItemsForNote.push({ ...originalItem, quantity: returnQty });
        }

        if ((returned?.quantity || 0) < originalItem.quantity) {
            allItemsFullyReturned = false;
        }
    }
    
    const newStatus: DeliveryNote['status'] = allItemsFullyReturned ? 'cancelled' : 'partially-cancelled';

    batch.update(dnRef, { status: newStatus });

    const cancellationNoteRef = adminDb.collection('cancellationNotes').doc();
    const cancellationNoteData: Omit<CancellationNote, 'id'> = {
        date: new Date(),
        originalNoteId: originalNoteId,
        warehouseId: warehouseId,
        reason: reason,
        itemsReturned: returnedItemsForNote,
        beneficiary: deliveryNote.beneficiary
    };
    batch.set(cancellationNoteRef, cancellationNoteData);

    await batch.commit();

    revalidatePath(`/warehouse/${warehouseId}/search-delivery-notes`);
    revalidatePath(`/warehouse/${warehouseId}/history`);
    revalidatePath(`/warehouse/${warehouseId}`);
    
    const finalCancellationNote: CancellationNote = {
        id: cancellationNoteRef.id,
        ...cancellationNoteData,
    };

    return {
      success: true,
      message: 'Delivery note cancelled and stock updated successfully.',
      cancellationNote: JSON.parse(JSON.stringify(finalCancellationNote))
    };

  } catch (e: any) {
    console.error('Failed to create cancellation note:', e);
    return {
      success: false,
      message: e.message || 'An error occurred while creating the cancellation note.',
    };
  }
}

export async function addBeneficiaryAction(prevState: any, formData: FormData): Promise<{ success?: boolean; message?: string; errors?: any }> {
    const schema = z.object({
        name: z.string().min(1, { message: 'Beneficiary name cannot be empty.' }),
        warehouseId: z.string()
    });

    const validatedFields = schema.safeParse({
        name: formData.get('name'),
        warehouseId: formData.get('warehouseId')
    });

    if (!validatedFields.success) {
        return { errors: validatedFields.error.flatten().fieldErrors, message: 'Invalid form data.' };
    }

    const { name, warehouseId } = validatedFields.data;

    try {
        const existing = await adminDb.collection('beneficiaries').where('name', '==', name).limit(1).get();
        if (!existing.empty) {
            return { message: 'Beneficiary with this name already exists.' };
        }

        await adminDb.collection('beneficiaries').add({ name });
        revalidatePath(`/warehouse/${warehouseId}/delivery-note`);
        return { success: true, message: `Beneficiary "${name}" added.` };
    } catch (e) {
        console.error(e);
        return { message: 'Database error: Failed to add beneficiary.' };
    }
}

export async function deleteBeneficiaryAction(id: string, warehouseId: string): Promise<{ success: boolean; message: string }> {
    try {
        await adminDb.collection('beneficiaries').doc(id).delete();
        revalidatePath(`/warehouse/${warehouseId}/delivery-note`);
        return { success: true, message: 'Beneficiary deleted.' };
    } catch (e: any) {
        return { success: false, message: e.message || 'Failed to delete beneficiary.' };
    }
}

export async function saveDeliveryNoteAction(
  payload: { date: Date; beneficiary: string; items: DeliveryNoteItem[]; warehouseId: string; }
): Promise<{ success: boolean; message?: string; note?: DeliveryNote; }> {
  try {
    const { date, beneficiary, items, warehouseId } = payload;
    
    const batch = adminDb.batch();

    const itemsRef = adminDb.collection('inventoryItems');
    for (const item of items) {
        const itemRef = itemsRef.doc(item.inventoryItem.id);
        batch.update(itemRef, {
            qty: admin.firestore.FieldValue.increment(-item.quantity)
        });
    }

    const deliveryNoteRef = adminDb.collection('deliveryNotes').doc();
    const newNoteData: Omit<DeliveryNote, 'id'> = {
      date,
      beneficiary,
      items,
      warehouseId,
      status: 'valid'
    };
    batch.set(deliveryNoteRef, newNoteData);

    await batch.commit();

    const finalNote: DeliveryNote = {
      id: deliveryNoteRef.id,
      ...newNoteData
    };
    
    revalidatePath(`/warehouse/${warehouseId}`);
    revalidatePath(`/warehouse/${warehouseId}/history`);
    revalidatePath(`/warehouse/${warehouseId}/search-delivery-notes`);
    revalidatePath(`/warehouse/${warehouseId}/statistics`);

    return {
      success: true,
      message: 'Delivery Note created successfully.',
      note: JSON.parse(JSON.stringify(finalNote)),
    };
  } catch (e: any) {
    console.error('Failed to save delivery note:', e);
    return {
      success: false,
      message: e.message || 'An error occurred while saving the delivery note.',
    };
  }
}

export async function editDeliveryNoteAction(
  payload: { noteId: string; date: Date; beneficiary: string; items: DeliveryNoteItem[]; warehouseId: string; }
): Promise<{ success: boolean; message?: string; note?: DeliveryNote; }> {
  try {
    const { noteId, date, beneficiary, items, warehouseId } = payload;

    const dnRef = adminDb.collection('deliveryNotes').doc(noteId);
    const dnSnap = await dnRef.get();
    if (!dnSnap.exists) {
        return { success: false, message: 'Delivery Note not found.' };
    }
    const oldNote = dnSnap.data() as DeliveryNote;

    const batch = adminDb.batch();
    const itemsRef = adminDb.collection('inventoryItems');

    // Revert old quantities
    for (const oldItem of oldNote.items) {
        const itemRef = itemsRef.doc(oldItem.inventoryItem.id);
        batch.update(itemRef, { qty: admin.firestore.FieldValue.increment(oldItem.quantity) });
    }

    // Apply new quantities
    for (const newItem of items) {
        const itemRef = itemsRef.doc(newItem.inventoryItem.id);
        batch.update(itemRef, { qty: admin.firestore.FieldValue.increment(-newItem.quantity) });
    }

    const updatedNoteData = { date, beneficiary, items };
    batch.update(dnRef, updatedNoteData);

    await batch.commit();

    const updatedNote: DeliveryNote = {
      id: noteId,
      ...oldNote,
      ...updatedNoteData
    };
    
    revalidatePath(`/warehouse/${warehouseId}`);
    revalidatePath(`/warehouse/${warehouseId}/history`);
    revalidatePath(`/warehouse/${warehouseId}/search-delivery-notes`);

    return {
      success: true,
      message: 'Delivery Note updated successfully.',
      note: JSON.parse(JSON.stringify(updatedNote)),
    };
  } catch (e: any) {
    console.error('Failed to edit delivery note:', e);
    return {
      success: false,
      message: e.message || 'An error occurred while editing the delivery note.',
    };
  }
}


export async function checkLastConsumptionAction(itemId: string, vehicleRegistration: string): Promise<{ success: boolean; lastDate?: string }> {
    try {
        const allNotes = await getDeliveryNotes();
        for (const note of allNotes) {
            const foundItem = (note.items || []).find(item => 
                item.inventoryItem.id === itemId && 
                item.vehicleRegistration === vehicleRegistration
            );

            if (foundItem) {
                return { success: true, lastDate: new Date(note.date).toISOString() };
            }
        }
        return { success: true };
    } catch (e) {
        console.error('Failed to check last consumption:', e);
        return { success: false };
    }
}

export async function generateConsumptionReportAction(prevState: any, formData: FormData): Promise<{ success: boolean; message?: string; report?: Report }> {
  try {
    const startDate = new Date(formData.get('startDate') as string);
    const endDate = new Date(formData.get('endDate') as string);
    const warehouseId = formData.get('warehouseId') as string;
    const filterType = formData.get('filterType') as 'warehouse' | 'vehicle' | 'item' | 'beneficiary';
    const filterValue = formData.get('filterValue') as string;
    
    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
        return { success: false, message: 'Invalid date range.' };
    }

    const allDeliveryNotes = await getDeliveryNotes();
    
    const warehouseName = warehouseId.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());

    const consumptionItems: ConsumptionReportItem[] = [];

    allDeliveryNotes.forEach(note => {
        const noteDate = new Date(note.date);
        if (noteDate >= startDate && noteDate <= endDate && note.warehouseId === warehouseId) {
            
            (note.items || []).forEach(item => {
                let match = false;
                switch(filterType) {
                    case 'warehouse':
                        match = true;
                        break;
                    case 'vehicle':
                        match = item.vehicleRegistration === filterValue;
                        break;
                    case 'item':
                        match = item.inventoryItem.id === filterValue;
                        break;
                    case 'beneficiary':
                        match = note.beneficiary === filterValue;
                        break;
                }

                if (match) {
                    consumptionItems.push({
                        itemName: item.inventoryItem.item_name,
                        category: item.inventoryItem.category,
                        quantity: item.quantity,
                        price: item.inventoryItem.pmp,
                        totalPrice: item.quantity * item.inventoryItem.pmp,
                        unit: item.inventoryItem.unit,
                        deliveryNoteId: note.id,
                        deliveryNoteDate: note.date,
                        vehicleRegistration: item.vehicleRegistration,
                        beneficiary: note.beneficiary,
                    });
                }
            });
        }
    });

    const totalConsumptionValue = consumptionItems.reduce((acc, item) => acc + item.totalPrice, 0);

    const report: Report = {
        startDate,
        endDate,
        warehouseName,
        filter: { type: filterType, value: filterValue },
        items: consumptionItems,
        totalConsumptionValue,
    };

    return { success: true, report: JSON.parse(JSON.stringify(report)) };

  } catch (e: any) {
    console.error(e);
    return { success: false, message: e.message || 'Failed to generate report.' };
  }
}
