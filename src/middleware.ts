import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSessionCookie = request.cookies.has('session');
  const isLoginPage = pathname.startsWith('/login');

  // If trying to access login page
  if (isLoginPage) {
    // If logged in (has cookie), redirect to dashboard, otherwise stay on login.
    if (hasSessionCookie) {
      return NextResponse.redirect(new URL('/', request.url));
    }
    return NextResponse.next();
  }

  // For all other pages, if there's no session cookie, redirect to login.
  if (!hasSessionCookie) {
    const loginUrl = new URL('/login', request.url);
    // Preserve the original path to redirect back after login
    if (pathname !== '/') {
        loginUrl.searchParams.set('next', pathname);
    }
    return NextResponse.redirect(loginUrl);
  }

  // If has cookie, let them proceed. The page/layout will do the final validation.
  return NextResponse.next();
}

export const config = {
  // Match all routes except for static assets, API routes, etc.
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|logo.svg).*)'],
};
