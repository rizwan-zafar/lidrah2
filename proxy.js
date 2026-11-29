import { NextResponse } from 'next/server';
import { detectCountry, devCountry, headerCountry, publicIp } from '@/lib/geo';
import { COUNTRY_COOKIE, COUNTRY_HEADER, KNOWN_TTL, UNKNOWN_TTL, ipMark, readCountry, signCountry } from '@/lib/geo-token';
import { UNKNOWN_COUNTRY } from '@/lib/availability';

const RENEW_AFTER = 60 * 60;

// Decides the visitor's country, remembers it in a signed cookie and passes it to the server.
// The saved answer is reused only while the visitor keeps the same IP address.
export async function proxy(req) {
  const headers = new Headers(req.headers);
  headers.delete(COUNTRY_HEADER);

  const saved = await readCountry(req.cookies.get(COUNTRY_COOKIE)?.value);
  const override = devCountry();
  const fromHost = override ? null : headerCountry(req.headers);
  const ip = override || fromHost ? '' : publicIp(req.headers);
  const mark = await ipMark(ip);
  // a new address (VPN switched on or off, another network) means the country must be checked again
  const moved = Boolean(mark) && saved?.ip !== mark;

  let country = override || fromHost || (moved ? null : saved?.country);
  let ttl = 0; // greater than zero means the cookie needs writing

  if (!country) {
    country = (await detectCountry(ip)) || UNKNOWN_COUNTRY;
    ttl = country === UNKNOWN_COUNTRY ? UNKNOWN_TTL : KNOWN_TTL;
  } else if (fromHost && saved?.country !== fromHost) {
    ttl = KNOWN_TTL;
  } else if (!override && country !== UNKNOWN_COUNTRY && Date.now() / 1000 - saved.issuedAt > RENEW_AFTER) {
    ttl = KNOWN_TTL;
  }

  const token = await signCountry(country, ttl || KNOWN_TTL, mark);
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
  // prices and products differ by country, so no browser, CDN or hosting cache may keep a copy
  if (!req.nextUrl.pathname.startsWith('/uploads/')) res.headers.set('Cache-Control', 'private, no-store, max-age=0');
  return res;
}

// everything except build assets and static files
export const config = { matcher: ['/((?!_next/static|_next/image|api/stripe|.*\\.(?:png|jpe?g|gif|webp|svg|ico|md)$).*)'] };
