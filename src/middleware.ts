import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const sessionCookie = request.cookies.get('session');
  const { pathname } = request.nextUrl;

  const isAuthPage = pathname === '/login';

  // If trying to access login page
  if (isAuthPage) {
    // If logged in (cookie exists), redirect to home
    if (sessionCookie) {
      return NextResponse.redirect(new URL('/', request.url));
    }
    // If not logged in, allow access
    return NextResponse.next();
  }

  // For all other protected pages
  // If not logged in (no cookie), redirect to login
  if (!sessionCookie) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('next', pathname); // Keep track of where user was going
    return NextResponse.redirect(loginUrl);
  }

  // If cookie exists, let the request pass.
  // The actual validation will happen in the page/layout Server Component.
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|logo.svg).*)'],
};
