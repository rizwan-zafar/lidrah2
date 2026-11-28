// Connects Prisma to MySQL / MariaDB through the pure-JavaScript "mariadb" driver.
// Shared by the app, the seed script and other tools.
const { PrismaMariaDb } = require('@prisma/adapter-mariadb');

// Turns DATABASE_URL into driver settings. User and password may be URL-encoded (& -> %26, # -> %23).
function databaseConfig(url = process.env.DATABASE_URL) {
  if (!url) throw new Error('DATABASE_URL is not set');
  let u;
  try {
    u = new URL(url);
  } catch {
    throw new Error('DATABASE_URL is not a valid URL. URL-encode special characters in the password.');
  }
  const host = u.hostname.replace(/^\[|\]$/g, '');
  const socket = u.searchParams.get('socket');
  return {
    ...(socket ? { socketPath: socket } : { host: host === 'localhost' ? '127.0.0.1' : host, port: Number(u.port) || 3306 }),
    user: decodeURIComponent(u.username),
    password: decodeURIComponent(u.password),
    database: decodeURIComponent(u.pathname.replace(/^\//, '')),
    // shared hosting limits connections per account
    connectionLimit: Number(u.searchParams.get('connection_limit')) || 5,
    // needed by MySQL 8 password authentication over a local, unencrypted connection
    allowPublicKeyRetrieval: true,
  };
}

const createAdapter = (url) => new PrismaMariaDb(databaseConfig(url));

module.exports = { createAdapter, databaseConfig };
