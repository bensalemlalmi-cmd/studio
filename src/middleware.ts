import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getSession } from '@/lib/auth';

export async function middleware(request: NextRequest) {
  const session = await getSession();
  const { pathname } = request.nextUrl;

  // User is logged in
  if (session) {
    const { user } = session;

    // 1. If logged-in user is on the login page, redirect them away
    if (pathname === '/login') {
      if (user.role === 'Admin') {
        return NextResponse.redirect(new URL('/', request.url));
      }
      if (user.role === 'Employé' && user.warehouse) {
        const warehouseSlug = user.warehouse.toLowerCase().replace(/ /g, '-').normalize('NFC');
        return NextResponse.redirect(new URL(`/warehouse/${warehouseSlug}`, request.url));
      }
      // Fallback just in case
      return NextResponse.redirect(new URL('/', request.url));
    }

    // 2. Role-based routing for Employees
    if (user.role === 'Employé') {
      if (!user.warehouse) { // Logout employee if no warehouse assigned
        const response = NextResponse.redirect(new URL('/login', request.url));
        response.cookies.delete('session');
        return response;
      }
      
      const assignedWarehouseSlug = user.warehouse.toLowerCase().replace(/ /g, '-').normalize('NFC');

      // Check if the employee is on a path for any warehouse
      if (pathname.startsWith('/warehouse/')) {
        const pathSegments = pathname.split('/');
        // pathSegments for '/warehouse/slug/page' will be ['', 'warehouse', 'slug', 'page']
        const requestedWarehouseSlug = pathSegments[2]?.normalize('NFC');

        // If the requested warehouse slug matches the employee's assigned one, let them pass.
        if (requestedWarehouseSlug === assignedWarehouseSlug) {
          return NextResponse.next();
        }
      }
      
      // For any other path (like '/', '/about', or the wrong warehouse), redirect to the correct warehouse page.
      return NextResponse.redirect(new URL(`/warehouse/${assignedWarehouseSlug}`, request.url));
    }
    
    // Admin user on any page (other than /login, which is handled above) is allowed.
    return NextResponse.next();
  }

  // User is NOT logged in
  // Allow access to /login, but redirect all other pages to /login
  if (pathname !== '/login') {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return NextResponse.next();
}

export const config = {
  // Match all routes except for static assets, API routes, etc.
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|logo.svg).*)'],
};
