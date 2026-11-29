'use client';
import { useEffect } from 'react';
import { useCart } from '@/components/CartProvider';

// Empties the cart after a successful card payment, once, and only for the order just paid for
export default function ClearPaidCart({ orderNo }) {
  const { clear, ready } = useCart();
  useEffect(() => {
    if (!ready || localStorage.getItem('lidrah_pending_order') !== orderNo) return;
    localStorage.removeItem('lidrah_pending_order');
    clear();
  }, [ready, orderNo]);
  return null;
}
