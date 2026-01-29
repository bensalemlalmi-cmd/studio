'use server';

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { decrypt } from '@/lib/auth';

export async function middleware(request: NextRequest) {
  const sessionCookie = request.cookies.get('session')?.value;
  const { pathname } = request.nextUrl;
  const isAuthPage = pathname === '/login';

  let sessionPayload = null;
  if (sessionCookie) {
    try {
      sessionPayload = await decrypt(sessionCookie);
      // Check for expiration
      if (sessionPayload && new Date(sessionPayload.expires) < new Date()) {
        sessionPayload = null;
      }
    } catch (e) {
      // Invalid token, treat as no session
      sessionPayload = null;
    }
  }

  // If the user is on the login page but is already logged in, redirect them away.
  if (isAuthPage) {
    if (sessionPayload) {
      return NextResponse.redirect(new URL('/', request.url));
    }
    return NextResponse.next();
  }

  // If the user is trying to access a protected page without a session, redirect to login.
  /* // TEMPORARILY DISABLED FOR DEBUGGING
  if (!sessionPayload) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }
  */

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|logo.svg).*)'],
};
