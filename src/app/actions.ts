'use server';

import { redirect } from 'next/navigation';
import { createSession, deleteSession } from '@/lib/auth';
import { getUser } from '@/lib/data';
import { z } from 'zod';
import { generateItemDescription } from '@/ai/flows/generate-item-description';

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
  
  if (user.role === 'Admin') {
    redirect('/');
  } else if (user.role === 'Employé' && user.warehouse) {
    const warehouseSlug = user.warehouse.toLowerCase().replace(/ /g, '-');
    redirect(`/warehouse/${warehouseSlug}`);
  } else {
    redirect('/');
  }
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
    console.log('Adding item:', data);
    // In a real app, you would save this to the database.
    return { success: true, message: 'Item added successfully!' };
}

export async function editItemAction(id: number, data: any) {
    console.log(`Editing item ${id}:`, data);
    // In a real app, you would update this in the database.
    return { success: true, message: 'Item updated successfully!' };
}

export async function deleteItemAction(id: number) {
    console.log(`Deleting item ${id}`);
    // In a real app, you would delete this from the database.
    return { success: true, message: 'Item deleted successfully!' };
}
