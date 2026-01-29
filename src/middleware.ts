import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { decrypt } from '@/lib/auth';

async function getSessionFromCookie(request: NextRequest) {
    const cookie = request.cookies.get('session')?.value;
    if (!cookie) return null;

    try {
        const session = await decrypt(cookie);
        if (session && new Date(session.expires) > new Date()) {
            return session;
        }
        return null;
    } catch (e) {
        return null;
    }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isLoginPage = pathname.startsWith('/login');

  const session = await getSessionFromCookie(request);

  // If on login page:
  if (isLoginPage) {
    // If logged in, redirect to home. Otherwise, allow access.
    return session 
      ? NextResponse.redirect(new URL('/', request.url)) 
      : NextResponse.next();
  }

  // For all other pages:
  // If not logged in, redirect to login page.
  if (!session) {
    const loginUrl = new URL('/login', request.url);
    // Preserve the original path to redirect back after login
    if (pathname !== '/') {
        loginUrl.searchParams.set('next', pathname);
    }
    return NextResponse.redirect(loginUrl);
  }

  // If logged in, allow access.
  return NextResponse.next();
}

export const config = {
  // Match all routes except for static assets, API routes, etc.
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|logo.svg).*)'],
};
