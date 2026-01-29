'use server';

import { cookies } from 'next/headers';
import type { SessionPayload, User } from '@/lib/types';
import { SignJWT, jwtVerify } from 'jose';

// This is a static secret key. It's crucial that this exact same key is used
// for both encryption (signing) and decryption (verifying).
// By defining the key and encoding it once at the module level, we ensure
// consistency between different Next.js runtimes (Node.js for actions, Edge for middleware).
const secretKey = 'a-very-secret-and-static-key-that-will-not-change-12345';
const key = new TextEncoder().encode(secretKey);

export async function encrypt(payload: any) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('24h')
    .sign(key);
}

export async function decrypt(input: string): Promise<any> {
  try {
    const { payload } = await jwtVerify(input, key, {
      algorithms: ['HS256'],
    });
    return payload;
  } catch (error) {
    // Log the error for debugging purposes on the server.
    // This can happen if the token is expired, malformed, or signed with a different key.
    console.error('JWT Decryption Error:', error);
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
