// End-to-end tests for the Pakistan and Worldwide markets.
// Needs a running local server and database. With GEO_DEV_COUNTRY in .env use a production server:
//   npm run build ; npx next start -p 3100 ; then run with TEST_BASE_URL=http://localhost:3100
// It creates temporary records, briefly edits one category and one product, then restores everything.
// The two detection checks look up public sample IP addresses with the configured lookup service.
import { readFileSync } from 'node:fs';
import { PrismaClient } from '@prisma/client';
import { SignJWT } from 'jose';
import adapter from '../lib/db-adapter.cjs';
import { startFakeStripe } from './fake-stripe.mjs';

for (const line of readFileSync(new URL('../.env', import.meta.url), 'utf8').split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?(.*?)"?\s*$/);
  if (m && !(m[1] in process.env)) process.env[m[1]] = m[2];
}
const BASE = process.env.TEST_BASE_URL || 'http://localhost:3000';
if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(BASE)) throw new Error('Run these tests against a local server only.');
if (process.env.GEO_DEV_COUNTRY && !process.env.TEST_BASE_URL) throw new Error('GEO_DEV_COUNTRY overrides detection in development. Test a production server (see the top of this file).');

const prisma = new PrismaClient({ adapter: adapter.createAdapter() });
const COOKIE = 'lidrah_country';
const key = new TextEncoder().encode(process.env.AUTH_SECRET || 'dev-secret-change-me');
const token = (c, secret = key) => new SignJWT({ c, use: 'geo' }).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime('1h').sign(secret);
const cookie = {};
for (const c of ['PK', 'US', 'GB', 'AE']) cookie[c] = `${COOKIE}=${await token(c)}`;

// orders from abroad are paid by card, simulated here (see fake-stripe.mjs for the server settings)
const fake = await startFakeStripe();
let passed = 0;
const failures = [];
const check = (name, ok, detail = '') => {
  if (ok) passed++;
  else failures.push(name);
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok || !detail ? '' : `  -> ${detail}`}`);
};
const section = (title) => console.log(`\n## ${title}`);

async function get(path, country, headers = {}) {
  const res = await fetch(BASE + path, { headers: { ...(country && { cookie: cookie[country] }), ...headers }, redirect: 'manual' });
  return { status: res.status, body: await res.text(), setCookie: res.headers.get('set-cookie') || '' };
}
async function post(path, data, country, headers = {}) {
  const res = await fetch(BASE + path, { method: 'POST', headers: { 'content-type': 'application/json', ...(country && { cookie: cookie[country] }), ...headers }, body: JSON.stringify(data) });
  return { status: res.status, body: await res.json().catch(() => ({})) };
}
const customer = { name: 'Availability Test', email: 'availability-test@example.com', phone: '0000000000', address: 'Test address', city: 'Test city' };
const signedIn = (country) => ({ cookie: [country && cookie[country], session].filter(Boolean).join('; ') });
const order = (p, country, headers, extra = {}) =>
  post('/api/orders', { ...customer, country: 'Testland', items: [{ productId: p.id, size: '42', qty: 1 }], ...extra }, country, { ...signedIn(country), ...headers });

const RUN = Date.now().toString(36);
const made = { categories: [], products: {}, user: null };
let session = ""; // login cookie of the temporary customer
const restore = [];

try {
  const BOTH = { inPakistan: true, isWorldwide: true };
  const PK_ONLY = { inPakistan: true, isWorldwide: false };
  const WW_ONLY = { inPakistan: false, isWorldwide: true };
  const category = async (label, markets) => {
    const c = await prisma.category.create({ data: { name: `Qxcat ${label} ${RUN}`, slug: `qx-cat-${label}-${RUN}`, ...markets, sortOrder: 999 } });
    made.categories.push(c);
    return c;
  };
  const both = await category('both', BOTH);
  const pk = await category('pk', PK_ONLY);
  const intl = await category('intl', WW_ONLY);
  // key, category, product markets, visible in Pakistan, visible worldwide, label
  const cases = [
    ['A', both, BOTH, true, true, 'Category both + product both'],
    ['B', both, PK_ONLY, true, false, 'Category both + product Pakistan'],
    ['C', pk, PK_ONLY, true, false, 'Category Pakistan + product Pakistan'],
    ['D', pk, BOTH, true, false, 'Category Pakistan + product both'],
    ['E', null, BOTH, true, true, 'No category + product both'],
    ['F', null, PK_ONLY, true, false, 'No category + product Pakistan'],
    ['H', both, WW_ONLY, false, true, 'Category both + product Worldwide'],
    ['I', intl, BOTH, false, true, 'Category Worldwide + product both'],
    ['J', pk, WW_ONLY, false, false, 'Category Pakistan + product Worldwide'],
    ['K', both, { ...BOTH, priceUsdCents: null }, true, false, 'Product both without a dollar price'],
  ];
  let n = 0;
  for (const [k, cat, markets] of cases) {
    n += 1;
    made.products[k] = await prisma.product.create({
      data: {
        name: `Qxitem${k} ${RUN}`, slug: `qx-${k.toLowerCase()}-${RUN}`, sku: `QX-${k}-${RUN}`, images: '/placeholder.svg',
        // distinct prices so each market's price can be recognised on the page
        price: 91000 + n, priceUsdCents: 77700 + n, color: 'Test colour', gender: 'MEN', ...markets, categoryId: cat?.id ?? null,
        variants: { create: [{ size: '42', stock: 20 }] },
      },
    });
  }
  // a Pakistan-only colour of product A, to check colour thumbnails
  made.products.G = await prisma.product.create({
    data: { name: made.products.A.name, slug: `qx-g-${RUN}`, sku: `QX-G-${RUN}`, color: 'Hidden colour', price: 1000, images: '/placeholder.svg', gender: 'MEN', ...PK_ONLY, categoryId: both.id, variants: { create: [{ size: '42', stock: 5 }] } },
  });
  const rupees = (p) => 'Rs. ' + p.price.toLocaleString('en-PK');
  const usd = (p) => '$' + (p.priceUsdCents / 100).toFixed(2);
  made.user = await prisma.user.create({ data: { name: customer.name, email: `qx-${RUN}@example.com`, passwordHash: 'not-a-login', emailVerifiedAt: new Date() } });
  session = 'lidrah_token=' + (await new SignJWT({ uid: made.user.id, role: 'USER' }).setProtectedHeader({ alg: 'HS256' }).setExpirationTime('1h').sign(key));
  const { products } = made;

  section('Login is required to order');
  const anonymous = await post('/api/orders', { ...customer, items: [{ productId: products.A.id, size: '42', qty: 1 }] }, 'PK');
  check('Order without login is refused', anonymous.status === 401 && !anonymous.body.orderNo, JSON.stringify(anonymous.body));
  const fake = await post('/api/orders', { ...customer, items: [{ productId: products.A.id, size: '42', qty: 1 }] }, 'PK', { cookie: `${cookie.PK}; lidrah_token=forged` });
  check('Order with a forged login is refused', fake.status === 401);
  const checkoutOut = await get('/checkout', 'PK');
  check('Checkout page sends visitors to login', [302, 303, 307].includes(checkoutOut.status), `status ${checkoutOut.status}`);
  check('Checkout page opens when signed in', (await get('/checkout', null, signedIn('PK'))).status === 200);
  const mine = await order(products.A, 'PK');
  check('Signed-in order is saved to that account', (await prisma.order.findUnique({ where: { orderNo: mine.body.orderNo || '' } }))?.userId === made.user.id);
  const has = (body, p) => body.includes(`/products/${p.slug}"`) || body.includes(`/products/${p.slug}\\"`);

  section('Visibility, price, cart and checkout in each market');
  for (const [k, , , inPk, abroad, label] of cases) {
    const p = products[k];
    for (const country of ['PK', 'US']) {
      const pkv = country === 'PK';
      const visible = pkv ? inPk : abroad;
      const verb = visible ? 'shown' : 'blocked';
      const page = await get(`/products/${p.slug}`, country);
      check(`${label} | ${country} | direct URL ${verb}`, visible ? page.status === 200 && page.body.includes(p.name) : page.status === 404 && !page.body.includes(p.name), `status ${page.status}`);
      if (visible) check(`${label} | ${country} | shows only its own price`, page.body.includes(pkv ? rupees(p) : usd(p)) && !page.body.includes(pkv ? usd(p) : rupees(p)));
      const search = await get(`/search?q=QX-${k}-${RUN}`, country);
      check(`${label} | ${country} | search ${verb}`, has(search.body, p) === visible);
      const list = await get('/collections/all?sort=newest', country);
      check(`${label} | ${country} | listing ${verb}`, has(list.body, p) === visible);
      const cart = await post('/api/cart/validate', { ids: [p.id] }, country);
      const price = pkv ? p.price : p.priceUsdCents;
      check(`${label} | ${country} | cart ${visible ? 'accepts at market price' : 'rejects'}`,
        visible ? cart.body.prices?.[p.id] === price && cart.body.currency === (pkv ? 'PKR' : 'USD') : cart.body.unavailable?.includes(p.id), JSON.stringify(cart.body));
      // a tampered price in the request must be ignored
      const placed = await order(p, country, {}, { items: [{ productId: p.id, size: '42', qty: 1, price: 1 }], currency: 'PKR' });
      if (!visible) check(`${label} | ${country} | checkout rejects`, placed.status === 400 && placed.body.unavailable?.includes(p.id), JSON.stringify(placed.body));
      else {
        const saved = await prisma.order.findUnique({ where: { orderNo: placed.body.orderNo || '' }, include: { items: true } });
        check(`${label} | ${country} | order saved with market price, free delivery, right payment`,
          !!saved && saved.total === price && saved.shipping === 0 && saved.currency === (pkv ? 'PKR' : 'USD') && saved.country === (pkv ? 'Pakistan' : 'Testland') && saved.items[0].price === price && saved.paymentMethod === (pkv ? 'COD' : 'STRIPE'),
          JSON.stringify(placed.body));
      }
    }
  }
  const noCountry = await order(products.A, 'US', {}, { country: '' });
  check('International order without a country is refused', noCountry.status === 400 && !noCountry.body.orderNo);
  const spoof = await order(products.A, 'PK', {}, { country: 'Narnia' });
  check('Pakistan orders are always recorded as Pakistan', (await prisma.order.findUnique({ where: { orderNo: spoof.body.orderNo || '' } }))?.country === 'Pakistan');
  const cheap = await get(`/collections/${both.slug}?min=777.07&max=777.07`, 'US');
  check('Dollar price filter works', has(cheap.body, products.H) && !has(cheap.body, products.A));

  section('Scenarios 5-6: direct access and API attempts');
  const blockedStock = () => prisma.variant.findFirst({ where: { productId: products.B.id } }).then((v) => v.stock);
  const stockBefore = await blockedStock();
  const mixed = await post('/api/orders', { ...customer, country: 'Testland', items: [{ productId: products.A.id, size: '42', qty: 1 }, { productId: products.B.id, size: '42', qty: 1 }] }, 'US', signedIn('US'));
  check('Mixed cart with one restricted item is rejected whole', mixed.status === 400 && !mixed.body.orderNo);
  check('Rejected checkout leaves stock unchanged', (await blockedStock()) === stockBefore);
  check('Checkout error does not reveal the product name', !JSON.stringify(mixed.body).includes(products.B.name));
  const rsc = await get(`/products/${products.B.slug}`, 'US', { RSC: '1' });
  check('Client-side navigation request (RSC) does not leak a restricted product', !rsc.body.includes(products.B.name));
  check('Restricted category URL is 404 internationally', (await get(`/collections/${pk.slug}`, 'US')).status === 404);
  check('Restricted category URL opens in Pakistan', (await get(`/collections/${pk.slug}`, 'PK')).status === 200);
  check('Worldwide-only category is 404 in Pakistan', (await get(`/collections/${intl.slug}`, 'PK')).status === 404);
  check('Worldwide-only category opens abroad', (await get(`/collections/${intl.slug}`, 'US')).status === 200);
  const catUS = await get(`/collections/${both.slug}`, 'US');
  check('Worldwide category lists only Worldwide products internationally', has(catUS.body, products.A) && !has(catUS.body, products.B));
  const aPage = await get(`/products/${products.A.slug}`, 'US');
  check('Pakistan Only colour is not offered internationally', !has(aPage.body, products.G));
  check('Pakistan Only colour is offered in Pakistan', has((await get(`/products/${products.A.slug}`, 'PK')).body, products.G));
  check('Related products exclude restricted items', ['B', 'C', 'D', 'F'].every((k) => !has(aPage.body, products[k])));
  check('Name search for a restricted item returns nothing', !has((await get(`/search?q=${encodeURIComponent(products.D.name)}`, 'US')).body, products.D));
  check('Search by restricted category name returns nothing', !has((await get(`/search?q=${encodeURIComponent(pk.name)}`, 'US')).body, products.D));
  check('Unknown and invalid cart ids are rejected safely', (await post('/api/cart/validate', { ids: [999999999, 'x', -1] }, 'US')).body.unavailable?.join() === '999999999');
  check('Malformed cart request gives 400', (await post('/api/cart/validate', { ids: 'x' }, 'US')).status === 400);

  section('Menus and home page');
  const boots = await prisma.category.findUnique({ where: { slug: 'boots' } });
  const best = await prisma.product.findFirst({ where: { isActive: true, isBestSeller: true }, orderBy: { id: 'asc' } });
  const sliders = await prisma.category.findUnique({ where: { slug: 'sliders' } });
  for (const [model, row] of [['category', boots], ['category', sliders], ['product', best]]) {
    if (!row) continue;
    restore.push(() => prisma[model].update({ where: { id: row.id }, data: { isWorldwide: row.isWorldwide, ...(model === 'product' && { priceUsdCents: row.priceUsdCents }) } }));
    await prisma[model].update({ where: { id: row.id }, data: { isWorldwide: false, ...(model === 'product' && { priceUsdCents: 12300 }) } });
  }
  const homeUS = await get('/', 'US');
  const homePK = await get('/', 'PK');
  if (boots) check('Menu hides a Pakistan Only category internationally', !homeUS.body.includes('/collections/boots') && homePK.body.includes('/collections/boots'));
  if (sliders) check('Home page hides the sliders feature when that category is restricted', !homeUS.body.includes('/collections/sliders') && homePK.body.includes('/collections/sliders'));
  if (best) check('Home page hides a restricted best seller', !has(homeUS.body, best) && has(homePK.body, best));

  section('Scenarios 9-10: visitors by country');
  for (const country of ['US', 'GB', 'AE']) {
    check(`${country} visitor cannot open a Pakistan Only product`, (await get(`/products/${products.C.slug}`, country)).status === 404);
  }
  check('PK visitor can open a Pakistan Only product', (await get(`/products/${products.C.slug}`, 'PK')).status === 200);

  section('Detection, persistence and tampering');
  const target = `/products/${products.C.slug}`;
  const none = await get(target);
  check('Undetectable visitor is treated as international', none.status === 404);
  check('Country cookie is set, HttpOnly and SameSite', /lidrah_country=/.test(none.setCookie) && /httponly/i.test(none.setCookie) && /samesite=lax/i.test(none.setCookie));
  const fromPk = await get(target, null, { 'x-forwarded-for': '39.32.0.1' });
  check('Pakistani IP address is detected as Pakistan', fromPk.status === 200, `status ${fromPk.status} (needs the lookup service)`);
  const fromUs = await get(target, null, { 'x-forwarded-for': '8.8.8.8' });
  check('US IP address is treated as international', fromUs.status === 404);
  const saved = fromPk.setCookie.match(/lidrah_country=[^;]+/)?.[0];
  const again = await get(target, null, { cookie: saved || '', 'x-forwarded-for': '8.8.8.8' });
  check('Country is checked again when the IP changes', again.status === 404 && /lidrah_country=/.test(again.setCookie), `status ${again.status}`);
  const same = await get(target, null, { cookie: saved || '', 'x-forwarded-for': '39.32.0.1' });
  check('Saved country is reused while the IP stays the same', same.status === 200 && !/lidrah_country=/.test(same.setCookie));
  const back = await get(target, null, { cookie: again.setCookie.match(/lidrah_country=[^;]+/)?.[0] || '', 'x-forwarded-for': '39.32.0.1' });
  check('Switching the IP back restores Pakistan', back.status === 200);
  check('Pages may not be cached', /no-store/.test((await fetch(BASE + '/', { headers: { cookie: cookie.PK } })).headers.get('cache-control') || ''));
  const forged = await token('PK', new TextEncoder().encode('not-the-real-secret'));
  check('Forged cookie is ignored', (await get(target, null, { cookie: `${COOKIE}=${forged}` })).status === 404);
  check('Plain "PK" cookie is ignored', (await get(target, null, { cookie: `${COOKIE}=PK` })).status === 404);
  check('Visitor-sent internal header is ignored', (await get(target, 'US', { 'x-visitor-country': 'PK' })).status === 404);
  check('Visitor-sent hosting header is ignored unless configured', process.env.GEO_COUNTRY_HEADER ? true : (await get(target, 'US', { 'cf-ipcountry': 'PK' })).status === 404);
  const bypass = { 'x-middleware-subrequest': 'middleware:middleware:middleware:middleware:middleware', 'x-visitor-country': 'PK' };
  check('Next.js middleware-skip attempt cannot unlock a product', (await get(target, null, bypass)).status === 404);
  check('Next.js middleware-skip attempt cannot buy a product', (await order(products.C, null, bypass)).status === 400);
} catch (error) {
  failures.push('test run crashed');
  console.error(error);
} finally {
  for (const undo of restore) await undo();
  const ids = Object.values(made.products).map((p) => p.id);
  if (made.user) await prisma.order.deleteMany({ where: { userId: made.user.id, items: { every: { productId: { in: ids } } } } });
  await prisma.product.deleteMany({ where: { id: { in: ids } } });
  await prisma.category.deleteMany({ where: { id: { in: made.categories.map((c) => c.id) } } });
  if (made.user) await prisma.user.delete({ where: { id: made.user.id } });
  await prisma.$disconnect();
  fake.close();
}

console.log(`\n${passed} passed, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
