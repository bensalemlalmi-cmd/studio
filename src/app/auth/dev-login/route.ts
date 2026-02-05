import { NextResponse, type NextRequest } from 'next/server';
import { createSession } from '@/lib/auth';
import type { User } from '@/lib/types';

export async function GET(request: NextRequest) {
  // Define a default, mock Admin user.
  const defaultAdminUser: User = {
    id: 'dev_admin_01', // A static ID for the developer user
    username: 'admin',
    email: 'admin@example.com',
    role: 'Admin',
    warehouse: '', // Admins are not tied to a specific warehouse
  };

  // Create a session for this user. This sets the session cookie.
  await createSession(defaultAdminUser);

  // Redirect to the home page. The middleware will now see the session.
  return NextResponse.redirect(new URL('/', request.url));
}
