// The key that signs login sessions and the visitor-country cookie.
export function authSecret() {
  const value = process.env.AUTH_SECRET || '';
  if (process.env.NODE_ENV === 'production' && (value.length < 16 || value.startsWith('change-me'))) {
    throw new Error('Set AUTH_SECRET to a long random string (at least 16 characters).');
  }
  return new TextEncoder().encode(value || 'dev-secret-change-me');
}
