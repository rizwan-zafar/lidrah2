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

export async function generateMetadata(props) {
  const params = await props.params;
  const p = await prisma.product.findFirst({ where: availableProducts(await getCountry(), { slug: params.slug }) });
  return { title: p?.name || 'Product' };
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

  const [relatedRows, reviews] = await Promise.all([
    prisma.product.findMany({
      where: availableProducts(country, { gender: p.gender, name: { not: p.name } }),
      include: { category: true },
      orderBy: [{ isBestSeller: 'desc' }, { id: 'asc' }],
      take: 8,
    }),
    prisma.testimonial.findMany({ take: 3 }),
  ]);
  const related = relatedRows.map((r) => localize(r, country));
  const pics = imgs(p);
  const pct = discountPct(p);
  const gender = p.gender === 'UNISEX' ? 'Unisex' : p.gender[0] + p.gender.slice(1).toLowerCase();

  const details = [
    ['Overview', <p key="o" className="whitespace-pre-line">{p.description || 'No description yet.'}</p>, true],
    ['Materials & care', 'Wipe clean with a damp cloth and air-dry away from direct heat. Store in a cool, dry place.'],
    ['Delivery & returns', isHome(country)
      ? 'Free delivery across Pakistan in 2–5 working days, with cash on delivery. Easy exchange within 15 days.'
      : 'Free delivery, with payment before dispatch. Easy exchange within 15 days.'],
    ['Size & fit', <p key="s">Order your usual size. Between sizes? Go one up. <Link href="/pages/shoe-size-guide" className="text-brand-accent underline">See the size guide</Link>.</p>],
  ];

  return (
    <div className="wrap pdp pb-14">
      <nav className="crumb py-3">
        <Link href="/">Home</Link><span>/</span>
        {p.category && <><Link href={`/collections/${p.category.slug}`}>{p.category.name}</Link><span>/</span></>}
        <span>{p.name}</span>
      </nav>

      <div className="pdp-grid">
        <div className="gal">
          {pics.map((src, i) => <div key={src + i}><img src={src} alt={i ? '' : p.name} /></div>)}
        </div>

        <div className="buy pt-5 md:pt-0">
          {isHandmade(p) && <Link href={HANDMADE_LINK} className="badge-handmade static">✦ {HANDMADE_LABEL}</Link>}
          <p className="ptype">{gender}{p.category && ` · ${p.category.name}`}</p>
          <h1 className="mt-1 text-[40px] font-semibold leading-tight">{p.name}</h1>
          <p className="mt-1 text-xs text-brand/50">{p.sku}</p>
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

          <AddToCart key={p.id} product={{ id: p.id, slug: p.slug, name: p.name, price: p.price, currency: p.currency, color: p.color }} variants={p.variants} image={pics[0]} gender={p.gender} />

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

      {reviews.length > 0 && (
        <section className="pt-12">
          <p className="eyebrow">Loved by buyers</p>
          <h2 className="mt-1 text-[32px] font-semibold">What buyers say</h2>
          <span className="rule" />
          <div className="mt-5 grid gap-3 md:grid-cols-3">
            {reviews.map((r) => (
              <figure key={r.id} className="rounded-2xl bg-brand-soft p-5">
                <blockquote className="text-sm leading-6">“{r.quote}”</blockquote>
                <figcaption className="mt-3 text-xs font-semibold">{r.name}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section className="pt-12">
          <p className="eyebrow">Complete the line-up</p>
          <h2 className="mt-1 text-[32px] font-semibold">You may also like</h2>
          <span className="rule" />
          <div className="mt-5 flex gap-3 overflow-x-auto pb-3">
            {related.map((r) => (
              <Link key={r.id} href={`/products/${r.slug}`} className="zoom w-[47%] flex-none md:w-[23%]">
                <span className="relative block aspect-square overflow-hidden rounded-xl bg-brand-soft">
                  <img src={imgs(r)[0]} alt={r.name} className="h-full w-full object-cover" loading="lazy" />
                  {isHandmade(r) && <span className="badge-handmade">✦ {HANDMADE_LABEL}</span>}
                </span>
                <span className="mt-2 block text-[13px] font-semibold">{r.name}</span>
                <span className="block text-[13px]">{money(r.price, r.currency)}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
