/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // server-only packages, loaded from node_modules instead of being bundled
  serverExternalPackages: ['@prisma/client', '@prisma/adapter-mariadb', 'mariadb', 'nodemailer'],
  experimental: { serverActions: { bodySizeLimit: '25mb' }, proxyClientMaxBodySize: '25mb' },
};
module.exports = nextConfig;
