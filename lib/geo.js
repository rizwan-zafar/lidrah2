// IP geolocation, used by proxy.js. Uses only web-standard APIs.
// Order: 1) developer override  2) trusted hosting header  3) IP lookup service

const LOOKUP_TIMEOUT_MS = 2000;
const CACHE_TTL_MS = 60 * 60 * 1000;
const CACHE_MAX = 5000;
const cache = new Map();

// XX = unknown and T1 = Tor in Cloudflare's header
const clean = (value) => {
  const code = String(value || '').trim().toUpperCase();
  return /^[A-Z]{2}$/.test(code) && code !== 'XX' ? code : null;
};

export const devCountry = () => (process.env.NODE_ENV !== 'production' ? clean(process.env.GEO_DEV_COUNTRY) : null);

// The proxy in front of the site appends the real client address to the END of X-Forwarded-For,
// so entries further left can be forged by the visitor and are ignored.
export function clientIp(headers) {
  const list = (headers.get('x-forwarded-for') || '').split(',').map((s) => s.trim()).filter(Boolean);
  const hops = Math.max(1, parseInt(process.env.GEO_PROXY_HOPS) || 1);
  const ip = (list[list.length - hops] || headers.get('x-real-ip') || '').replace(/^::ffff:/i, '');
  return /^[0-9a-fA-F:.]{3,45}$/.test(ip) ? ip : '';
}

export const isPrivateIp = (ip) =>
  !ip || /^(10\.|127\.|0\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.)/.test(ip) || /^(::1?$|f[cd]|fe80)/i.test(ip);

async function lookup(ip) {
  const template = process.env.GEO_LOOKUP_URL || 'https://api.country.is/{ip}';
  if (template === 'off') return null;
  const hit = cache.get(ip);
  if (hit && hit.expires > Date.now()) return hit.country;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LOOKUP_TIMEOUT_MS);
  try {
    const res = await fetch(template.replace('{ip}', encodeURIComponent(ip)), { signal: controller.signal, cache: 'no-store' });
    if (!res.ok) return null;
    const data = await res.json();
    const country = clean(data.country || data.country_code || data.countryCode);
    if (country) {
      if (cache.size >= CACHE_MAX) cache.clear();
      cache.set(ip, { country, expires: Date.now() + CACHE_TTL_MS });
    }
    return country;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// The visitor's public address, or '' when there is none (local network, or the host hides it).
export function publicIp(headers) {
  const ip = clientIp(headers);
  return isPrivateIp(ip) ? '' : ip;
}

// The country the host reports on this request. Only trust a header the host is known to
// overwrite; otherwise anyone could send it.
export function headerCountry(headers) {
  const trusted = process.env.GEO_COUNTRY_HEADER || (process.env.VERCEL ? 'x-vercel-ip-country' : '');
  return trusted ? clean(headers.get(trusted)) : null;
}

// Looks an address up. Returns a two-letter country code, or null when it cannot be determined.
export const detectCountry = async (ip) => (ip ? lookup(ip) : null);
