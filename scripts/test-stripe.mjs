// End-to-end tests for card payments, using a simulated Stripe (no account, no money).
//   npm run build
//   start the server with the settings listed in scripts/fake-stripe.mjs (PORT=3100)
//   TEST_BASE_URL=http://localhost:3100 node scripts/test-stripe.mjs
import { readFileSync } from 'node:fs';
import { PrismaClient } from '@prisma/client';
import { SignJWT } from 'jose';
import Stripe from 'stripe';
import adapter from '../lib/db-adapter.cjs';
import { startFakeStripe, FAKE_WEBHOOK_SECRET } from './fake-stripe.mjs';

for (const line of readFileSync(new URL('../.env', import.meta.url), 'utf8').split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?(.*?)"?\s*$/);
  if (m && !(m[1] in process.env)) process.env[m[1]] = m[2];
}
const BASE = process.env.TEST_BASE_URL || 'http://localhost:3100';
if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(BASE)) throw new Error('Run these tests against a local server only.');

const prisma = new PrismaClient({ adapter: adapter.createAdapter() });
const key = new TextEncoder().encode(process.env.AUTH_SECRET || 'dev-secret-change-me');
const sign = (claims) => new SignJWT(claims).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime('1h').sign(key);
const country = {};
for (const c of ['PK', 'US']) country[c] = `lidrah_country=${await sign({ c, use: 'geo' })}`;

let passed = 0;
const failures = [];
const check = (name, ok, detail = '') => {
  if (ok) passed++;
  else failures.push(name);
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok || !detail ? '' : `  -> ${detail}`}`);
};
const fake = await startFakeStripe();
const RUN = Date.now().toString(36);
const made = { users: [], product: null };

async function request(path, { method = 'GET', cookie = '', body, headers = {} } = {}) {
  const res = await fetch(BASE + path, { method, headers: { cookie, ...(body && { 'content-type': 'application/json' }), ...headers }, body, redirect: 'manual' });
  const text = await res.text();
  let json = {};
  try { json = JSON.parse(text); } catch {}
  return { status: res.status, text, json };
}

try {
  const customer = async (label) => {
    const u = await prisma.user.create({ data: { name: `Qx Pay ${label}`, email: `qxpay-${label}-${RUN}@example.com`, passwordHash: 'not-a-login', emailVerifiedAt: new Date() } });
    made.users.push(u);
    return { ...u, session: `lidrah_token=${await sign({ uid: u.id, role: 'USER' })}` };
  };
  const alice = await customer('alice');
  const bob = await customer('bob');
  made.product = await prisma.product.create({
    data: {
      name: `Qxpay ${RUN}`, slug: `qxpay-${RUN}`, sku: `QXPAY-${RUN}`, images: '/placeholder.svg', price: 5000, priceUsdCents: 2550,
      inPakistan: true, isWorldwide: true, variants: { create: [{ size: '42', stock: 50 }] },
    },
  });
  const stock = async () => (await prisma.variant.findFirst({ where: { productId: made.product.id } })).stock;
  const saved = (orderNo) => prisma.order.findUnique({ where: { orderNo: orderNo || '' } });
  const place = (who, where, extra = {}) => request('/api/orders', {
    method: 'POST', cookie: `${country[where]}; ${who.session}`,
    body: JSON.stringify({ name: who.name, email: who.email, phone: '0000000000', address: 'Test', city: 'Test', country: 'Testland', items: [{ productId: made.product.id, size: '42', qty: 2, price: 1 }], ...extra }),
  });
  const hook = (type, session, secret = FAKE_WEBHOOK_SECRET) => {
    const payload = JSON.stringify({ id: 'evt_test', object: 'event', type, data: { object: session } });
    const signature = new Stripe('sk_test_fake').webhooks.generateTestHeaderString({ payload, secret });
    return request('/api/stripe/webhook', { method: 'POST', body: payload, headers: { 'stripe-signature': signature } });
  };

  console.log('\n## Pakistan: cash on delivery only');
  const before = fake.sessions.size;
  const pk = await place(alice, 'PK', { paymentMethod: 'STRIPE' });
  const pkOrder = await saved(pk.json.orderNo);
  check('Pakistan order is cash on delivery', pk.status === 200 && pkOrder?.paymentMethod === 'COD' && !pk.json.url, pk.text);
  check('Stripe is never contacted for Pakistan', fake.sessions.size === before);
  const pkPage = await request('/checkout', { cookie: `${country.PK}; ${alice.session}` });
  // the cart lives in the browser, so check which payment method the server hands to the form
  const method = (page) => page.text.match(/payment[\\"]*:[\\"]*(cod|card|whatsapp)/)?.[1];
  check('Pakistan checkout is set to cash on delivery', method(pkPage) === 'cod', method(pkPage));

  console.log('\n## Worldwide: card payment');
  const usPage = await request('/checkout?cancelled=bad', { cookie: `${country.US}; ${alice.session}` });
  check('Checkout abroad is set to card payment', usPage.status === 200 && method(usPage) === 'card', method(usPage));
  const s0 = await stock();
  const us = await place(alice, 'US', { paymentMethod: 'COD', total: 1 });
  const order = await saved(us.json.orderNo);
  const session = fake.sessions.get(order?.stripeSessionId);
  check('Visitor abroad is sent to Stripe', us.status === 200 && us.json.url === session?.url, us.text);
  check('Order starts unpaid and cannot be switched to cash', order?.paymentMethod === 'STRIPE' && order.paymentStatus === 'UNPAID' && order.status === 'PENDING');
  check('Stripe is asked for the server price in dollars', session?.amount_total === 5100 && session.currency === 'usd' && order.total === 5100);
  check('Return addresses point to this site', session?.success_url.endsWith(`/order/${order.orderNo}`) && session.cancel_url.endsWith(`cancelled=${order.orderNo}`));
  check('Stock is held while paying', (await stock()) === s0 - 2);

  console.log('\n## Only Stripe can mark an order paid');
  const paid = { ...session, status: 'complete', payment_status: 'paid' };
  check('Webhook with a wrong signature is refused', (await hook('checkout.session.completed', paid, 'whsec_wrong')).status === 400);
  check('Unsigned webhook is refused', (await request('/api/stripe/webhook', { method: 'POST', body: JSON.stringify({ type: 'checkout.session.completed', data: { object: paid } }) })).status === 400);
  await hook('checkout.session.completed', { ...paid, amount_total: 1 });
  check('Wrong amount does not count as paid', (await saved(order.orderNo)).paymentStatus === 'UNPAID');
  await hook('checkout.session.completed', { ...paid, payment_status: 'unpaid' });
  check('Unfinished payment does not count as paid', (await saved(order.orderNo)).paymentStatus === 'UNPAID');
  const visit = await request(`/order/${order.orderNo}`, { cookie: `${country.US}; ${alice.session}` });
  check('Visiting the success page alone does not mark it paid', visit.text.includes('Payment not completed') && (await saved(order.orderNo)).paymentStatus === 'UNPAID');
  const ok = await hook('checkout.session.completed', paid);
  const after = await saved(order.orderNo);
  check('Signed payment marks the order paid and confirmed', ok.status === 200 && after.paymentStatus === 'PAID' && after.status === 'CONFIRMED' && !!after.paidAt);
  await hook('checkout.session.completed', paid);
  check('Repeated webhook changes nothing', (await saved(order.orderNo)).paidAt.getTime() === after.paidAt.getTime());
  await hook('checkout.session.expired', session);
  check('A paid order is never released', (await saved(order.orderNo)).status === 'CONFIRMED' && (await stock()) === s0 - 2);

  console.log('\n## Unpaid orders give their stock back');
  const s1 = await stock();
  const b = await saved((await place(alice, 'US')).json.orderNo);
  const expired = { ...fake.sessions.get(b.stripeSessionId), status: 'expired' };
  await hook('checkout.session.expired', expired);
  await hook('checkout.session.expired', expired);
  check('Expired payment cancels the order and restores stock once', (await saved(b.orderNo)).status === 'CANCELLED' && (await stock()) === s1);
  const c = await saved((await place(alice, 'US')).json.orderNo);
  const cancel = (who, no) => request(`/api/orders/${no}/cancel`, { method: 'POST', cookie: who ? `${country.US}; ${who.session}` : '' });
  check('Someone else cannot cancel the order', (await cancel(bob, c.orderNo)).status === 404 && (await cancel(null, c.orderNo)).status === 401);
  const gone = await cancel(alice, c.orderNo);
  check('Customer cancelling closes the Stripe page and restores stock', gone.json.released === true && fake.sessions.get(c.stripeSessionId).status === 'expired' && (await stock()) === s1, gone.text);
  await cancel(alice, c.orderNo);
  check('Cancelling twice does not add stock twice', (await stock()) === s1);
  const d = await saved((await place(alice, 'US')).json.orderNo);
  Object.assign(fake.sessions.get(d.stripeSessionId), { status: 'complete', payment_status: 'paid' });
  const late = await cancel(alice, d.orderNo);
  check('A payment that already succeeded cannot be cancelled away', late.json.released === false && (await saved(d.orderNo)).paymentStatus === 'PAID');
  const e = await saved((await place(alice, 'US')).json.orderNo);
  Object.assign(fake.sessions.get(e.stripeSessionId), { status: 'complete', payment_status: 'paid' });
  const returned = await request(`/order/${e.orderNo}`, { cookie: `${country.US}; ${alice.session}` });
  check('Payment is picked up on return even without a webhook', returned.text.includes('payment was received') && (await saved(e.orderNo)).paymentStatus === 'PAID');
  const s2 = await stock();
  const old = await saved((await place(alice, 'US')).json.orderNo);
  await prisma.order.update({ where: { id: old.id }, data: { createdAt: new Date(Date.now() - 60 * 60 * 1000) } });
  fake.sessions.get(old.stripeSessionId).status = 'expired';
  await place(bob, 'US', { items: [{ productId: made.product.id, size: '42', qty: 1 }] });
  check('Old abandoned orders are cleaned up', (await saved(old.orderNo)).status === 'CANCELLED' && (await stock()) === s2 - 1);

  console.log('\n## Failures and privacy');
  const s3 = await stock();
  fake.state.fail = true;
  const broken = await place(alice, 'US');
  fake.state.fail = false;
  check('If Stripe is down the customer is told and no stock is lost', broken.status === 502 && (await stock()) === s3, broken.text);
  const anon = await request(`/order/${order.orderNo}`);
  check('Order page needs login', [302, 303, 307].includes(anon.status));
  const other = await request(`/order/${order.orderNo}`, { cookie: bob.session });
  check('Another customer cannot see the order', other.status === 404 && !other.text.includes(alice.email));
  check('The owner can see the order', (await request(`/order/${order.orderNo}`, { cookie: alice.session })).status === 200);
} catch (error) {
  failures.push('test run crashed');
  console.error(error);
} finally {
  const ids = made.users.map((u) => u.id);
  await prisma.order.deleteMany({ where: { userId: { in: ids } } });
  if (made.product) await prisma.product.delete({ where: { id: made.product.id } });
  await prisma.user.deleteMany({ where: { id: { in: ids } } });
  await prisma.$disconnect();
  fake.close();
}

console.log(`\n${passed} passed, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
