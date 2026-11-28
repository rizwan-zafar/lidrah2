// Production entry point for cPanel (Setup Node.js App / Passenger): `node server.js`.
// For local development keep using `npm run dev`.
process.env.NODE_ENV = 'production';
process.chdir(__dirname);

const { createServer } = require('node:http');
const next = require('next');

const port = process.env.PORT || 3000;
// not HOSTNAME: on Linux that is the machine's own name
const hostname = process.env.HOST || '127.0.0.1';

const app = next({ dev: false, hostname, port: Number(port) || 3000 });
const handle = app.getRequestHandler();

const PRIVATE = /^(10\.|127\.|0\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|::1$|f[cd]|fe80)/i;

app
  .prepare()
  .then(() => {
    createServer((req, res) => {
      // When visitors connect straight to this process or Passenger reports their address,
      // use that address and discard any X-Forwarded-For they sent themselves.
      // Behind a local reverse proxy the address is private, so the proxy's header is kept.
      const address = String(req.socket.remoteAddress || '').replace(/^::ffff:/i, '');
      if (address && !PRIVATE.test(address)) req.headers['x-forwarded-for'] = address;
      handle(req, res);
    }).listen(port, hostname, () => console.log(`Ready on Port ${hostname}:${port}`));
  })
  .catch((error) => {
    console.error('Could not start the app:', error);
    process.exit(1);
  });
