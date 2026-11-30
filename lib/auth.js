import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { prisma } from './prisma';
import { authSecret as secret } from './secret';

const COOKIE = 'lidrah_token';

export async function createSession(user) {
  const token = await new SignJWT({ uid: user.id, role: user.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('30d')
    .sign(secret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function destroySession() {
  (await cookies()).set(COOKIE, '', { path: '/', maxAge: 0 });
}

export async function getUser() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    const user = await prisma.user.findUnique({
      where: { id: payload.uid },
      select: { id: true, name: true, email: true, phone: true, address: true, address2: true, city: true, state: true, postalCode: true, country: true, role: true, createdAt: true, emailVerifiedAt: true, blockedAt: true },
    });
    return user?.blockedAt ? null : user; // blocking ends open sessions at once
  } catch {
    return null;
  }
}

export async function requireAdmin() {
  const user = await getUser();
  if (!user || user.role !== 'ADMIN') redirect('/account/login?next=/admin');
  return user;
}

export async function requireUser() {
  const user = await getUser();
  if (!user) redirect('/account/login?next=/account');
  return user;
}
