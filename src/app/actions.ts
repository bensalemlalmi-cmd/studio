'use server';

import { redirect } from 'next/navigation';
import { createSession, deleteSession, getSession } from '@/lib/auth';
import { z } from 'zod';
import type { DeliveryNoteItem, PurchaseOrderItem, Report, InventoryItem, User, DeliveryNote, PurchaseOrder, CancellationNote, InventoryCountReport, CountedItemForReport, Store } from '@/lib/types';
import { revalidatePath } from 'next/cache';
import { adminDb } from '@/lib/firebase-admin';
import admin from 'firebase-admin';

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
