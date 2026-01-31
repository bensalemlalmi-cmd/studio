import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getSession } from '@/lib/auth';

export async function middleware(request: NextRequest) {
  const session = await getSession();
  const { pathname } = request.nextUrl;

  // If user is on the login page
  if (pathname === '/login') {
    // If they are already logged in, redirect them away from login page
    if (session) {
      if (session.user.role === 'Admin') {
        return NextResponse.redirect(new URL('/', request.url));
      }
      if (session.user.role === 'Employé' && session.user.warehouse) {
        const warehouseSlug = session.user.warehouse.toLowerCase().replace(/ /g, '-');
        return NextResponse.redirect(new URL(`/warehouse/${warehouseSlug}`, request.url));
      }
      // Fallback for employee with no warehouse
      return NextResponse.redirect(new URL('/', request.url));
    }
    // Allow unauthenticated users to access the login page
    return NextResponse.next();
  }

  // For any other page, if there is no session, redirect to login
  if (!session) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  const { user } = session;

  // Admin has access to all pages (except what's handled by page-level logic like delivery notes)
  if (user.role === 'Admin') {
    return NextResponse.next();
  }

  // Employee-specific logic
  if (user.role === 'Employé') {
    // If an employee has no assigned warehouse, they are logged out.
    if (!user.warehouse) {
      const response = NextResponse.redirect(new URL('/login', request.url));
      response.cookies.delete('session');
      return response;
    }

    const assignedWarehouseSlug = user.warehouse.toLowerCase().replace(/ /g, '-');
    const isAccessingTheirWarehouse = pathname.startsWith(`/warehouse/${assignedWarehouseSlug}`);
    
    // If an employee tries to access the root admin page or another warehouse, redirect them to their own.
    if (pathname === '/' || !isAccessingTheirWarehouse) {
      return NextResponse.redirect(new URL(`/warehouse/${assignedWarehouseSlug}`, request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  // Match all routes except for static assets, API routes, etc.
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|logo.svg).*)'],
};
