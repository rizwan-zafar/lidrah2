// The home page spotlight for the Hand Made category, with its newest pieces.
import Link from 'next/link';
import ProductCard from './ProductCard';
import { HANDMADE_LABEL, HANDMADE_LINK, HANDMADE_TEXT } from '@/lib/handmade';

export default function HandmadeSection({ category, products }) {
  return (
    <section className="hm dark-bg" aria-labelledby="hand-made-title">
      <div className="wrap relative">
        <div className={`hm-intro ${category.image ? 'with-photo' : ''}`}>
          {category.image && <div className="hm-photo zoom"><img src={category.image} alt={HANDMADE_LABEL} /></div>}
          <div>
            <p className="hm-seal">Our signature</p>
            <h2 id="hand-made-title" className="hm-title">{HANDMADE_LABEL}</h2>
            <span className="hm-thread" aria-hidden="true" />
            <p className="hm-text">{HANDMADE_TEXT}</p>
            <Link href={HANDMADE_LINK} className="pill pill-white mt-7">Shop {HANDMADE_LABEL.toLowerCase()} →</Link>
          </div>
        </div>
        {products.length > 0 && (
          <div className="hm-products">
            <div className="pgrid">{products.map((p) => <ProductCard key={p.id} p={p} />)}</div>
          </div>
        )}
      </div>
    </section>
  );
}
