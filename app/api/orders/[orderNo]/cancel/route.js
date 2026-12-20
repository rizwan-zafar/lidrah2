// Called when a customer comes back from Stripe without paying.
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getUser } from '@/lib/auth';
import { guestOwnsOrder } from '@/lib/guest';
import { cancelPayment } from '@/lib/payments';

export async function POST(_req, { params }) {
  const user = await getUser();
  const { orderNo } = await params;
  const mine = user || (await guestOwnsOrder(orderNo));
  if (!mine) return NextResponse.json({ error: 'Please log in' }, { status: 401 });
  const order = await prisma.order.findUnique({ where: { orderNo } });
  if (!order || (user ? order.userId !== user.id : order.userId !== null)) return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  if (order.paymentMethod !== 'STRIPE' || order.paymentStatus !== 'UNPAID') return NextResponse.json({ released: false });
  try {
    return NextResponse.json({ released: await cancelPayment(order) });
  } catch (error) {
    console.error(`Could not cancel order ${orderNo}: ${error.message}`);
    return NextResponse.json({ released: false }, { status: 502 });
  }
}
