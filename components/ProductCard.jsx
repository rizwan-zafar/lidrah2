import Link from 'next/link';
import { money, imgs, discountPct } from '@/lib/utils';
import { HANDMADE_LABEL, isHandmade } from '@/lib/handmade';

export default function ProductCard({ p }) {
  const pct = discountPct(p);
  const soldOut = p.variants?.length > 0 && p.variants.every((v) => v.stock <= 0);
  const href = `/products/${p.slug}`;
  return (
    <article className="pcard">
      <Link href={href} className="pcard-media">
        <img src={imgs(p)[0]} alt={p.name} loading="lazy" />
        {imgs(p)[1] && <img src={imgs(p)[1]} alt="" loading="lazy" className="alt" />}
        {soldOut ? <span className="badge badge-soft">Sold out</span>
          : pct > 0 ? <span className="badge">-{pct}%</span>
          : p.isNew && <span className="badge badge-soft">New</span>}
        {isHandmade(p) && <span className="badge-handmade">✦ {HANDMADE_LABEL}</span>}
      </Link>
      <div className="pt-3">
        {p.category && <p className="ptype">{p.category.name}</p>}
        <h3><Link href={href} className="hover:text-brand-accent">{p.name}</Link></h3>
        <p className="price">
          <span className={pct ? 'sale' : ''}>{money(p.price, p.currency)}</span>
          {pct > 0 && <s>{money(p.comparePrice, p.currency)}</s>}
        </p>
        {p.colours?.length > 1 && (
          <div className="swatches">
            {p.colours.map((c) => (
              <Link key={c.id} href={`/products/${c.slug}`} className={c.id === p.id ? 'on' : ''} title={c.color || ''}>
                <img src={imgs(c)[0]} alt={c.color || p.name} loading="lazy" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
