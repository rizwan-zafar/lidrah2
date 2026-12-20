// Guest checkout: a customer without an account can order and look at their own order.
// A signed cookie remembers which order numbers this browser placed, so nobody can open
// another customer's order by guessing its number.
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { authSecret as secret } from './secret';

const COOKIE = 'lidrah_guest_orders';
const MAX_ORDERS = 20;

async function readOrders() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return [];
  try {
    const { payload } = await jwtVerify(token, secret());
    return Array.isArray(payload.o) ? payload.o.map(String) : [];
  } catch {
    return [];
  }
}

export async function rememberGuestOrder(orderNo) {
  const list = [...new Set([...(await readOrders()), orderNo])].slice(-MAX_ORDERS);
  const token = await new SignJWT({ o: list })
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

export async function guestOwnsOrder(orderNo) {
  return (await readOrders()).includes(String(orderNo));
}

// Simple limit per address so the open checkout cannot be used to flood the shop with fake orders.
// It lives in memory, so it resets when the server restarts, which is enough for this purpose.
const hits = new Map();
export function guestRateLimited(ip, max = 5, windowMs = 60 * 60 * 1000) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
  return false;
}
