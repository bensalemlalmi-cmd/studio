import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { getStores, getUsers } from '@/lib/data';
import { AdminDashboardClient } from '@/components/dashboard/admin-dashboard-client';

export default async function Home() {
  const session = await getSession();

  if (!session) {
    redirect('/login');
  }

  // This page is the Admin dashboard, so other roles should be sent elsewhere.
  if (session.user.role === 'Employé' && session.user.warehouse) {
    const warehouseSlug = session.user.warehouse.toLowerCase().replace(/ /g, '-');
    redirect(`/warehouse/${warehouseSlug}`);
  } else if (session.user.role !== 'Admin') {
    // If a user is not an Admin and not an Employee with a warehouse, they should not see the admin dashboard.
    redirect('/login');
  }

  // From here, we can assume the user is an Admin.
  const stores = await getStores();
  const allUsers = await getUsers();
  const users = allUsers.filter(u => u.id !== session.user.id);

  return (
    <AdminDashboardClient sessionUser={session.user} stores={stores} users={users} />
  );
}
