// Called when a customer comes back from Stripe without paying.
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getUser } from '@/lib/auth';
import { cancelPayment } from '@/lib/payments';

export async function POST(_req, { params }) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'Please log in' }, { status: 401 });
  const { orderNo } = await params;
  const order = await prisma.order.findUnique({ where: { orderNo } });
  if (!order || order.userId !== user.id) return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  if (order.paymentMethod !== 'STRIPE' || order.paymentStatus !== 'UNPAID') return NextResponse.json({ released: false });
  try {
    return NextResponse.json({ released: await cancelPayment(order) });
  } catch (error) {
    console.error(`Could not cancel order ${orderNo}: ${error.message}`);
    return NextResponse.json({ released: false }, { status: 502 });
  }
}
