/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // server-only packages, loaded from node_modules instead of being bundled
  serverExternalPackages: ['@prisma/client', '@prisma/adapter-mariadb', 'mariadb', 'nodemailer'],
  // Legacy/duplicate product URLs -> canonical ones (301, permanent)
  async redirects() {
    return [
      {
        source: '/products/handcrafted-leather-tote-bag-black-brown-brwon-905131',
        destination: '/products/handcrafted-leather-tote-bag-black-brown-90513',
        permanent: true,
      },
    ];
  },
  experimental: { serverActions: { bodySizeLimit: '25mb' }, proxyClientMaxBodySize: '25mb' },
};
module.exports = nextConfig;
