'use server';

import { redirect } from 'next/navigation';
import { createSession, deleteSession, getSession } from '@/lib/auth';
import { z } from 'zod';
import type { DeliveryNoteItem, PurchaseOrderItem, Report, InventoryItem, User, DeliveryNote, PurchaseOrder, CancellationNote, InventoryCountReport, CountedItemForReport, Store, ConsumptionReportItem } from '@/lib/types';
import { revalidatePath } from 'next/cache';
import { adminDb, adminAuth } from '@/lib/firebase-admin';
import admin from 'firebase-admin';
import { getDeliveryNotes } from '@/lib/data';

const SERVER_ERROR_MESSAGE = "Server configuration error: This feature is temporarily unavailable. Please contact support.";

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
    return { error: 'AI features are temporarily disabled.' };
}

export async function addUserAction(prevState: any, formData: FormData): Promise<{ success?: boolean; message?: string; errors?: any }> {
    return { success: false, message: SERVER_ERROR_MESSAGE };
}

export async function deleteUserAction(userId: string): Promise<{ success: boolean; message: string }> {
    if (!userId) {
        return { success: false, message: 'User ID is missing.' };
    }
    try {
        await adminAuth.deleteUser(userId);
    } catch (error: any) {
        // If the user doesn't exist in Auth, we can still try to delete them from Firestore.
        // This handles cases of orphaned Firestore documents.
        if (error.code !== 'auth/user-not-found') {
            console.error("Admin SDK Error deleting auth user:", error.message);
            return { success: false, message: "Server configuration error: Could not delete user from authentication system. Please contact support." };
        }
    }

    try {
        await adminDb.collection('users').doc(userId).delete();
        revalidatePath('/'); // Revalidate the admin dashboard page.
        return { success: true, message: 'User deleted successfully.' };
    } catch (error: any) {
        console.error("Firestore Error deleting user doc:", error.message);
        return { success: false, message: `Failed to delete user record from database: ${error.message}` };
    }
}


export async function editCategoryAction(prevState: any, formData: FormData): Promise<{ success?: boolean; message?: string; errors?: any }> {
    return { success: false, message: SERVER_ERROR_MESSAGE };
}

export async function importItemsAction(
  items: Omit<InventoryItem, 'id' | 'entryDate' | 'warehouse'>[],
  warehouseName: string
): Promise<{ success: boolean; message: string }> {
  return { success: false, message: SERVER_ERROR_MESSAGE };
}

export async function saveInventoryCountAction(
  countedItems: CountedItemForReport[],
  warehouseName: string
): Promise<{ success: boolean; message: string; report?: InventoryCountReport }> {
  return { success: false, message: SERVER_ERROR_MESSAGE };
}

export async function savePurchaseOrderAction(
  payload: { id?: string; date: Date; items: PurchaseOrderItem[]; warehouseId: string; }
): Promise<{ success: boolean; message?: string; note?: PurchaseOrder; }> {
    return { success: false, message: SERVER_ERROR_MESSAGE };
}

export async function receivePurchaseOrderAction(orderId: string, warehouseId: string): Promise<{ success: boolean; message: string; }> {
  return { success: false, message: SERVER_ERROR_MESSAGE };
}

export async function createCancellationNoteAction(
  originalNoteId: string,
  warehouseId: string,
  reason: string,
  itemsToReturnJSON: string
): Promise<{ success: boolean; message: string; cancellationNote?: CancellationNote }> {
  return { success: false, message: SERVER_ERROR_MESSAGE };
}

export async function addBeneficiaryAction(prevState: any, formData: FormData): Promise<{ success?: boolean; message?: string; errors?: any }> {
    return { success: false, message: SERVER_ERROR_MESSAGE };
}

export async function deleteBeneficiaryAction(id: string, warehouseId: string): Promise<{ success: boolean; message: string }> {
    return { success: false, message: SERVER_ERROR_MESSAGE };
}

export async function saveDeliveryNoteAction(
  payload: { date: Date; beneficiary: string; items: DeliveryNoteItem[]; warehouseId: string; }
): Promise<{ success: boolean; message?: string; note?: DeliveryNote; }> {
  return { success: false, message: SERVER_ERROR_MESSAGE };
}

export async function editDeliveryNoteAction(
  payload: { noteId: string; date: Date; beneficiary: string; items: DeliveryNoteItem[]; warehouseId: string; }
): Promise<{ success: boolean; message?: string; note?: DeliveryNote; }> {
  return { success: false, message: SERVER_ERROR_MESSAGE };
}


export async function checkLastConsumptionAction(itemId: string, vehicleRegistration: string): Promise<{ success: boolean; lastDate?: string }> {
    // This action uses getDeliveryNotes which uses adminDb, so it will also fail.
    // However, it's a read operation. For now, let's have it return a neutral response.
    // In a real scenario, this too should move to the client.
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
        // Silently fail but don't block the UI with the server error message for this read op.
        return { success: false };
    }
}

export async function generateConsumptionReportAction(prevState: any, formData: FormData): Promise<{ success: boolean; message?: string; report?: Report }> {
  // This also uses admin-sdk via getDeliveryNotes.
  return { success: false, message: SERVER_ERROR_MESSAGE };
}
