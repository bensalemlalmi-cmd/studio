'use server';

import { redirect } from 'next/navigation';
import { createSession, deleteSession, getSession } from '@/lib/auth';
import { z } from 'zod';
import type { DeliveryNoteItem, PurchaseOrderItem, Report, InventoryItem, User, DeliveryNote, PurchaseOrder, CancellationNote, InventoryCountReport, CountedItemForReport, Store, ConsumptionReportItem } from '@/lib/types';
import { revalidatePath } from 'next/cache';
import { adminDb, adminAuth } from '@/lib/firebase-admin';
import admin from 'firebase-admin';
import { getDeliveryNotes } from '@/lib/data';
import { generateImageForItem, type GenerateImageForItemOutput, type GenerateImageForItemInput } from '@/ai/flows/generate-image-flow';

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
        // This is the part that will likely fail due to environment issues.
        await adminAuth.deleteUser(userId);

        // If Auth deletion is successful, proceed to delete from Firestore.
        const userDocRef = adminDb.collection('users').doc(userId);
        if ((await userDocRef.get()).exists) {
            await userDocRef.delete();
        }
        revalidatePath('/');
        return { success: true, message: 'User deleted successfully.' };

    } catch (error: any) {
        // This block catches the expected permission error and provides a clear, actionable message.
        if (error.code === 'auth/insufficient-permission' || error.code === 'app/invalid-credential' || (error.message && (error.message.includes('Credential implementation') || error.message.includes('permission')) )) {
             return { success: false, message: "Server configuration error prevents user management (missing Firebase Admin permissions). Please use a new, unused username for now." };
        }
        
        // Handle case where user is already deleted from Auth but might exist in Firestore
        if (error.code === 'auth/user-not-found') {
            try {
                const userDocRef = adminDb.collection('users').doc(userId);
                if ((await userDocRef.get()).exists) {
                    await userDocRef.delete();
                    revalidatePath('/');
                    return { success: true, message: 'Orphaned user record deleted from database.' };
                }
                return { success: false, message: 'User not found in Auth or database.'};
            } catch (dbError: any) {
                 return { success: false, message: dbError.message || 'An error occurred while cleaning up the database.' };
            }
        }

        return { success: false, message: error.message || 'An unknown error occurred.' };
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

export async function findUserByUsernameAction(username: string): Promise<{ email: string | null }> {
    try {
        const usersRef = adminDb.collection('users');
        // Firestore usernames are stored in lowercase
        const snapshot = await usersRef.where('username', '==', username.toLowerCase()).limit(1).get();

        if (snapshot.empty) {
            return { email: null };
        }

        const userDoc = snapshot.docs[0];
        return { email: userDoc.data().email || null };

    } catch (error: any) {
        // Gracefully fail if Admin SDK is not configured, returning null.
        // This prevents blocking login if server environment is not set up.
        // The client will then treat it as simply "not found".
        console.error("Error in findUserByUsernameAction:", error.message);
        return { email: null };
    }
}

export async function generateImageAction(itemName: string, category: string): Promise<{ success: boolean; message?: string; data?: GenerateImageForItemOutput }> {
    if (!process.env.GEMINI_API_KEY) {
        return { success: false, message: "AI features are disabled. Missing GEMINI_API_KEY." };
    }
    
    if (!itemName || !category) {
        return { success: false, message: 'Item name and category are required to generate an image.' };
    }

    try {
        const input: GenerateImageForItemInput = { itemName, category };
        const result = await generateImageForItem(input);
        return { success: true, data: result };
    } catch (error: any) {
        console.error("Error generating image:", error);
        return { success: false, message: error.message || "An unknown error occurred while generating the image." };
    }
}
