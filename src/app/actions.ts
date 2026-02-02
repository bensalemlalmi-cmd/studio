'use server';

import { redirect } from 'next/navigation';
import { createSession, deleteSession, getSession as getAuthSession } from '@/lib/auth';
import { z } from 'zod';
import type { DeliveryNoteItem, PurchaseOrderItem, Report, InventoryItem, User, DeliveryNote, PurchaseOrder, CancellationNote, InventoryCountReport, CountedItemForReport } from '@/lib/types';
import { revalidatePath } from 'next/cache';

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
