'use server';

import { redirect } from 'next/navigation';
import { createSession, deleteSession, getSession } from '@/lib/auth';
import { z } from 'zod';
import type { DeliveryNoteItem, PurchaseOrderItem, Report, InventoryItem, User, DeliveryNote, PurchaseOrder, CancellationNote, InventoryCountReport, CountedItemForReport, Store } from '@/lib/types';
import { revalidatePath } from 'next/cache';
import { adminDb } from '@/lib/firebase-admin';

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

// NOTE: Other actions might exist here in a full implementation, 
// but are omitted for this specific fix.


// Helper to convert snapshot to array of documents with IDs
function snapshotToArray<T>(snapshot: FirebaseFirestore.QuerySnapshot): (T & { id: string })[] {
    if (snapshot.empty) {
        return [];
    }
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as T & { id: string }));
}

export async function getAdminDashboardData() {
  try {
    const storesSnapshot = await adminDb.collection('stores').get();
    const usersSnapshot = await adminDb.collection('users').get();
    const inventorySnapshot = await adminDb.collection('inventoryItems').get();

    const stores = snapshotToArray<Store>(storesSnapshot);
    const users = snapshotToArray<User>(usersSnapshot);
    const inventory = snapshotToArray<InventoryItem>(inventorySnapshot);

    return { stores, users, inventory };
  } catch (error) {
    console.error("Error fetching admin dashboard data:", error);
    // Return empty arrays on error to prevent crashing the page
    return { stores: [], users: [], inventory: [] };
  }
}
