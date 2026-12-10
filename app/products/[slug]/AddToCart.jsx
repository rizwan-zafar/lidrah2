'use client';
import { useEffect, useState } from 'react';
import { useCart } from '@/components/CartProvider';
import { HeartIcon } from '@/components/Icons';
import { money } from '@/lib/utils';
import SizeChartButton from '@/components/SizeChartButton';
import { chartsFor, footLengths, ONE_SIZE, sizeLabel, variantSystem } from '@/lib/sizes';
import FootLength from '@/components/FootLength';

const WISHLIST = 'lidrah_wishlist';
const readSaved = () => {
  try { return JSON.parse(localStorage.getItem(WISHLIST) || '[]'); } catch { return []; }
};

export default function AddToCart({ product, variants, image, gender, hasSizes = true }) {
  // only numbered shoe sizes have a chart, not "One Size" items
  const charts = hasSizes && variants.some((v) => /^\d+$/.test(v.size)) ? chartsFor(gender) : [];
  const { add } = useCart();
  const preset = !hasSizes ? ONE_SIZE : (variants.length === 1 && variants[0].stock > 0 ? variants[0].size : '');
  const [size, setSize] = useState(preset);
  const [err, setErr] = useState(false);
  const [saved, setSaved] = useState(false);
  const stock = variants.find((v) => v.size === size)?.stock;
  const system = variantSystem(variants); // 'US', 'EU' or ''
  const soldOut = variants.every((v) => v.stock <= 0);

  useEffect(() => setSaved(readSaved().includes(product.id)), [product.id]);

  const toggleSaved = () => {
    const rest = readSaved().filter((id) => id !== product.id);
    try { localStorage.setItem(WISHLIST, JSON.stringify(saved ? rest : [...rest, product.id])); } catch {}
    setSaved(!saved);
  };

  const submit = () => {
    if (!size) {
      setErr(false);
      requestAnimationFrame(() => setErr(true));
      document.getElementById('sizes')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }
    setErr(false);
    add({ productId: product.id, slug: product.slug, name: product.name, color: product.color, price: product.price, currency: product.currency, image, size });
  };

  return (
    <>
      {hasSizes ? (
        <div className="opt" id="sizes">
          <div className="opt-label">
            <span>Select size{system && ` (${system === 'EU' ? 'Euro' : 'US'} sizes)`}</span>
            {charts.length > 0 && <SizeChartButton charts={charts} productName={product.name} system={system || 'US'} />}
          </div>
          <div className={`sizes ${err ? 'shake' : ''}`}>
            {variants.map((v) => (
              <button key={v.id} className={`size ${size === v.size ? 'on' : ''}`} disabled={v.stock <= 0} aria-pressed={size === v.size} onClick={() => { setSize(v.size); setErr(false); }}>
                {v.size}
              </button>
            ))}
          </div>
          <p className="mt-2 min-h-[1.2em] text-xs leading-5" role="status">
            {err ? <span className="text-red-600">Please select a size</span> : (
              <>
                {footLengths(gender, size).length > 0
                  ? <span className="block text-[13px] text-brand/70"><FootLength gender={gender} size={size} /></span>
                  : <span className="text-brand/55">{system && charts.length > 0 ? `These are ${system === 'EU' ? 'Euro' : 'US'} sizes. Pick one to compare it.` : 'True to size: take your usual size.'}</span>}
                {stock > 0 && stock <= 3 && <span className="block font-medium text-orange-700">Only {stock} left</span>}
              </>
            )}
          </p>
        </div>
      ) : (
        <p className="text-xs leading-5 text-brand/55" role="status">
          {stock > 0 && stock <= 3 ? <span className="font-medium text-orange-700">Only {stock} left in stock</span> : stock > 0 ? 'In stock' : null}
        </p>
      )}

      <div className="cta">
        <button className="btn" onClick={submit} disabled={soldOut}>{soldOut ? 'Sold out' : 'Add to cart'}</button>
        <button className={`save ${saved ? 'on' : ''}`} onClick={toggleSaved} aria-pressed={saved} aria-label="Save to wishlist"><HeartIcon /></button>
      </div>

      <div className="mcta">
        <div className="min-w-0 flex-1">
          <p className="font-bold">{money(product.price, product.currency)}</p>
          <p className="text-[11px] text-brand/55">{hasSizes ? (size ? `Size ${sizeLabel(size)}` : 'Select a size') : (stock > 0 ? 'In stock' : 'Sold out')}</p>
        </div>
        <button className="btn !py-3" onClick={submit} disabled={soldOut}>{soldOut ? 'Sold out' : 'Add to cart'}</button>
      </div>
    </>
  );
}
