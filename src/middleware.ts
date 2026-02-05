import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getSession } from '@/lib/auth';

// The `firebase-admin` SDK and its usage were removed because they are incompatible 
// with the Next.js Edge runtime, which was causing the application to crash.
// The app's setup flow is now handled by an automatic developer login on the root page,
// making the previous `adminUserExists` check obsolete.

export async function middleware(request: NextRequest) {
  const session = await getSession();
  const { pathname } = request.nextUrl;

  // Handle unauthenticated users
  if (!session) {
    const publicPaths = ['/login', '/setup', '/auth/dev-login'];
    // The root page `/` handles its own session creation for development,
    // so it must be accessible without a session initially.
    if (publicPaths.includes(pathname) || pathname === '/') {
      return NextResponse.next();
    }
    // For any other protected path, redirect to the login page.
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // Handle authenticated users
  const { user } = session;
  
  // If a logged-in user tries to access the login or setup pages, redirect them away.
  if (pathname === '/setup' || pathname === '/login') {
      let redirectUrl = '/'; // Default redirect for Admin users
      if (user.role === 'Employé' && user.warehouse) {
        const warehouseSlug = user.warehouse.toLowerCase().replace(/ /g, '-');
        redirectUrl = `/warehouse/${warehouseSlug}`;
      }
      return NextResponse.redirect(new URL(redirectUrl, request.url));
  }

  // Enforce role-based routing for employees
  if (user.role === 'Employé') {
    if (!user.warehouse) {
      // An employee without an assigned warehouse is an invalid state; log them out.
      const response = NextResponse.redirect(new URL('/login', request.url));
      response.cookies.delete('session');
      return response;
    }
    
    const assignedWarehouseSlug = user.warehouse.toLowerCase().replace(/ /g, '-');
    const assignedWarehousePath = `/warehouse/${assignedWarehouseSlug}`;
    
    // If an employee is on a path that doesn't belong to their warehouse, redirect them.
    if (!pathname.startsWith(assignedWarehousePath)) {
      return NextResponse.redirect(new URL(assignedWarehousePath, request.url));
    }
  }
  
  // If all checks pass, allow the request to proceed.
  return NextResponse.next();
}

export const config = {
  // Match all routes except for static assets, API routes, etc.
  matcher: ['/((?!api|_next/static|_next/image|capture-image|favicon.ico|logo.svg).*)'],
};
