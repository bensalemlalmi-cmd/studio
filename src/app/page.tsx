import { getStores, getUsers, getInventory } from '@/lib/data';
import { AdminDashboardClient } from '@/components/dashboard/admin-dashboard-client';
import type { User, InventoryItem } from '@/lib/types';
import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';

export default async function Home() {
  const session = await getSession();

  // This page is for Admins only. Middleware should handle most of this.
  if (!session || session.user.role !== 'Admin') {
    // The middleware will redirect non-admins or unauthenticated users.
    redirect('/login');
  }

  const stores = await getStores();
  const users = await getUsers();
  const inventory = await getInventory();

  return (
    <AdminDashboardClient sessionUser={session.user} stores={stores} users={users} inventory={inventory} />
  );
}
