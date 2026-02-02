import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getSession } from '@/lib/auth';

export async function middleware(request: NextRequest) {
  const session = await getSession();
  const { pathname } = request.nextUrl;

  // User is not logged in
  if (!session) {
    // Allow access to /login, but redirect all other pages to /login
    if (pathname !== '/login') {
      return NextResponse.redirect(new URL('/login', request.url));
    }
    return NextResponse.next();
  }

  // User is logged in
  const { user } = session;

  // If logged-in user is on the login page, redirect them away
  if (pathname === '/login') {
    let redirectUrl = '/'; // Default for admin or fallback
    if (user.role === 'Employé' && user.warehouse) {
      const warehouseSlug = user.warehouse.toLowerCase().replace(/ /g, '-');
      redirectUrl = `/warehouse/${warehouseSlug}`;
    }
    return NextResponse.redirect(new URL(redirectUrl, request.url));
  }

  // Role-based routing for Employees
  if (user.role === 'Employé') {
    // If an employee has no assigned warehouse, their session is invalid. Log them out.
    if (!user.warehouse) {
      const response = NextResponse.redirect(new URL('/login', request.url));
      response.cookies.delete('session');
      return response;
    }
    
    const assignedWarehouseSlug = user.warehouse.toLowerCase().replace(/ /g, '-');
    const assignedWarehousePath = `/warehouse/${assignedWarehouseSlug}`;

    // Normalize both the current path and the assigned path to prevent encoding issues.
    const normalizedPathname = decodeURIComponent(pathname).normalize('NFC');
    const normalizedAssignedPath = decodeURIComponent(assignedWarehousePath).normalize('NFC');

    // If the user is already in their assigned warehouse path, allow access.
    if (normalizedPathname.startsWith(normalizedAssignedPath)) {
      return NextResponse.next();
    } else {
      // The user is not in their assigned path. Redirect them to it.
      const redirectUrl = new URL(assignedWarehousePath, request.url);

      // RADICAL FIX: Check if we are about to redirect to the same URL.
      // This detects a redirect loop caused by a faulty session or encoding mismatch.
      if (redirectUrl.href === request.url.href) {
        // LOOP DETECTED. Break the cycle by logging the user out.
        const response = NextResponse.redirect(new URL('/login', request.url));
        response.cookies.delete('session'); // Delete the faulty cookie
        return response;
      }
      
      // If no loop is detected, proceed with the normal redirect.
      return NextResponse.redirect(redirectUrl);
    }
  }
  
  // Admin user can access any page (other than /login, which is handled above).
  return NextResponse.next();
}

export const config = {
  // Match all routes except for static assets, API routes, etc.
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|logo.svg).*)'],
};
