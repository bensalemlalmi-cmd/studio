'use server';

import { redirect } from 'next/navigation';
import { createSession, deleteSession } from '@/lib/auth';
import { getUser, addStore, deleteStore, addUser, deleteUser, editUser, addInventoryItem, updateInventoryItem, deleteInventoryItem, addBeneficiary, deleteBeneficiary, addVehicle, deleteVehicle, saveDeliveryNote, getLastConsumptionDate, addSupplier, deleteSupplier, savePurchaseOrder, getConsumptionReport, getStoreByName, addUnit, deleteUnit, addMultipleInventoryItems, updateDeliveryNote, createCancellationNote, saveInventoryCount, receivePurchaseOrder, editCategory } from '@/lib/data';
import { z } from 'zod';
import { generateItemDescription } from '@/ai/flows/generate-item-description';
import type { DeliveryNoteItem, PurchaseOrderItem, Report, InventoryItem, User, DeliveryNote, PurchaseOrder, CancellationNote, InventoryCountReport, CountedItemForReport } from '@/lib/types';
import { revalidatePath } from 'next/cache';

const loginSchema = z.object({
  username: z.string().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
});

export async function loginAction(prevState: any, formData: FormData) {
  const validatedFields = loginSchema.safeParse(
    Object.fromEntries(formData.entries())
  );

  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }

  const { username, password } = validatedFields.data;

  const user = await getUser(username);

  if (!user || user.password !== password) {
    return {
      message: 'Invalid username or password',
    };
  }

  const { password: _, ...userWithoutPassword } = user;
  await createSession(userWithoutPassword);
  
  return {
      success: true,
      user: userWithoutPassword
  };
}

export async function logoutAction() {
  await deleteSession();
  redirect('/login');
}

export async function generateDescriptionAction(itemName: string, category: string) {
    if (!itemName || !category) {
        return { error: 'Item Name and Category are required to generate a description.' };
    }
    try {
        const result = await generateItemDescription({ itemName, category });
        return { description: result.description };
    } catch (error) {
        console.error('AI description generation failed:', error);
        return { error: 'Failed to generate description. Please try again.' };
    }
}

// Mock actions for inventory management
export async function addItemAction(data: any) {
    try {
        const newItem = await addInventoryItem(data);
        revalidatePath(`/warehouse/${data.warehouse.toLowerCase().replace(/ /g, '-')}`);
        revalidatePath('/');
        return { success: true, message: 'Item added successfully!', item: newItem };
    } catch(e) {
        return { success: false, message: 'Failed to add item.' };
    }
}

export async function importItemsAction(items: any[], warehouseName: string) {
    if (!items || items.length === 0) {
        return { success: false, message: 'No items to import.' };
    }
    
    const validatedItems = items.map((item, index) => ({
        item_name: String(item.item_name || ''),
        category: String(item.category || 'Non catégorisé'),
        ref: String(item.ref || ''),
        barcode: String(item.barcode || `BC${Date.now()}${index}`),
        qty: Number(item.qty || 0),
        pmp: Number(item.pmp || 0),
        supplier: String(item.supplier || ''),
        min_stock: Number(item.min_stock || 10),
        unit: String(item.unit || 'Pièce'),
        notes: String(item.notes || ''),
        image_path: String(item.image_path || ''),
        image_hint: String(item.image_hint || ''),
    })).filter(item => item.item_name); 

    if (validatedItems.length === 0) {
        return { success: false, message: 'No valid items found in the file.' };
    }
    
    try {
        await addMultipleInventoryItems(validatedItems, warehouseName);
        revalidatePath(`/warehouse/${warehouseName.toLowerCase().replace(/ /g, '-')}`);
        revalidatePath(`/warehouse/${warehouseName.toLowerCase().replace(/ /g, '-')}/statistics`);
        revalidatePath('/');
        return { success: true, message: `${validatedItems.length} articles ont été ajoutés avec succès.` };
    } catch (e) {
        return { success: false, message: 'Failed to import items.' };
    }
}


export async function editItemAction(id: number, data: Partial<InventoryItem> & { new_stock_price?: number }) {
    try {
        await updateInventoryItem(id, data);
        revalidatePath(`/warehouse/${data.warehouse?.toLowerCase().replace(/ /g, '-')}`);
        revalidatePath('/');
        return { success: true, message: 'Item updated successfully!' };
    } catch(e) {
        return { success: false, message: 'Failed to update item.' };
    }
}

export async function deleteItemAction(id: number, warehouseName: string) {
    try {
        await deleteInventoryItem(id);
        revalidatePath(`/warehouse/${warehouseName.toLowerCase().replace(/ /g, '-')}`);
        revalidatePath('/');
        return { success: true, message: 'Item deleted successfully!' };
    } catch(e) {
        return { success: false, message: 'Failed to delete item.' };
    }
}

// Beneficiary Actions
const addBeneficiarySchema = z.object({
  name: z.string().min(1, 'Beneficiary name is required'),
  warehouseId: z.string().min(1, 'Warehouse ID is required')
});

export async function addBeneficiaryAction(prevState: any, formData: FormData) {
  const validatedFields = addBeneficiarySchema.safeParse(
    Object.fromEntries(formData.entries())
  );

  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
      message: 'Invalid data.',
    };
  }
  
  try {
    await addBeneficiary(validatedFields.data.name);
    revalidatePath(`/warehouse/${validatedFields.data.warehouseId}/delivery-note`);
    revalidatePath(`/warehouse/${validatedFields.data.warehouseId}/reports`);
    return { success: true, message: 'Beneficiary added successfully!' };
  } catch (error) {
    return { success: false, message: 'Failed to add beneficiary.' };
  }
}

export async function deleteBeneficiaryAction(beneficiaryId: number, warehouseId: string) {
    try {
        await deleteBeneficiary(beneficiaryId);
        revalidatePath(`/warehouse/${warehouseId}/delivery-note`);
        revalidatePath(`/warehouse/${warehouseId}/reports`);
        return { success: true, message: 'Beneficiary deleted successfully!' };
    } catch (e) {
        return { success: false, message: 'Failed to delete beneficiary.' };
    }
}

// Supplier Actions
const addSupplierSchema = z.object({
  name: z.string().min(1, 'Supplier name is required'),
  warehouseId: z.string().min(1, 'Warehouse ID is required')
});

export async function addSupplierAction(prevState: any, formData: FormData) {
  const validatedFields = addSupplierSchema.safeParse(
    Object.fromEntries(formData.entries())
  );

  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
      message: 'Invalid data.',
    };
  }
  
  try {
    await addSupplier(validatedFields.data.name);
    revalidatePath(`/warehouse/${validatedFields.data.warehouseId}/purchase-order`);
    return { success: true, message: 'Supplier added successfully!' };
  } catch (error) {
    return { success: false, message: 'Failed to add supplier.' };
  }
}

export async function deleteSupplierAction(supplierId: number, warehouseId: string) {
    try {
        await deleteSupplier(supplierId);
        revalidatePath(`/warehouse/${warehouseId}/purchase-order`);
        return { success: true, message: 'Supplier deleted successfully!' };
    } catch (e) {
        return { success: false, message: 'Failed to delete supplier.' };
    }
}

// Warehouse Actions
const addStoreSchema = z.object({
  store_name: z.string().min(1, 'Store name is required'),
});

export async function addStoreAction(prevState: any, formData: FormData) {
  const validatedFields = addStoreSchema.safeParse(
    Object.fromEntries(formData.entries())
  );

  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
      message: 'Invalid data.',
    };
  }

  try {
    await addStore(validatedFields.data.store_name);
    revalidatePath('/');
    return { success: true, message: 'Warehouse added successfully!' };
  } catch (error) {
    return { success: false, message: 'Failed to add warehouse.' };
  }
}

export async function deleteStoreAction(storeId: number) {
    try {
        await deleteStore(storeId);
        revalidatePath('/');
        return { success: true, message: 'Warehouse deleted successfully!' };
    } catch (e) {
        return { success: false, message: 'Failed to delete warehouse.' };
    }
}

// User Actions
const addUserSchema = z.object({
  username: z.string().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
  role: z.enum(['Admin', 'Employé']),
  warehouse: z.string().optional(),
});

export async function addUserAction(prevState: any, formData: FormData) {
  const validatedFields = addUserSchema.safeParse(
    Object.fromEntries(formData.entries())
  );

  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
      message: 'Invalid data.',
    };
  }
    
  if (validatedFields.data.role === 'Employé' && !validatedFields.data.warehouse) {
      return {
          errors: { warehouse: ['Warehouse is required for employees.'] },
          message: 'Warehouse is required for employees.',
      }
  }

  try {
    await addUser(validatedFields.data);
    revalidatePath('/');
    return { success: true, message: 'User added successfully!' };
  } catch (error) {
    return { success: false, message: 'Failed to add user.' };
  }
}

const editUserSchema = z.object({
  userId: z.coerce.number(),
  username: z.string().min(1, 'Username is required'),
  password: z.string().optional(),
  role: z.enum(['Admin', 'Employé']),
  warehouse: z.string().optional(),
});

export async function editUserAction(prevState: any, formData: FormData) {
  const validatedFields = editUserSchema.safeParse(
    Object.fromEntries(formData.entries())
  );

  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
      message: 'Invalid data.',
    };
  }

  const { userId, ...userData } = validatedFields.data;

  if (userData.role === 'Employé' && !userData.warehouse) {
      return {
          errors: { warehouse: ['Warehouse is required for employees.'] },
          message: 'Warehouse is required for employees.',
      }
  }
  
  try {
    const dataToUpdate: Partial<Omit<User, 'id'>> = { ...userData };
    if (!userData.password) {
      delete dataToUpdate.password;
    }
    await editUser(userId, dataToUpdate);
    revalidatePath('/');
    return { success: true, message: 'User updated successfully!' };
  } catch (error) {
    return { success: false, message: 'Failed to update user.' };
  }
}


export async function deleteUserAction(userId: number) {
     try {
        await deleteUser(userId);
        revalidatePath('/');
        return { success: true, message: 'User deleted successfully!' };
    } catch (e) {
        return { success: false, message: 'Failed to delete user.' };
    }
}

// Category Actions
const editCategorySchema = z.object({
  oldName: z.string().min(1, 'Original category name is required'),
  newName: z.string().min(1, 'New category name is required'),
  warehouseId: z.string().min(1, 'Warehouse ID is required')
});

export async function editCategoryAction(prevState: any, formData: FormData) {
  const validatedFields = editCategorySchema.safeParse(
    Object.fromEntries(formData.entries())
  );

  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
      message: 'Invalid data.',
    };
  }
  
  try {
    const { oldName, newName, warehouseId } = validatedFields.data;
    const result = await editCategory(oldName, newName);
    
    if (result.success) {
        revalidatePath(`/warehouse/${warehouseId}`);
        return { success: true, message: `La catégorie a été renommée avec succès. ${result.count} article(s) mis à jour.` };
    }
    return { success: false, message: result.message || 'Échec de la modification de la catégorie.' };
  } catch (error) {
    return { success: false, message: 'Échec de la modification de la catégorie.' };
  }
}


// Vehicle Actions
const addVehicleSchema = z.object({
  registrationNumber: z.string().min(1, 'Registration number is required'),
  type: z.string().min(1, 'Type is required'),
  warehouseId: z.string().min(1, 'Warehouse ID is required'),
});

export async function addVehicleAction(prevState: any, formData: FormData) {
  const validatedFields = addVehicleSchema.safeParse(
    Object.fromEntries(formData.entries())
  );

  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
      message: 'Invalid data.',
    };
  }
  
  try {
    await addVehicle({ registrationNumber: validatedFields.data.registrationNumber, type: validatedFields.data.type });
    revalidatePath(`/warehouse/${validatedFields.data.warehouseId}`);
    revalidatePath(`/warehouse/${validatedFields.data.warehouseId}/delivery-note`);
    revalidatePath(`/warehouse/${validatedFields.data.warehouseId}/reports`);
    return { success: true, message: 'Vehicle added successfully!' };
  } catch (error) {
    return { success: false, message: 'Failed to add vehicle.' };
  }
}

export async function deleteVehicleAction(vehicleId: number, warehouseId: string) {
    try {
        const result = await deleteVehicle(vehicleId);
        if (result.success) {
            revalidatePath(`/warehouse/${warehouseId}`);
            revalidatePath(`/warehouse/${warehouseId}/delivery-note`);
            revalidatePath(`/warehouse/${warehouseId}/reports`);
        }
        return result;
    } catch (e) {
        return { success: false, message: 'Failed to delete vehicle.' };
    }
}

// Unit Actions
const addUnitSchema = z.object({
  name: z.string().min(1, 'Unit name is required'),
  warehouseId: z.string().min(1, 'Warehouse ID is required')
});

export async function addUnitAction(prevState: any, formData: FormData) {
  const validatedFields = addUnitSchema.safeParse(
    Object.fromEntries(formData.entries())
  );

  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
      message: 'Invalid data.',
    };
  }
  
  try {
    await addUnit(validatedFields.data.name);
    revalidatePath(`/warehouse/${validatedFields.data.warehouseId}`);
    revalidatePath(`/warehouse/${validatedFields.data.warehouseId}/purchase-order`);
    return { success: true, message: 'Unit added successfully!' };
  } catch (error) {
    return { success: false, message: 'Failed to add unit.' };
  }
}

export async function deleteUnitAction(unitId: number, warehouseId: string) {
    try {
        const result = await deleteUnit(unitId);
        if (result.success) {
            revalidatePath(`/warehouse/${warehouseId}`);
            revalidatePath(`/warehouse/${warehouseId}/purchase-order`);
        }
        return result;
    } catch (e) {
        return { success: false, message: 'Failed to delete unit.' };
    }
}


// Delivery Note Actions
export async function saveDeliveryNoteAction(data: Omit<DeliveryNote, 'id' | 'status'>): Promise<{success: boolean, message: string, note?: DeliveryNote}> {
    try {
        const savedNote = await saveDeliveryNote(data);
        revalidatePath(`/warehouse/${data.warehouseId}/history`);
        revalidatePath(`/warehouse/${data.warehouseId}/statistics`);
        return { success: true, message: 'Bon de sortie enregistré avec succès !', note: savedNote };
    } catch (e: any) {
        return { success: false, message: e.message || 'Failed to save delivery note.' };
    }
}

export async function editDeliveryNoteAction(data: { noteId: string } & Omit<DeliveryNote, 'id' | 'status'>): Promise<{success: boolean, message: string, note?: DeliveryNote | null}> {
    try {
        const {noteId, warehouseId, ...updateData} = data;
        const updatedNote = await updateDeliveryNote(noteId, {warehouseId, ...updateData});
        revalidatePath(`/warehouse/${warehouseId}/search-delivery-notes`);
        revalidatePath(`/warehouse/${warehouseId}/history`);
        revalidatePath(`/warehouse/${warehouseId}/statistics`);
        return { success: true, message: 'Bon de sortie modifié avec succès !', note: updatedNote };
    } catch (e: any) {
        return { success: false, message: e.message || 'Échec de la modification du bon de sortie.' };
    }
}

export async function createCancellationNoteAction(noteId: string, warehouseId: string, reason: string, itemsToReturnJSON: string): Promise<{success: boolean, message: string, cancellationNote?: CancellationNote}> {
    try {
        const itemsToReturn: { inventoryItemId: number, quantity: number }[] = JSON.parse(itemsToReturnJSON);
        if (!Array.isArray(itemsToReturn) || itemsToReturn.some(item => typeof item.inventoryItemId !== 'number' || typeof item.quantity !== 'number')) {
            return { success: false, message: 'Format des articles à retourner invalide.' };
        }

        const result = await createCancellationNote(noteId, reason, itemsToReturn);
        
        if (result.success) {
            revalidatePath(`/warehouse/${warehouseId}/search-delivery-notes`);
            revalidatePath(`/warehouse/${warehouseId}/history`);
            revalidatePath(`/warehouse/${warehouseId}/statistics`);
            return { success: true, message: result.message!, cancellationNote: result.cancellationNote };
        }
        return { success: false, message: result.message || 'Échec de la création du bon d\'annulation.'};
    } catch (e: any) {
        return { success: false, message: e.message || 'Échec de la création du bon d\'annulation.' };
    }
}


// Purchase Order Actions
export async function savePurchaseOrderAction(data: Partial<PurchaseOrder>): Promise<{success: boolean, message: string, note?: PurchaseOrder}> {
    try {
        const savedOrder = await savePurchaseOrder(data);
        revalidatePath(`/warehouse/${data.warehouseId}/search-purchase-orders`);
        revalidatePath(`/warehouse/${data.warehouseId}/statistics`);
        return { success: true, message: 'Bon de commande enregistré avec succès !', note: savedOrder };
    } catch (e: any) {
        return { success: false, message: e.message || 'Failed to save purchase order.' };
    }
}

export async function receivePurchaseOrderAction(orderId: string, warehouseId: string): Promise<{success: boolean, message: string}> {
    try {
        const result = await receivePurchaseOrder(orderId);
        if (result.success) {
            revalidatePath(`/warehouse/${warehouseId}/search-purchase-orders`);
            revalidatePath(`/warehouse/${warehouseId}/statistics`);
            revalidatePath(`/warehouse/${warehouseId}`);
        }
        return { success: result.success, message: result.message! };
    } catch (e: any) {
        return { success: false, message: e.message || 'Failed to receive purchase order.' };
    }
}


export async function checkLastConsumptionAction(itemId: number, vehicleRegistration: string) {
    try {
        const lastDate = await getLastConsumptionDate(itemId, vehicleRegistration);
        return { success: true, lastDate };
    } catch (e) {
        return { success: false, message: 'Failed to check consumption history.' };
    }
}

// Report Actions
const reportSchema = z.object({
    startDate: z.coerce.date(),
    endDate: z.coerce.date(),
    warehouseId: z.string(),
    filterType: z.enum(['warehouse', 'vehicle', 'item', 'beneficiary']),
    filterValue: z.string().optional(),
});

export async function generateConsumptionReportAction(prevState: any, formData: FormData) {
    const validatedFields = reportSchema.safeParse(
        Object.fromEntries(formData.entries())
    );

    if (!validatedFields.success) {
        return {
            errors: validatedFields.error.flatten().fieldErrors,
            message: 'Données invalides.',
        };
    }
    
    if (validatedFields.data.endDate < validatedFields.data.startDate) {
        return {
            message: 'La date de fin ne peut pas être antérieure à la date de début.',
        };
    }

    try {
        const reportData = await getConsumptionReport({
            startDate: validatedFields.data.startDate,
            endDate: validatedFields.data.endDate,
            warehouseName: validatedFields.data.warehouseId,
            filterType: validatedFields.data.filterType,
            filterValue: validatedFields.data.filterValue,
        });

        const warehouseData = await getStoreByName(validatedFields.data.warehouseId);

        const fullReport: Report = {
            ...reportData,
            warehouseName: warehouseData?.store_name || validatedFields.data.warehouseId,
        };

        return { success: true, report: fullReport };
    } catch (error) {
        console.error("Report generation failed:", error);
        return { success: false, message: 'La génération du rapport a échoué.' };
    }
}

export async function saveInventoryCountAction(itemsToUpdate: CountedItemForReport[]): Promise<{success: boolean, message: string, report?: InventoryCountReport}> {
    try {
        if (!itemsToUpdate || itemsToUpdate.length === 0) {
            return { success: false, message: 'Aucun article à mettre à jour.' };
        }

        let warehouseName = '';
        for (const itemData of itemsToUpdate) {
            const updatedItem = await updateInventoryItem(itemData.id, { qty: itemData.countedQty });
            if (updatedItem && !warehouseName) {
                warehouseName = updatedItem.warehouse;
            }
        }
        
        const totalDifferenceValue = itemsToUpdate.reduce((sum, item) => sum + (item.difference * item.pmp), 0);

        const report: InventoryCountReport = {
            date: new Date(),
            warehouseName: warehouseName,
            items: itemsToUpdate,
            totalDifferenceValue: totalDifferenceValue
        };

        await saveInventoryCount(report);
        
        revalidatePath(`/warehouse/${warehouseName.toLowerCase().replace(/ /g, '-')}/inventory-count`);
        revalidatePath(`/warehouse/${warehouseName.toLowerCase().replace(/ /g, '-')}/history`);

        return { success: true, message: "L'inventaire a été mis à jour avec succès.", report };

    } catch (e: any) {
        return { success: false, message: e.message || "Échec de la mise à jour de l'inventaire." };
    }
}
    

    
