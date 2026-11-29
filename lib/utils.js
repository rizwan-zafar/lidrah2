export const SITE = process.env.NEXT_PUBLIC_SITE_NAME || 'Lidrah';

// Amounts are whole rupees for PKR, and cents for USD.
export const money = (n, currency = 'PKR') =>
  currency === 'USD'
    ? '$' + (Number(n || 0) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : 'Rs. ' + Number(n || 0).toLocaleString('en-PK');

// one plain address: no spaces, commas or angle brackets
export const isEmail = (v) => /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(String(v || ''));

export const slugify = (s) =>
  String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

// Product.images is stored as newline separated URLs
export const imgs = (p) => {
  const list = String(p?.images || '').split('\n').map((s) => s.trim()).filter(Boolean);
  return list.length ? list : ['/placeholder.svg'];
};

export const discountPct = (p) =>
  p.comparePrice && p.comparePrice > p.price
    ? Math.round(((p.comparePrice - p.price) / p.comparePrice) * 100)
    : 0;

