
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getSession } from '@/lib/auth';

export async function middleware(request: NextRequest) {
  const session = await getSession();
  const { pathname } = request.nextUrl;

  const publicPaths = ['/login', '/setup', '/capture-image'];

  if (session) {
    const { user } = session;

    // If logged in, redirect away from login/setup pages
    if (pathname === '/login' || pathname === '/setup') {
        return NextResponse.redirect(new URL('/', request.url));
    }

    // Role-based redirects for employees
    if (user.role === 'Employé') {
        if (user.warehouse) {
            const assignedWarehouseSlug = user.warehouse.toLowerCase().replace(/ /g, '-');
            const assignedWarehousePath = `/warehouse/${assignedWarehouseSlug}`;
            if (pathname === '/') {
                return NextResponse.redirect(new URL(assignedWarehousePath, request.url));
            }
            if (!pathname.startsWith(assignedWarehousePath) && pathname !== '/capture-image') {
                return NextResponse.redirect(new URL(assignedWarehousePath, request.url));
            }
        } else {
            // Employee without warehouse, log them out.
            const response = NextResponse.redirect(new URL('/login', request.url));
            response.cookies.delete('session');
            return response;
        }
    }

    return NextResponse.next();
  }

  // Unauthenticated users
  if (!publicPaths.includes(pathname)) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return NextResponse.next();
}

export const config = {
  // Match all routes except for static assets, API routes, etc.
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|logo.svg).*)'],
};
