import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { AdminDashboardClient } from '@/components/dashboard/admin-dashboard-client';

// This is the main entry point for the application.
// It checks for a session. If one doesn't exist, it redirects to a special
// route handler to create a developer session. This avoids issues with
// trying to set cookies during a Server Component's render phase.
export default async function Home() {
  const session = await getSession();

  // If there is no active session, redirect to the dev-login route handler.
  if (!session) {
    redirect('/auth/dev-login');
  }

  // If we have a session, render the main dashboard.
  // The user object from the session will be used by the client component.
  return (
    <AdminDashboardClient sessionUser={session.user} />
  );
}
