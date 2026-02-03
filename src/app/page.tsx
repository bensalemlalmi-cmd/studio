import { AdminDashboardClient } from '@/components/dashboard/admin-dashboard-client';
import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import type { User } from '@/lib/types';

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
  
  // The AdminDashboardClient will now fetch its own data on the client-side
  return (
    <AdminDashboardClient sessionUser={session.user} />
  );
}
