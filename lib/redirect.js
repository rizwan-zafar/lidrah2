// Only ever send people to a page on this site after logging in (never to another website).
export const safePath = (value, fallback = '/account') =>
  typeof value === 'string' && /^\/(?![\/\\])[^\s\\]*$/.test(value) ? value : fallback;
