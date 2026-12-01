// The shop's social media pages, edited in Admin > Social media.

// domains: the only web addresses accepted for each network (sub-domains such as www are fine)
export const SOCIALS = [
  { id: 'facebook', label: 'Facebook', example: 'https://facebook.com/yourpage', domains: ['facebook.com', 'fb.com', 'fb.me'] },
  { id: 'instagram', label: 'Instagram', example: 'https://instagram.com/yourname', domains: ['instagram.com'] },
  { id: 'tiktok', label: 'TikTok', example: 'https://tiktok.com/@yourname', domains: ['tiktok.com'] },
  { id: 'pinterest', label: 'Pinterest', example: 'https://pinterest.com/yourname', domains: ['pinterest.com', 'pin.it', 'pinterest.co.uk', 'pinterest.ca'] },
  { id: 'etsy', label: 'Etsy', example: 'https://etsy.com/shop/yourshop', domains: ['etsy.com', 'etsy.me'] },
];

export const settingKey = (id) => `social.${id}`;

// Turns what the admin typed into a safe https link. Returns '' for an empty box and null if it is not valid.
export function socialUrl(network, typed) {
  const text = String(typed || '').trim();
  if (!text) return '';
  if (text.length > 500 || /\s/.test(text)) return null;
  const url = URL.parse(/^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`);
  if (!url || !['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null;
  const host = url.hostname.toLowerCase();
  if (!network.domains.some((d) => host === d || host.endsWith(`.${d}`))) return null;
  url.protocol = 'https:';
  return url.href;
}
