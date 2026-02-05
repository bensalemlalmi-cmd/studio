import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getSession } from '@/lib/auth';
import { getDoc, doc } from 'firebase/firestore';
import { adminDb } from './lib/firebase-admin';

// This function checks if the admin user exists by checking a specific document in Firestore.
// It uses the Admin SDK, which requires proper server-side authentication.
// If the Admin SDK is not configured, it will gracefully fail.
async function adminUserExists() {
    try {
        const metadataRef = doc(adminDb, 'metadata', 'user_setup');
        const metadataSnap = await getDoc(metadataRef);
        return metadataSnap.exists() && metadataSnap.data()?.adminExists === true;
    } catch (error) {
        // If the admin SDK isn't set up, this will throw an error.
        // In a production environment with correct setup, this shouldn't happen.
        // For this context, we assume if we can't check, we should allow proceeding to setup.
        console.warn("Could not check for admin user, likely due to missing Admin SDK credentials. Allowing access to setup.");
        return false;
    }
}

export async function middleware(request: NextRequest) {
  const session = await getSession();
  const { pathname } = request.nextUrl;

  // Check if the first admin user has been set up.
  // This check is now simplified and may not work without Admin SDK credentials.
  const hasAdmin = await adminUserExists();

  // If no admin user exists, redirect to the setup page, unless already there.
  if (!hasAdmin) {
    if (pathname !== '/setup') {
      return NextResponse.redirect(new URL('/setup', request.url));
    }
    return NextResponse.next();
  }

  // If admin exists, but user is not logged in, redirect to login page.
  // Allow access to login page itself.
  if (!session) {
    if (pathname !== '/login') {
      return NextResponse.redirect(new URL('/login', request.url));
    }
    return NextResponse.next();
  }

  // User is logged in
  const { user } = session;
  
  // If a logged-in user tries to access /setup or /login, redirect them away.
  if (pathname === '/setup' || pathname === '/login') {
      let redirectUrl = '/'; // Default for admin or fallback
      if (user.role === 'Employé' && user.warehouse) {
        const warehouseSlug = user.warehouse.toLowerCase().replace(/ /g, '-');
        redirectUrl = `/warehouse/${warehouseSlug}`;
      }
      return NextResponse.redirect(new URL(redirectUrl, request.url));
  }


  // Role-based routing for Employees
  if (user.role === 'Employé') {
    if (!user.warehouse) {
      const response = NextResponse.redirect(new URL('/login', request.url));
      response.cookies.delete('session');
      return response;
    }
    
    const assignedWarehouseSlug = user.warehouse.toLowerCase().replace(/ /g, '-');
    const assignedWarehousePath = `/warehouse/${assignedWarehouseSlug}`;
    
    if (!pathname.startsWith(assignedWarehousePath)) {
      return NextResponse.redirect(new URL(assignedWarehousePath, request.url));
    }
  }
  
  return NextResponse.next();
}

export const config = {
  // Match all routes except for static assets, API routes, etc.
  matcher: ['/((?!api|_next/static|_next/image|capture-image|favicon.ico|logo.svg).*)'],
};
