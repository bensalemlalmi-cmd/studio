import { getStores, getUsers } from '@/lib/data';
import { AdminDashboardClient } from '@/components/dashboard/admin-dashboard-client';
import type { User } from '@/lib/types';

export default async function Home() {
  // Bypassing auth for debugging.
  // We'll use a mock admin user to render the dashboard.
  const sessionUser: Omit<User, 'password'> = {
      id: 1,
      username: 'admin',
      role: 'Admin',
  };

  const stores = await getStores();
  const allUsers = await getUsers();
  const users = allUsers.filter(u => u.id !== sessionUser.id);

  return (
    <AdminDashboardClient sessionUser={sessionUser} stores={stores} users={users} />
  );
}
