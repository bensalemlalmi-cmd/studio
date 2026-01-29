import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { getStores, getUsers } from '@/lib/data';
import { AdminDashboardClient } from '@/components/dashboard/admin-dashboard-client';

export default async function Home() {
  const session = await getSession();

  // MOCK SESSION FOR DEBUGGING
  const mockSession = {
      user: {
          id: 1,
          username: 'admin',
          role: 'Admin' as const,
      }
  };
  const finalSession = session || mockSession;


  // This page is the Admin dashboard, so other roles should be sent elsewhere.
  if (finalSession.user.role === 'Employé' && finalSession.user.warehouse) {
    const warehouseSlug = finalSession.user.warehouse.toLowerCase().replace(/ /g, '-');
    redirect(`/warehouse/${warehouseSlug}`);
  } else if (finalSession.user.role !== 'Admin') {
    // If a user is not an Admin and not an Employee with a warehouse, they should not see the admin dashboard.
    redirect('/login');
  }

  // From here, we can assume the user is an Admin.
  const stores = await getStores();
  const allUsers = await getUsers();
  const users = allUsers.filter(u => u.id !== finalSession.user.id);

  return (
    <AdminDashboardClient sessionUser={finalSession.user} stores={stores} users={users} />
  );
}
