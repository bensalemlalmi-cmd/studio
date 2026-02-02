import { cookies } from 'next/headers';
import type { SessionPayload, User } from '@/lib/types';
import { SignJWT, jwtVerify } from 'jose';

// Using a static key to avoid environment inconsistencies.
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
    // This error can be expected if the token is expired or invalid.
    // We don't need to log it in production.
    return null;
  }
}

export async function createSession(user: Omit<User, 'password'>) {
  const expires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
  const sessionPayload: SessionPayload = { user, expires };

  const session = await encrypt(sessionPayload);

  // In development (not on HTTPS), the 'secure' flag must be false.
  // 'lax' is a good default for sameSite and is required when secure is false.
  cookies().set('session', session, { 
    expires, 
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' 
  });
}

export async function getSession(): Promise<SessionPayload | null> {
  const sessionCookie = cookies().get('session')?.value;
  if (!sessionCookie) return null;
  
  const decryptedPayload = await decrypt(sessionCookie);
  
  // If decryption fails (e.g., invalid token) or payload is null, return null
  if (!decryptedPayload) {
      await deleteSession(); // Proactively delete invalid cookie
      return null;
  }
  
  // Also check for expiration from the payload, just in case.
  if (new Date(decryptedPayload.expires) < new Date()) {
      // If expired, proactively delete the cookie and return null
      await deleteSession();
      return null;
  }

  return decryptedPayload;
}

export async function deleteSession() {
  // Match the sameSite and secure options used in createSession for consistency
  cookies().set('session', '', { 
      expires: new Date(0), 
      path: '/',
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax'
  });
}
