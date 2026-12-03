// Rules for affiliate pages: usernames, outside links and marketplace names.
import { prisma } from './prisma';

export const MAX_PRODUCTS = 200;
export const AUTO_APPROVE_KEY = 'affiliate.autoApprove';
export const STATUS = { PENDING: 'Waiting for approval', APPROVED: 'Live', SUSPENDED: 'Suspended' };

// Names that are (or may become) pages of the shop itself, or could be used to pose as the shop.
const RESERVED = new Set(
  ('about account admin affiliate affiliates api app art assets auth blog blogs brand cart checkout collections contact faq faqs go help home images lidrah login logout ' +
    'mail news order orders page pages photos placeholder privacy products public register return sale search shop signup static store stores support terms uploads user users www official info robots sitemap favicon icon')
    .split(' ')
);

// Returns '' when the username can be used, otherwise what is wrong with it.
export function usernameProblem(name) {
  if (!/^[a-z0-9](?:[a-z0-9_-]{1,28})[a-z0-9]$/.test(name)) return 'Use 3 to 30 small letters or numbers. Hyphens and underscores are allowed in the middle.';
  if (RESERVED.has(name) || name.startsWith('lidrah')) return 'That username is reserved. Please choose another.';
  return '';
}

// URL.parse() would need a newer Node than some servers have
function parse(text) {
  try {
    return new URL(text);
  } catch {
    return null;
  }
}

// A safe address of another website, or null. Any marketplace is accepted.
export function productUrl(typed) {
  const text = String(typed || '').trim();
  if (!text || text.length > 2000 || /\s/.test(text)) return null;
  const url = parse(/^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`);
  if (!url || !['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null;
  const host = url.hostname.toLowerCase();
  // a real domain name: no IP addresses, "localhost" or one-word hosts
  if (!/^([a-z0-9-]+\.)+[a-z][a-z0-9-]+$/.test(host) || /\.(local|localhost|internal)$/.test(host)) return null;
  return url.href;
}

const SHOPS = [
  [/(^|\.)amazon\.[a-z.]+$|(^|\.)amzn\.(to|eu)$/, 'Amazon'],
  [/(^|\.)daraz\./, 'Daraz'],
  [/(^|\.)ebay\.[a-z.]+$/, 'eBay'],
  [/(^|\.)etsy\.com$|(^|\.)etsy\.me$/, 'Etsy'],
  [/(^|\.)aliexpress\./, 'AliExpress'],
  [/(^|\.)walmart\.com$/, 'Walmart'],
  [/(^|\.)temu\.com$/, 'Temu'],
  [/(^|\.)shein\.com$/, 'SHEIN'],
  [/(^|\.)noon\.com$/, 'noon'],
  [/(^|\.)flipkart\.com$/, 'Flipkart'],
];

// "Amazon", "Daraz" … or the website's own name for anything else
export function marketplace(link) {
  const host = parse(link)?.hostname.toLowerCase().replace(/^www\./, '') || '';
  return SHOPS.find(([pattern]) => pattern.test(host))?.[1] || host;
}

// An approved page of an account that is not blocked, or null. Also null before the database step.
export async function publicProfile(username) {
  try {
    return await prisma.affiliateProfile.findFirst({ where: { username, status: 'APPROVED', user: { is: { blockedAt: null } } } });
  } catch (error) {
    console.error(`Affiliate pages could not be read: ${error.message.split('\n').pop()}`);
    return null;
  }
}
