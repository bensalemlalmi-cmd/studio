import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getSession } from '@/lib/auth';

export async function middleware(request: NextRequest) {
  const session = await getSession();
  const { pathname } = request.nextUrl;

  const publicPaths = ['/login', '/setup', '/auth/dev-login', '/capture-image'];

  // If the user has a session, handle their authenticated routes.
  if (session) {
    const { user } = session;
    
    // If a logged-in user tries to access the setup/login pages, redirect them away.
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
      if (!pathname.startsWith(assignedWarehousePath) && pathname !== '/capture-image') {
        return NextResponse.redirect(new URL(assignedWarehousePath, request.url));
      }
    }
    
    // If all checks pass, allow the request to proceed.
    return NextResponse.next();
  }

  // --- Handle unauthenticated users ---

  // Allow access to explicitly public paths without redirection.
  if (publicPaths.includes(pathname)) {
    return NextResponse.next();
  }

  // For any other path, redirect to the developer auto-login handler.
  // This makes the auto-login the default for any unauthenticated access,
  // bypassing the manual login page entirely.
  return NextResponse.redirect(new URL('/auth/dev-login', request.url));
}

export const config = {
  // Match all routes except for static assets, API routes, etc.
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|logo.svg).*)'],
};
