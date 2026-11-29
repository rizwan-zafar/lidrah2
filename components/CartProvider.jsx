'use client';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const Ctx = createContext(null);
export const useCart = () => useContext(Ctx);

export default function CartProvider({ children, currency = 'PKR' }) {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [removed, setRemoved] = useState([]); // names of items the server says cannot be bought
  const [check, setCheck] = useState(0);
  const ids = [...new Set(items.map((x) => x.productId))].sort().join(',');

  useEffect(() => {
    try {
      setItems(JSON.parse(localStorage.getItem('lidrah_cart') || '[]'));
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem('lidrah_cart', JSON.stringify(items));
  }, [items, ready]);

  // the server decides what this visitor may buy: on load, after changes, when the cart opens
  useEffect(() => {
    if (!ready || !ids) return;
    let stale = false;
    fetch('/api/cart/validate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids: ids.split(',') }) })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (stale || !d?.unavailable) return;
        const gone = new Set(d.unavailable);
        setItems((prev) => {
          if (gone.size) setRemoved([...new Set(prev.filter((x) => gone.has(x.productId)).map((x) => x.name))]);
          // keep prices and currency in step with the server
          const next = prev
            .filter((x) => !gone.has(x.productId))
            .map((x) => (d.prices[x.productId] && (x.price !== d.prices[x.productId] || x.currency !== d.currency) ? { ...x, price: d.prices[x.productId], currency: d.currency } : x));
          return next.length === prev.length && next.every((x, i) => x === prev[i]) ? prev : next;
        });
      })
      .catch(() => {}); // checkout checks again on the server
    return () => { stale = true; };
  }, [ids, ready, open, check, currency]);
  const revalidate = () => setCheck((n) => n + 1);

  const add = (item, qty = 1) => {
    setItems((prev) => {
      const i = prev.findIndex((x) => x.productId === item.productId && x.size === item.size);
      if (i >= 0) {
        const copy = [...prev];
        copy[i] = { ...copy[i], qty: copy[i].qty + qty };
        return copy;
      }
      return [...prev, { ...item, qty }];
    });
    setRemoved([]);
    setOpen(true);
  };
  const setQty = (productId, size, qty) =>
    setItems((prev) =>
      prev.map((x) => (x.productId === productId && x.size === size ? { ...x, qty: Math.max(1, qty) } : x))
    );
  const remove = (productId, size) =>
    setItems((prev) => prev.filter((x) => !(x.productId === productId && x.size === size)));
  const clear = () => setItems([]);

  const value = useMemo(
    () => ({
      items, ready, currency, open, setOpen, add, setQty, remove, clear, removed, revalidate,
      count: items.reduce((s, x) => s + x.qty, 0),
      subtotal: items.reduce((s, x) => s + x.qty * x.price, 0),
    }),
    [items, open, removed, currency, ready]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
