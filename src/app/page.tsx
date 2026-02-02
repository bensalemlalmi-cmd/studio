import { getStores, getUsers, getInventory } from '@/lib/data';
import { AdminDashboardClient } from '@/components/dashboard/admin-dashboard-client';
import type { User, InventoryItem } from '@/lib/types';
import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';

export default async function Home() {
  const session = await getSession();

  // If there's no session at all, redirect to login.
  if (!session) {
    redirect('/login');
  }

  // If a session exists, but the user is not an Admin, the middleware
  // should have already redirected them. This is a server-side fallback.
  // We redirect them to their correct page instead of /login to avoid loops.
  if (session.user.role !== 'Admin') {
    if (session.user.role === 'Employé' && session.user.warehouse) {
      const warehouseSlug = session.user.warehouse.toLowerCase().replace(/ /g, '-');
      redirect(`/warehouse/${warehouseSlug}`);
    } else {
      // For any other unexpected role or state, prevent rendering the admin page.
      return null;
    }
  }

  const stores = await getStores();
  const users = await getUsers();
  const inventory = await getInventory();

  return (
    <AdminDashboardClient sessionUser={session.user} stores={stores} users={users} inventory={inventory} />
  );
}
