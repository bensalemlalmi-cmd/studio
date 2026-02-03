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
    
    // Allow access if the current path starts with the assigned warehouse path.
    if (pathname.startsWith(assignedWarehousePath)) {
      return NextResponse.next();
    } else {
      // For any other path, redirect them to their assigned warehouse's root.
      // This prevents employees from accessing the admin dashboard or other warehouses.
      return NextResponse.redirect(new URL(assignedWarehousePath, request.url));
    }
  }
  
  // Admin user routing
  if (user.role === 'Admin') {
    // If an admin is inside a warehouse path, that's fine.
    // If an admin is at the root, they should stay there.
    // No specific redirection is needed for admins beyond the initial /login check.
  }
  
  return NextResponse.next();
}

export const config = {
  // Match all routes except for static assets, API routes, etc.
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|logo.svg).*)'],
};
