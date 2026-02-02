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
        const warehouseSlug = user.warehouse.toLowerCase().replace(/ /g, '-');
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
      
      const assignedWarehouseSlug = user.warehouse.toLowerCase().replace(/ /g, '-');
      const pathSegments = pathname.split('/'); // e.g., ['', 'warehouse', 'magasin-pièces', 'history']

      // Check if it's a warehouse path and get the slug from the URL
      const isWarehousePath = pathSegments.length >= 3 && pathSegments[1] === 'warehouse';
      const currentWarehouseSlug = isWarehousePath ? pathSegments[2] : null;

      // If the employee is not on their assigned warehouse page, redirect them.
      if (currentWarehouseSlug !== assignedWarehouseSlug) {
          const assignedWarehousePath = `/warehouse/${assignedWarehouseSlug}`;
          return NextResponse.redirect(new URL(assignedWarehousePath, request.url));
      }
      
      // If slugs match, allow access.
      return NextResponse.next();
    }
    
    // 3. Admin user on any page (other than /login, which is handled above) is allowed.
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
