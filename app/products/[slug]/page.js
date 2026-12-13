import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { withColours } from '@/lib/catalog';
import { getCountry } from '@/lib/country';
import { availableProducts, isHome, localize } from '@/lib/availability';
import { money, imgs, discountPct } from '@/lib/utils';
import { TruckIcon, SwapIcon, CashIcon, ChevronIcon } from '@/components/Icons';
import { HANDMADE_LABEL, HANDMADE_LINK, isHandmade } from '@/lib/handmade';
import AddToCart from './AddToCart';
import Reviews from './Reviews';
import Slider from '@/components/Slider';
import Stars from '@/components/Stars';
import { productReviews } from '@/lib/reviews';

export async function generateMetadata(props) {
  const params = await props.params;
  const p = await prisma.product.findFirst({ where: availableProducts(await getCountry(), { slug: params.slug }) });
  if (!p) return { title: 'Product' };
  const plain = (p.description || '').replace(/\s+/g, ' ').trim();
  const description = plain ? plain.slice(0, 155) : `${p.name} — handmade by Lidrah. Free delivery on every order, with easy exchanges.`;
  const image = String(p.images || '').split('\n').map((s) => s.trim()).filter(Boolean)[0];
  return {
    title: p.name,
    description,
    alternates: { canonical: `/products/${p.slug}` },
    openGraph: { type: 'website', title: p.name, description, ...(image && { images: [image] }) },
  };
}

const payTrust = (home) => (home ? [CashIcon, 'Cash on delivery', 'Pay at your door'] : [CashIcon, 'Secure payment', 'Protected checkout']);
const TRUST = [
  [TruckIcon, 'Free delivery', 'On every order'],
  [SwapIcon, '15-day exchange', 'Fast & easy'],
];

export default async function ProductPage(props) {
  const params = await props.params;
  const country = await getCountry();
  const found = await prisma.product.findFirst({
    where: availableProducts(country, { slug: params.slug }),
    include: { variants: { orderBy: { id: 'asc' } }, category: true },
  });
  if (!found) notFound();
  const [p] = await withColours([localize(found, country)], country);

  const relatedRows = await prisma.product.findMany({
    where: availableProducts(country, { gender: p.gender, name: { not: p.name } }),
    include: { category: true },
    orderBy: [{ isBestSeller: 'desc' }, { id: 'asc' }],
    take: 8,
  });
  const feedback = await productReviews(p);
  const related = relatedRows.map((r) => localize(r, country));
  const pics = imgs(p);
  const pct = discountPct(p);
  const gender = p.gender === 'UNISEX' ? 'Unisex' : p.gender[0] + p.gender.slice(1).toLowerCase();

  // Structured data for Google (Product + breadcrumb). Prices follow the visitor's currency.
  const base = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, '');
  const abs = (u) => (u && /^https?:\/\//.test(u) ? u : `${base}${u || ''}`);
  const priceValue = p.currency === 'USD' ? (p.price / 100).toFixed(2) : String(p.price);
  const productLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    image: pics.map(abs),
    ...(p.description && { description: p.description }),
    sku: p.sku,
    brand: { '@type': 'Brand', name: 'Lidrah' },
    offers: {
      '@type': 'Offer',
      price: priceValue,
      priceCurrency: p.currency,
      availability: 'https://schema.org/InStock',
      url: `${base}/products/${p.slug}`,
    },
    ...(feedback.count > 0 && { aggregateRating: { '@type': 'AggregateRating', ratingValue: String(feedback.average), reviewCount: feedback.count } }),
  };
  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${base}/` },
      ...(p.category ? [{ '@type': 'ListItem', position: 2, name: p.category.name, item: `${base}/collections/${p.category.slug}` }] : []),
      { '@type': 'ListItem', position: p.category ? 3 : 2, name: p.name, item: `${base}/products/${p.slug}` },
    ],
  };
  const jsonLd = JSON.stringify([productLd, breadcrumbLd]).replace(/</g, '\\u003c');

  const details = [
    ['Overview', <p key="o" className="whitespace-pre-line">{p.description || 'No description yet.'}</p>, true],
    ['Materials & care', 'Wipe clean with a damp cloth and air-dry away from direct heat. Store in a cool, dry place.'],
    ['Delivery & returns', isHome(country)
      ? 'Free delivery across Pakistan in 2–5 working days, with cash on delivery. Easy exchange within 15 days.'
      : 'Free delivery, with payment before dispatch. Easy exchange within 15 days.'],
    ...(p.hasSizes !== false
      ? [['Size & fit', <p key="s">Order your usual size. Between sizes? Go one up. <Link href="/pages/shoe-size-guide" className="text-brand-accent underline">See the size guide</Link>.</p>]]
      : []),
  ];

  return (
    <div className="wrap pdp pb-14">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <nav className="crumb py-3">
        <Link href="/">Home</Link><span>/</span>
        {p.category && <><Link href={`/collections/${p.category.slug}`}>{p.category.name}</Link><span>/</span></>}
        <span>{p.name}</span>
      </nav>

      <div className="pdp-grid">
        <div className="gal">
          {pics.map((src, i) => <div key={src + i}><img src={src} alt={i ? `${p.name} – view ${i + 1}` : p.name} /></div>)}
        </div>

        <div className="buy pt-5 md:pt-0">
          {isHandmade(p) && <Link href={HANDMADE_LINK} className="badge-handmade static">✦ {HANDMADE_LABEL}</Link>}
          <p className="ptype">{gender}{p.category && ` · ${p.category.name}`}</p>
          <h1 className="mt-1 text-[40px] font-semibold leading-tight">{p.name}</h1>
          <p className="mt-1 text-xs text-brand/50">{p.sku}</p>
          {feedback.count > 0 && (
            <a href="#reviews" className="mt-2 inline-flex items-center gap-2 text-sm">
              <Stars value={feedback.average} /> <b>{feedback.average}</b> <span className="text-brand/60 underline">{feedback.count} review{feedback.count > 1 ? 's' : ''}</span>
            </a>
          )}
          <p className="mt-3 flex flex-wrap items-center gap-3">
            <b className="text-2xl">{money(p.price, p.currency)}</b>
            {pct > 0 && <><s className="text-base text-brand/50">{money(p.comparePrice, p.currency)}</s><span className="rounded-full bg-brand-accent px-3 py-1 text-[11px] font-semibold text-white">Save {pct}%</span></>}
          </p>

          {p.color && (
            <div className="opt">
              <div className="opt-label"><span>Colour — {p.color}</span></div>
              <div className="flex flex-wrap gap-3">
                {p.colours.map((c) => (
                  <Link key={c.id} href={`/products/${c.slug}`} className={`sw ${c.id === p.id ? 'on' : ''}`}>
                    <i><img src={imgs(c)[0]} alt="" /></i>{c.color}
                  </Link>
                ))}
              </div>
            </div>
          )}

          <AddToCart key={p.id} product={{ id: p.id, slug: p.slug, name: p.name, price: p.price, currency: p.currency, color: p.color }} variants={p.variants} image={pics[0]} gender={p.gender} hasSizes={p.hasSizes !== false} />

          <div className="trust">
            {[payTrust(isHome(country)), ...TRUST].map(([Icon, title, sub]) => <div key={title}><Icon size={20} /><b>{title}</b>{sub}</div>)}
          </div>

          {details.map(([title, body, open]) => (
            <details key={`${p.id}-${title}`} className="acc" open={open}>
              <summary>{title}<ChevronIcon size={16} /></summary>
              <div>{body}</div>
            </details>
          ))}
        </div>
      </div>

      <Reviews data={feedback} />

      {related.length > 0 && (
        <section className="pt-12">
          <p className="eyebrow">Complete the line-up</p>
          <h2 className="mt-1 text-[32px] font-semibold">You may also like</h2>
          <span className="rule" />
          <Slider label="You may also like">
            {related.map((r) => (
              <Link key={r.id} href={`/products/${r.slug}`} className="slider-card">
                <span className="slider-media">
                  <img src={imgs(r)[0]} alt={r.name} loading="lazy" />
                  {isHandmade(r) && <span className="badge-handmade">✦ {HANDMADE_LABEL}</span>}
                  {discountPct(r) > 0 && <span className="badge">-{discountPct(r)}%</span>}
                </span>
                <span className="mt-3 block text-sm font-semibold">{r.name}</span>
                <span className="block text-sm">
                  {money(r.price, r.currency)}
                  {discountPct(r) > 0 && <s className="ml-2 text-brand/45">{money(r.comparePrice, r.currency)}</s>}
                </span>
              </Link>
            ))}
          </Slider>
        </section>
      )}
    </div>
  );
}
