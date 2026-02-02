import { AdminDashboardClient } from '@/components/dashboard/admin-dashboard-client';
import type { User } from '@/lib/types';
import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';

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
      return null;
    }
  }

  // Data fetching is now handled inside AdminDashboardClient
  return (
    <AdminDashboardClient sessionUser={session.user} />
  );
}
