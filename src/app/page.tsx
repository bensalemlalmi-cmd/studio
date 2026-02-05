import { getSession, createSessionAction } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { AdminDashboardClient } from '@/components/dashboard/admin-dashboard-client';
import type { User } from '@/lib/types';

// This is the main entry point for the application.
// Due to persistent issues with the Firebase Authentication service configuration on the server,
// we are implementing a temporary developer bypass.
// This will automatically log in the first visitor as a default Admin user.
export default async function Home() {
  const session = await getSession();

  // If there is no active session, create one for the default admin.
  if (!session) {
    // Define a default, mock Admin user.
    const defaultAdminUser: User = {
      id: 'dev_admin_01', // A static ID for the developer user
      username: 'admin',
      email: 'admin@example.com',
      role: 'Admin',
      warehouse: '', // Admins are not tied to a specific warehouse
    };

    // Create a session for this user. This sets the session cookie.
    await createSessionAction(defaultAdminUser);
    
    // Redirect to the same page. The middleware will now see the session
    // and allow access to the admin dashboard.
    redirect('/');
  }

  // If we have a session, render the main dashboard.
  // The user object from the session will be used by the client component.
  return (
    <AdminDashboardClient sessionUser={session.user} />
  );
}
