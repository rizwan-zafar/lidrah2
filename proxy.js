import { NextResponse } from 'next/server';
import { detectCountry, devCountry } from '@/lib/geo';
import { COUNTRY_COOKIE, COUNTRY_HEADER, KNOWN_TTL, UNKNOWN_TTL, readCountry, signCountry } from '@/lib/geo-token';
import { UNKNOWN_COUNTRY } from '@/lib/availability';

const RENEW_AFTER = 60 * 60;

// Decides the visitor's country once, remembers it in a signed cookie and passes it to the server.
export async function proxy(req) {
  const headers = new Headers(req.headers);
  headers.delete(COUNTRY_HEADER);

  const saved = await readCountry(req.cookies.get(COUNTRY_COOKIE)?.value);
  const override = devCountry();
  let country = override || saved?.country;
  let ttl = 0; // greater than zero means the cookie needs writing

  if (!country) {
    country = (await detectCountry(req.headers)) || UNKNOWN_COUNTRY;
    ttl = country === UNKNOWN_COUNTRY ? UNKNOWN_TTL : KNOWN_TTL;
  } else if (!override && country !== UNKNOWN_COUNTRY && Date.now() / 1000 - saved.issuedAt > RENEW_AFTER) {
    ttl = KNOWN_TTL;
  }

  const token = await signCountry(country, ttl || KNOWN_TTL);
  headers.set(COUNTRY_HEADER, token);
  const res = NextResponse.next({ request: { headers } });
  if (ttl) {
    res.cookies.set(COUNTRY_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: ttl,
    });
  }
  return res;
}

// everything except build assets and static files
export const config = { matcher: ['/((?!_next/static|_next/image|.*\\.(?:png|jpe?g|gif|webp|svg|ico|md)$).*)'] };
