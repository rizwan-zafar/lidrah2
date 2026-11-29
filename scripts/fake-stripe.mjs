// A stand-in for Stripe's API used by the tests, so no real account or money is involved.
// Start the app under test with:
//   STRIPE_SECRET_KEY=sk_test_fake  STRIPE_WEBHOOK_SECRET=whsec_test_secret
//   STRIPE_API_BASE=http://127.0.0.1:12111  SITE_URL=http://localhost:3100
import { createServer } from 'node:http';

export const FAKE_WEBHOOK_SECRET = 'whsec_test_secret';

export function startFakeStripe(port = 12111) {
  const sessions = new Map();
  const state = { sessions, fail: false };
  let n = 0;
  const server = createServer(async (req, res) => {
    let body = '';
    for await (const chunk of req) body += chunk;
    const send = (status, data) => {
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(data));
    };
    const missing = () => send(404, { error: { type: 'invalid_request_error', message: 'No such session' } });
    const [, id, action] = req.url.split('?')[0].match(/^\/v1\/checkout\/sessions(?:\/([^/]+))?(?:\/(expire))?$/) || [];

    if (req.method === 'POST' && req.url === '/v1/checkout/sessions') {
      if (state.fail) return send(500, { error: { type: 'api_error', message: 'Simulated failure' } });
      const form = new URLSearchParams(body);
      let total = 0;
      const lines = [];
      for (let i = 0; form.has(`line_items[${i}][quantity]`); i++) {
        const line = {
          qty: Number(form.get(`line_items[${i}][quantity]`)),
          price: Number(form.get(`line_items[${i}][price_data][unit_amount]`)),
          name: form.get(`line_items[${i}][price_data][product_data][name]`),
        };
        total += line.qty * line.price;
        lines.push(line);
      }
      const sid = `cs_test_${Date.now()}_${++n}`;
      const session = {
        id: sid, object: 'checkout.session', status: 'open', payment_status: 'unpaid', url: `https://checkout.stripe.test/${sid}`,
        amount_total: total, currency: form.get('line_items[0][price_data][currency]'), metadata: { orderNo: form.get('metadata[orderNo]') },
        success_url: form.get('success_url'), cancel_url: form.get('cancel_url'), lines,
      };
      sessions.set(sid, session);
      return send(200, session);
    }
    const session = sessions.get(id);
    if (!session) return missing();
    if (req.method === 'POST' && action === 'expire') session.status = 'expired';
    return send(200, session);
  });
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve({ ...state, state, close: () => server.close() })));
}
