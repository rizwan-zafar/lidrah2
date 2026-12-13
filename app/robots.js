const base = (process.env.NEXT_PUBLIC_SITE_URL || 'https://lidrah.com').replace(/\/$/, '');

export default function robots() {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/account', '/admin', '/affiliate', '/cart', '/checkout', '/order', '/api/', '/go/', '/search', '/uploads/'],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
