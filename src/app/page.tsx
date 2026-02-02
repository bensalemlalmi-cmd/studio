import { AdminDashboardClient } from '@/components/dashboard/admin-dashboard-client';
import type { User } from '@/lib/types';
import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { getStores, getUsers, getInventoryItems } from '@/lib/data';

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

  // Fetch data on the server for the admin.
  const stores = await getStores();
  const users = await getUsers();
  const inventory = await getInventoryItems();

  return (
    <AdminDashboardClient 
      sessionUser={session.user} 
      initialStores={stores}
      initialUsers={users}
      initialInventory={inventory}
    />
  );
}
