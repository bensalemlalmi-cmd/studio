
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getSession } from '@/lib/auth';

export async function middleware(request: NextRequest) {
  const session = await getSession();
  const { pathname } = request.nextUrl;

  // If the user has a session, handle their authenticated routes.
  if (session) {
    const { user } = session;
    
    // If a logged-in admin user tries to access a page that is not the admin dashboard,
    // redirect them to the admin dashboard.
    if (user.role === 'Admin' && pathname.startsWith('/warehouse/')) {
        return NextResponse.redirect(new URL('/', request.url));
    }
    
    // If an employee tries to access the root admin page, redirect them to their warehouse.
    if (user.role === 'Employé' && user.warehouse && pathname === '/') {
       const warehouseSlug = user.warehouse.toLowerCase().replace(/ /g, '-');
       return NextResponse.redirect(new URL(`/warehouse/${warehouseSlug}`, request.url));
    }

    // Enforce role-based routing for employees
    if (user.role === 'Employé') {
      if (!user.warehouse) {
        // An employee without an assigned warehouse is an invalid state; log them out.
        const response = NextResponse.redirect(new URL('/auth/dev-login', request.url));
        response.cookies.delete('session');
        return response;
      }
      
      const assignedWarehouseSlug = user.warehouse.toLowerCase().replace(/ /g, '-');
      const assignedWarehousePath = `/warehouse/${assignedWarehouseSlug}`;
      
      // If an employee is on a path that doesn't belong to their warehouse, redirect them.
      if (!pathname.startsWith(assignedWarehousePath) && pathname !== '/capture-image') {
        return NextResponse.redirect(new URL(assignedWarehousePath, request.url));
      }
    }
    
    // If all checks pass for an authenticated user, allow the request to proceed.
    return NextResponse.next();
  }

  // --- Handle all unauthenticated users ---

  // For any unauthenticated request, the only allowed paths are the ones that
  // create the session or are genuinely public (like the image capture page).
  // Everything else will trigger the auto-login flow.
  const isAllowedUnauthenticatedPath = pathname.startsWith('/auth/dev-login') || pathname.startsWith('/capture-image');

  if (isAllowedUnauthenticatedPath) {
    return NextResponse.next();
  }

  // For any other path an unauthenticated user tries to access (including `/login` or `/`),
  // redirect them to the developer auto-login handler to create a session.
  return NextResponse.redirect(new URL('/auth/dev-login', request.url));
}

export const config = {
  // Match all routes except for static assets, API routes, etc.
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|logo.svg).*)'],
};
