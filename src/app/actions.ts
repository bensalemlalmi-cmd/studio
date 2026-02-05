'use server';

import { redirect } from 'next/navigation';
import { createSession, deleteSession } from '@/lib/auth';
import type { User } from '@/lib/types';
import { revalidatePath } from 'next/cache';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { generateImageForItem, type GenerateImageForItemOutput, type GenerateImageForItemInput } from '@/ai/flows/generate-image-flow';

const SERVER_ERROR_MESSAGE = "Server configuration error: This feature is temporarily unavailable. Please contact support.";

export async function logoutAction() {
  await deleteSession();
  redirect('/login');
}

export async function createSessionAction(user: User) {
    await createSession(user);
}

// This action is now effectively disabled because the admin SDK is not configured.
// User creation is handled on the client-side in AddUserForm.
export async function addUserAction(prevState: any, formData: FormData): Promise<{ success?: boolean; message?: string; errors?: any }> {
    return { success: false, message: SERVER_ERROR_MESSAGE };
}

// This action requires the Admin SDK, which is not properly configured in this environment.
// It's modified to fail gracefully with a clear error message.
export async function deleteUserAction(userId: string): Promise<{ success: boolean; message: string }> {
    if (!userId) {
        return { success: false, message: 'User ID is missing.' };
    }

    try {
        // This will likely fail due to environment/permission issues.
        await adminAuth.deleteUser(userId);
        
        // This part will only run if auth deletion succeeds.
        const userDocRef = adminDb.collection('users').doc(userId);
        await userDocRef.delete();
        
        revalidatePath('/'); // Revalidates the page where users are listed.
        return { success: true, message: 'User deleted successfully.' };

    } catch (error: any) {
        // Provide a specific, actionable error for the most likely failure case.
        if (error.code === 'app/invalid-credential' || (error.message && error.message.includes('Credential'))) {
             return { success: false, message: "Server configuration error prevents user deletion (missing Firebase Admin permissions)." };
        }
        
        // Handle other potential errors.
        if (error.code === 'auth/user-not-found') {
            return { success: false, message: 'User not found in Firebase Authentication.'};
        }

        return { success: false, message: error.message || 'An unknown error occurred during user deletion.' };
    }
}

// The following actions are disabled as they rely on the Admin SDK.
// Their functionality should be implemented on the client side.

export async function editCategoryAction(prevState: any, formData: FormData): Promise<{ success?: boolean; message?: string; errors?: any }> {
    return { success: false, message: SERVER_ERROR_MESSAGE };
}

export async function importItemsAction(items: any, warehouseName: string): Promise<{ success: boolean; message: string }> {
  return { success: false, message: SERVER_ERROR_MESSAGE };
}

export async function saveInventoryCountAction(items: any, warehouseName: string): Promise<{ success: boolean; message: string; report?: any }> {
  return { success: false, message: SERVER_ERROR_MESSAGE };
}

export async function savePurchaseOrderAction(payload: any): Promise<{ success: boolean; message?: string; note?: any; }> {
    return { success: false, message: SERVER_ERROR_MESSAGE };
}

export async function receivePurchaseOrderAction(orderId: string, warehouseId: string): Promise<{ success: boolean; message: string; }> {
  return { success: false, message: SERVER_ERROR_MESSAGE };
}

export async function createCancellationNoteAction(originalNoteId: string, warehouseId: string, reason: string, itemsToReturnJSON: string): Promise<{ success: boolean; message: string; cancellationNote?: any }> {
  return { success: false, message: SERVER_ERROR_MESSAGE };
}

export async function addBeneficiaryAction(prevState: any, formData: FormData): Promise<{ success?: boolean; message?: string; errors?: any }> {
    return { success: false, message: SERVER_ERROR_MESSAGE };
}

export async function deleteBeneficiaryAction(id: string, warehouseId: string): Promise<{ success: boolean; message: string }> {
    return { success: false, message: SERVER_ERROR_MESSAGE };
}

export async function saveDeliveryNoteAction(payload: any): Promise<{ success: boolean; message?: string; note?: any; }> {
  return { success: false, message: SERVER_ERROR_MESSAGE };
}

export async function editDeliveryNoteAction(payload: any): Promise<{ success: boolean; message?: string; note?: any; }> {
  return { success: false, message: SERVER_ERROR_MESSAGE };
}


export async function checkLastConsumptionAction(itemId: string, vehicleRegistration: string): Promise<{ success: boolean; lastDate?: string }> {
    // This action would also fail due to admin SDK issues.
    // It's better to implement this logic on the client-side.
    return { success: false };
}

export async function generateConsumptionReportAction(prevState: any, formData: FormData): Promise<{ success: boolean; message?: string; report?: any }> {
  return { success: false, message: SERVER_ERROR_MESSAGE };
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
