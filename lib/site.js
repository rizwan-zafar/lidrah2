// The site's public address, used in links sent to Stripe and in emails.
// On the live site it comes only from the settings, never from what a request claims.
export const siteUrl = (req) =>
  (process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || (process.env.NODE_ENV !== 'production' && req ? new URL(req.url).origin : '')).replace(/\/$/, '');
