import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { AdminDashboardClient } from '@/components/dashboard/admin-dashboard-client';

// The middleware now handles redirecting unauthenticated users to the dev-login flow.
// This page will only be rendered for an authenticated user.
export default async function Home() {
  const session = await getSession();

  // This check is now a safeguard. The middleware should prevent this page
  // from being reached without a session.
  if (!session) {
    // If somehow reached without a session, re-trigger the login flow.
    redirect('/auth/dev-login');
  }

  // If the authenticated user is not an Admin, redirect them to their warehouse.
  // This can happen if an employee manually navigates to the root URL.
  if (session.user.role === 'Employé' && session.user.warehouse) {
      const warehouseSlug = session.user.warehouse.toLowerCase().replace(/ /g, '-');
      redirect(`/warehouse/${warehouseSlug}`);
  }

  // Render the admin dashboard only for the Admin user.
  return (
    <AdminDashboardClient sessionUser={session.user} />
  );
}
