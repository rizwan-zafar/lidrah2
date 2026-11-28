// Signed "visitor country" token. Used by proxy.js and by server code.
// Signing means a visitor cannot edit the cookie, or send the internal header, to pose as being in Pakistan.
import { SignJWT, jwtVerify } from 'jose';

export const COUNTRY_COOKIE = 'lidrah_country';
export const COUNTRY_HEADER = 'x-visitor-country';
export const KNOWN_TTL = 60 * 60 * 24; // one day, renewed while the visitor keeps browsing
export const UNKNOWN_TTL = 60 * 10; // retry detection soon if it failed

const secret = () => {
  const value = process.env.AUTH_SECRET || (process.env.NODE_ENV !== 'production' ? 'dev-secret-change-me' : '');
  if (!value) throw new Error('AUTH_SECRET must be set');
  return new TextEncoder().encode(value);
};

export const signCountry = (country, ttl) =>
  new SignJWT({ c: country, use: 'geo' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + ttl)
    .sign(secret());

export async function readCountry(token) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ['HS256'] });
    return payload.use === 'geo' && /^[A-Z]{2}$/.test(payload.c) ? { country: payload.c, issuedAt: payload.iat } : null;
  } catch {
    return null;
  }
}
