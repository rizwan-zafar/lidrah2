'use server';
// Admin actions that edit, block and delete customers and their orders.
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { isEmail } from '@/lib/utils';
import { cancelPayment } from '@/lib/payments';
import { needsVerification, sendCode } from '@/lib/verify';

const s = (fd, k) => String(fd.get(k) ?? '').trim();
const id = (fd) => parseInt(s(fd, 'id')) || 0;
const go = (path, key, value) => {
  revalidatePath('/', 'layout');
  redirect(`${path}${path.includes('?') ? '&' : '?'}${key}=${encodeURIComponent(value)}`);
};

// the admin list or customer page the button was on, with its filters and page number
async function cameFrom(fallback) {
  const from = URL.parse((await headers()).get('referer') || '');
  if (!from || !/^\/admin\/(orders|customers)(\/\d+)?$/.test(from.pathname)) return fallback;
  from.searchParams.delete('error');
  from.searchParams.delete('saved');
  return from.pathname + from.search;
}

// reads text fields and checks them; returns { data } or { error }
function readFields(fd, rules) {
  const data = {};
  for (const [field, { max, required }] of Object.entries(rules)) {
    const value = s(fd, field);
    if (required && !value) return { error: `Enter the ${field}.` };
    if (value.length > max) return { error: `That ${field} is too long.` };
    data[field] = value || null;
  }
  return { data };
}

/* ---------- Customers (admin accounts cannot be changed here, so nobody locks the shop out) ---------- */
const findCustomer = async (userId) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.role !== 'USER') redirect('/admin/customers');
  return user;
};

export async function updateCustomer(fd) {
  await requireAdmin();
  const user = await findCustomer(id(fd));
  const page = `/admin/customers/${user.id}`;
  const { data, error } = readFields(fd, {
    name: { max: 100, required: true }, email: { max: 190, required: true }, phone: { max: 30 }, address: { max: 500 }, address2: { max: 120 }, city: { max: 100 }, state: { max: 60 }, postalCode: { max: 20 }, country: { max: 60 },
  });
  if (error) go(page, 'error', error);
  data.email = data.email.toLowerCase();
  if (!isEmail(data.email)) go(page, 'error', 'Enter a valid email address.');
  const changed = data.email !== user.email.toLowerCase();
  if (changed && (await prisma.user.findUnique({ where: { email: data.email } }))) go(page, 'error', 'Another account already uses that email.');
  // a new address has to be confirmed again, and any earlier code stops working
  const reset = { emailVerifiedAt: null, verifyCodeHash: null, verifyCodeSentAt: null, verifyAttempts: 0 };
  const saved = await prisma.user.update({ where: { id: user.id }, data: { ...data, ...(changed && reset) } });
  if (changed && needsVerification(saved)) await sendCode(saved, { background: true });
  go(page, 'saved', changed ? 'email' : 'details');
}

export async function setCustomerBlocked(fd) {
  await requireAdmin();
  const user = await findCustomer(id(fd));
  const block = s(fd, 'block') === '1';
  await prisma.user.update({ where: { id: user.id }, data: { blockedAt: block ? new Date() : null } });
  go(await cameFrom(`/admin/customers/${user.id}`), 'saved', block ? 'blocked' : 'unblocked');
}

export async function deleteCustomer(fd) {
  await requireAdmin();
  const user = await findCustomer(id(fd));
  const page = `/admin/customers/${user.id}`;
  if (fd.get('deleteOrders') === 'on') {
    const orders = await prisma.order.findMany({ where: { userId: user.id } });
    // close every open card payment first, so nothing is deleted if one of them cannot be closed
    for (const order of orders) {
      if (!(await closePayment(order))) go(page, 'error', `Nothing was deleted: the payment for ${order.orderNo} may be in progress. Check it in Stripe and try again.`);
    }
    for (const order of orders) await removeOrder(order.id);
  }
  // orders that are kept stay in the list, no longer linked to an account
  await prisma.user.delete({ where: { id: user.id } });
  go('/admin/customers', 'saved', 'deleted');
}

/* ---------- Orders ---------- */
// an unpaid card order must have its Stripe payment page closed, or it could still be paid
async function closePayment(order) {
  if (order.paymentMethod !== 'STRIPE' || order.paymentStatus === 'PAID' || order.status === 'CANCELLED') return true;
  return cancelPayment(order).catch(() => false);
}

// Deletes an order. Stock goes back only if the goods have not left (pending or confirmed).
const removeOrder = (orderId) =>
  prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: true } });
    if (!order) return;
    // matching on the status as well means stock cannot be returned twice
    const { count } = await tx.order.deleteMany({ where: { id: order.id, status: order.status } });
    if (!count || !['PENDING', 'CONFIRMED'].includes(order.status)) return;
    for (const it of order.items) {
      if (it.productId) await tx.variant.updateMany({ where: { productId: it.productId, size: it.size }, data: { stock: { increment: it.qty } } });
    }
  });

export async function deleteOrder(fd) {
  await requireAdmin();
  const order = await prisma.order.findUnique({ where: { id: id(fd) } });
  let back = await cameFrom('/admin/orders');
  if (back.startsWith(`/admin/orders/`)) back = '/admin/orders'; // that order's own page is about to disappear
  if (!order) redirect(back);
  if (!(await closePayment(order))) go(back, 'error', `${order.orderNo} was not deleted: its payment may be in progress. Check it in Stripe and try again.`);
  await removeOrder(order.id);
  go(back, 'saved', 'order-deleted');
}

// Delivery details only. The email stays as the customer's, and items and totals are not changed here.
export async function updateOrder(fd) {
  await requireAdmin();
  const order = await prisma.order.findUnique({ where: { id: id(fd) } });
  if (!order) redirect('/admin/orders');
  const page = `/admin/orders/${order.id}`;
  const { data, error } = readFields(fd, {
    name: { max: 100, required: true }, phone: { max: 30, required: true }, address: { max: 500, required: true },
    address2: { max: 120 }, city: { max: 100, required: true }, state: { max: 60 }, postalCode: { max: 20 }, country: { max: 60, required: true }, notes: { max: 2000 },
  });
  if (error) go(page, 'error', error);
  await prisma.order.update({ where: { id: order.id }, data });
  go(page, 'saved', 'order');
}
