'use server';

import { cookies } from 'next/headers';
import type { SessionPayload, User } from '@/lib/types';
import { SignJWT, jwtVerify } from 'jose';

// Using a static key to prevent inconsistencies between Node.js and Edge runtimes.
const secretKey = 'fallback-secret-key-for-development-static';
const getKey = () => new TextEncoder().encode(secretKey);

export async function encrypt(payload: any) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('24h')
    .sign(getKey());
}

export async function decrypt(input: string): Promise<any> {
  try {
    const { payload } = await jwtVerify(input, getKey(), {
      algorithms: ['HS256'],
    });
    return payload;
  } catch (error) {
    // This can happen if the token is expired or invalid.
    // Returning null will trigger a redirect to the login page.
    return null;
  }
}

export async function createSession(user: Omit<User, 'password'>) {
  const expires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
  const sessionPayload: SessionPayload = { user, expires };

  const session = await encrypt(sessionPayload);

  cookies().set('session', session, { expires, httpOnly: true });
}

export async function getSession(): Promise<SessionPayload | null> {
  const sessionCookie = cookies().get('session')?.value;
  if (!sessionCookie) return null;
  return await decrypt(sessionCookie);
}

export async function deleteSession() {
  cookies().delete('session');
}
