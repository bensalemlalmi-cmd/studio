import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  // Temporarily bypassing authentication to allow access to all pages.
  return NextResponse.next();
}

export const config = {
  // Match all routes except for static assets, API routes, etc.
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|logo.svg).*)'],
};
