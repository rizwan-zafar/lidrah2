// The wording of every email the shop sends.
import { after } from 'next/server';
import { prisma } from './prisma';
import { sendMail } from './mail';
import { money } from './utils';
import { PHONE_DISPLAY, EMAIL, ORDER_ALERT_EMAIL } from './contact';
import { siteUrl } from './site';
import { addressLines } from './address';
import { itemNameWithSize, lineItemLabel } from './sizes';

// everything typed by a customer is escaped before it goes into HTML
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const page = (title, body, button) => `<!doctype html>
<html><body style="margin:0;padding:24px;background:#f4ede2;font-family:Arial,Helvetica,sans-serif;color:#15110e">
<div style="max-width:560px;margin:0 auto;background:#fcf9f4;border-radius:16px;padding:28px">
<p style="margin:0 0 20px;font-size:20px;letter-spacing:4px">LIDRAH</p>
<h1 style="margin:0 0 12px;font-size:22px">${esc(title)}</h1>
${body}
${button ? `<p style="margin:24px 0"><a href="${esc(button.href)}" style="display:inline-block;background:#15110e;color:#fcf9f4;text-decoration:none;border-radius:999px;padding:12px 26px">${esc(button.label)}</a></p>` : ''}
<p style="margin:24px 0 0;font-size:12px;color:#75695e">Questions? Reply to this email, write to ${esc(EMAIL)} or call ${esc(PHONE_DISPLAY)}.</p>
</div></body></html>`;
const para = (text) => `<p style="margin:0 0 12px;font-size:14px;line-height:1.6">${esc(text)}</p>`;

export function sendCodeEmail(user, code, minutes) {
  const hello = `Hello ${user.name},`;
  const why = `Enter this code on the Lidrah website to confirm your email. It works for ${minutes} minutes.`;
  const ignore = 'If you did not create this account, you can ignore this email.';
  return sendMail({
    to: user.email,
    name: user.name,
    subject: 'Your Lidrah verification code',
    text: `${hello}\n\n${why}\n\nCode: ${code}\n\n${ignore}`,
    html: page('Your verification code', `${para(hello)}${para(why)}<p style="margin:20px 0;font-size:32px;font-weight:bold;letter-spacing:8px">${esc(code)}</p>${para(ignore)}`),
  });
}

const STATUS = {
  PENDING: ['is pending', 'Your order is waiting to be confirmed.'],
  CONFIRMED: ['is confirmed', 'We have confirmed your order and are getting it ready.'],
  SHIPPED: ['has been shipped', 'Your order is on its way to you.'],
  DELIVERED: ['has been delivered', 'Your order has been delivered. We hope you enjoy it.'],
  CANCELLED: ['has been cancelled', 'Your order has been cancelled.'],
};

// kind: 'placed' (cash on delivery received), 'paid' (card payment received), 'status' (changed by the shop)
function wording(order, kind) {
  const paidCancel = order.status === 'CANCELLED' && order.paymentStatus === 'PAID';
  if (paidCancel) return ['is cancelled', 'Your order is cancelled. We received your payment and will contact you about the refund.'];
  if (kind === 'placed') return ['has been received', 'Thank you for your order. You will pay in cash when it is delivered.'];
  if (kind === 'paid') return ['is confirmed', 'Thank you for your order. Your card payment was received.'];
  return STATUS[order.status] || ['has been updated', 'Your order has been updated.'];
}

export async function sendOrderEmail(orderId, kind = 'status') {
  try {
    const order = await prisma.order.findUnique({ where: { id: orderId }, include: { items: true } });
    if (!order) return false;
    const [headline, message] = wording(order, kind);
    const title = `Order ${order.orderNo} ${headline}`;
    const hello = `Hello ${order.name},`;
    const lines = order.items.map((i) => [lineItemLabel(i.name, i.size, i.qty), money(i.price * i.qty, order.currency)]);
    const totals = [['Delivery', order.shipping ? money(order.shipping, order.currency) : 'Free'], ['Total', money(order.total, order.currency)]];
    const address = ['Delivering to:', order.name, ...addressLines(order)];
    const base = siteUrl();
    const link = base ? `${base}/order/${order.orderNo}` : '';
    const rows = [...lines, ...totals]
      .map(([label, value]) => `<tr><td style="padding:8px 0;border-top:1px solid #e8ddcd">${esc(label)}</td><td style="padding:8px 0;border-top:1px solid #e8ddcd;text-align:right;white-space:nowrap">${esc(value)}</td></tr>`)
      .join('');
    return await sendMail({
      to: order.email,
      name: order.name,
      subject: title,
      text: [hello, '', message, '', ...[...lines, ...totals].map(([l, v]) => `${l}: ${v}`), '', ...address, link].join('\n'),
      html: page(title, `${para(hello)}${para(message)}<table style="width:100%;border-collapse:collapse;font-size:14px;margin:16px 0">${rows}</table><p style="margin:0 0 12px;font-size:14px;line-height:1.6">${address.map(esc).join('<br>')}</p>`, link && { href: link, label: 'View your order' }),
    });
  } catch (error) {
    console.error(`Could not prepare the email for order ${orderId}: ${error.message}`);
    return false;
  }
}

// Tells the shop about a new order, with everything needed to prepare it.
export async function sendAdminOrderEmail(orderId) {
  try {
    const order = await prisma.order.findUnique({ where: { id: orderId }, include: { items: { include: { product: { select: { sku: true } } } } } });
    if (!order) return false;
    const card = order.paymentMethod === 'STRIPE';
    const amount = (n) => money(n, order.currency);
    const title = `New order ${order.orderNo}: ${amount(order.total)}`;
    const payment = card ? (order.paymentStatus === 'PAID' ? 'Card (Stripe): PAID' : 'Card (Stripe): NOT PAID') : 'Cash on delivery';
    const warning = order.status === 'CANCELLED' ? 'This order is cancelled but a payment arrived. Do not ship it; refund it in Stripe.' : '';
    const info = [
      ['Order number', order.orderNo],
      ['Placed', order.createdAt.toLocaleString('en-GB', { timeZone: 'Asia/Karachi', dateStyle: 'medium', timeStyle: 'short' }) + ' (Pakistan time)'],
      ['Status', order.status],
      ['Payment', payment],
      ['Customer', order.name],
      ['Email', order.email],
      ['Phone', order.phone],
      ['Ship to', [order.name, ...addressLines(order)].join('\n')],
      ['Notes', order.notes || 'None'],
    ];
    const items = order.items.map((i) => [
      `${itemNameWithSize(i.name, i.size)}${i.product?.sku ? ` (SKU ${i.product.sku})` : ''}`,
      `${i.qty} × ${amount(i.price)} = ${amount(i.price * i.qty)}`,
    ]);
    const totals = [['Subtotal', amount(order.subtotal)], ['Delivery', order.shipping ? amount(order.shipping) : 'Free'], ['Total', amount(order.total)]];
    const base = siteUrl();
    const link = base ? `${base}/admin/orders/${order.id}` : '';
    const table = (rows) => `<table style="width:100%;border-collapse:collapse;font-size:14px;margin:0 0 18px">${rows
      .map(([label, value]) => `<tr><td style="padding:7px 10px 7px 0;border-top:1px solid #e8ddcd;vertical-align:top">${esc(label)}</td><td style="padding:7px 0;border-top:1px solid #e8ddcd;text-align:right;white-space:pre-line">${esc(value)}</td></tr>`)
      .join('')}</table>`;
    const plain = (rows) => rows.map(([l, v]) => `${l}: ${v}`).join('\n');
    return await sendMail({
      to: process.env.ORDER_ALERT_EMAIL || ORDER_ALERT_EMAIL,
      name: 'Lidrah Orders',
      replyTo: order.email, // "Reply" writes to the customer
      subject: title,
      text: [warning, plain(info), 'Items', plain(items), plain(totals), link].filter(Boolean).join('\n\n'),
      html: page(title, `${warning ? para(warning) : ''}${table(info)}${para('Items')}${table(items)}${table(totals)}`, link && { href: link, label: 'Open in admin' }),
    });
  } catch (error) {
    console.error(`Could not prepare the shop's email for order ${orderId}: ${error.message}`);
    return false;
  }
}

// sends after the response has gone out, so nobody waits for the mail server
export function queueOrderEmail(orderId, kind) {
  after(() => sendOrderEmail(orderId, kind));
  // a new order: cash orders when placed, card orders once paid
  if (kind === 'placed' || kind === 'paid') after(() => sendAdminOrderEmail(orderId));
}
