// Helpers for the search and filter bars on list pages.

// search params as trimmed strings (a repeated param keeps its first value)
export const readParams = (searchParams) =>
  Object.fromEntries(Object.entries(searchParams || {}).map(([k, v]) => [k, String(Array.isArray(v) ? v[0] : v).trim()]));

// the separate words of a search, so "black loafer" finds a black product named Loafer
export const words = (q) => (q || '').split(/\s+/).filter(Boolean).slice(0, 8);

// true when every word of the search appears in at least one of the fields
export const matches = (q, ...fields) => {
  const text = fields.filter(Boolean).join(' ').toLowerCase();
  return words(q).every((w) => text.includes(w.toLowerCase()));
};
