import { AdminDashboardClient } from '@/components/dashboard/admin-dashboard-client';
import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { getStores, getUsers, getInventory } from '@/lib/data';
import type { User, Store, InventoryItem } from '@/lib/types';

export default async function Home() {
  const session = await getSession();

  if (!session) {
    redirect('/login');
  }

  if (session.user.role !== 'Admin') {
    if (session.user.role === 'Employé' && session.user.warehouse) {
      const warehouseSlug = session.user.warehouse.toLowerCase().replace(/ /g, '-');
      redirect(`/warehouse/${warehouseSlug}`);
    } else {
      // Invalid employee state, log them out.
      redirect('/login');
    }
    return null; // Stop rendering for non-admins
  }

  // Data is now fetched on the server before rendering the page.
  const initialStores: Store[] = await getStores();
  const initialUsers: User[] = await getUsers();
  const initialInventory: InventoryItem[] = await getInventory();

  return (
    <AdminDashboardClient 
      sessionUser={session.user} 
      initialStores={initialStores}
      initialUsers={initialUsers}
      initialInventory={initialInventory}
    />
  );
}
