// Production entry point for cPanel / CreemHost: `node server.js`.
// For local development keep using `npm run dev`.
process.env.NODE_ENV = 'production';
process.chdir(__dirname);

const { createServer } = require('node:http');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const next = require('next');
const { startUploadCleanup } = require('./upload-cleanup.js');

const port = process.env.PORT || 3000;
// not HOSTNAME: on Linux that is the machine's own name
const hostname = process.env.HOST || '127.0.0.1';

const app = next({ dev: false, hostname, port: Number(port) || 3000 });
const handle = app.getRequestHandler();

const PRIVATE = /^(10\.|127\.|0\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|::1$|f[cd]|fe80)/i;

// Files that admins upload after the app has started are not known to Next's static
// server until the next restart, so serve /uploads/* straight from disk.
const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads');
const TYPES = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

async function serveUpload(req, res, pathname) {
  let rel;
  try {
    rel = decodeURIComponent(pathname.slice('/uploads/'.length));
  } catch {
    return false;
  }
  const file = path.normalize(path.join(UPLOAD_DIR, rel));
  if (!file.startsWith(UPLOAD_DIR + path.sep)) return false; // no path traversal
  const type = TYPES[path.extname(file).toLowerCase()];
  if (!type) return false;
  let info;
  try {
    info = await fsp.stat(file);
  } catch {
    return false;
  }
  if (!info.isFile()) return false;
  const headers = {
    'Content-Type': type,
    'Content-Length': info.size,
    'Cache-Control': 'public, max-age=3600',
    'X-Content-Type-Options': 'nosniff',
  };
  if (type === 'image/svg+xml') {
    headers['Content-Security-Policy'] = "default-src 'none'; style-src 'unsafe-inline'";
  }
  res.writeHead(200, headers);
  if (req.method === 'HEAD') res.end();
  else fs.createReadStream(file).pipe(res);
  return true;
}

app
  .prepare()
  .then(() => {
    createServer(async (req, res) => {
      // When visitors connect straight to this process or Passenger reports their address,
      // use that address and discard any X-Forwarded-For they sent themselves.
      // Behind a local reverse proxy the address is private, so the proxy's header is kept.
      const address = String(req.socket.remoteAddress || '').replace(/^::ffff:/i, '');
      if (address && !PRIVATE.test(address)) req.headers['x-forwarded-for'] = address;

      if (req.method === 'GET' || req.method === 'HEAD') {
        const pathname = (req.url || '').split('?')[0];
        if (pathname.startsWith('/uploads/')) {
          try {
            if (await serveUpload(req, res, pathname)) return;
          } catch {
            // fall through to Next
          }
        }
      }
      handle(req, res);
    }).listen(port, hostname, () => {
      console.log(`Ready on Port ${hostname}:${port}`);
      startUploadCleanup();
    });
  })
  .catch((error) => {
    console.error('Could not start the app:', error);
    process.exit(1);
  });