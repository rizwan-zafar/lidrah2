// Signed "visitor country" token. Used by proxy.js and by server code.
// Signing means a visitor cannot edit the cookie, or send the internal header, to pose as being in Pakistan.
import { SignJWT, jwtVerify } from 'jose';
import { authSecret as secret } from './secret';

export const COUNTRY_COOKIE = 'lidrah_country';
export const COUNTRY_HEADER = 'x-visitor-country';
export const KNOWN_TTL = 60 * 60 * 24; // one day, renewed while the visitor keeps browsing
export const UNKNOWN_TTL = 60; // retry detection soon if it failed

// short one-way mark of an IP address, so a change of network (for example a VPN) is noticed
export async function ipMark(ip) {
  if (!ip) return '';
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ip));
  return Array.from(new Uint8Array(hash).slice(0, 8), (b) => b.toString(16).padStart(2, '0')).join('');
}

export const signCountry = (country, ttl, ip = '') =>
  new SignJWT({ c: country, use: 'geo', ...(ip && { ip }) })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + ttl)
    .sign(secret());

export async function readCountry(token) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ['HS256'] });
    return payload.use === 'geo' && /^[A-Z]{2}$/.test(payload.c) ? { country: payload.c, issuedAt: payload.iat, ip: payload.ip || '' } : null;
  } catch {
    return null;
  }
}
