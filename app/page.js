import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import HeroSlider from '@/components/HeroSlider';
import QuickAdd from '@/components/QuickAdd';
import HandmadeSection from '@/components/HandmadeSection';
import { HANDMADE_SLUG } from '@/lib/handmade';
import { withColours } from '@/lib/catalog';
import { CashIcon, TruckIcon, SwapIcon, ShieldIcon } from '@/components/Icons';
import { money, imgs } from '@/lib/utils';
import { getCountry, getHiddenCategories, filterByLink } from '@/lib/country';
import { availableProducts, categoryWhere, isHome, localize } from '@/lib/availability';

const marquee = (home) => ['Free delivery on all orders', home ? 'Cash on delivery' : 'Secure payment', '15-day easy exchange'];

// artwork shown on banners that have no photo of their own
const HERO_ART = ['/art/formal-brown-c.svg', '/art/sneaker-tan-c.svg'];

const payBenefit = (home) => (home ? [CashIcon, 'Cash on delivery', 'Pay when your parcel arrives.'] : [CashIcon, 'Secure payment', 'Your payment details stay protected.']);
const BENEFITS = [
  [TruckIcon, 'Free delivery', 'On every order, with no minimum.'],
  [SwapIcon, '15-day easy exchange', 'Wrong size? We will swap it.'],
  [ShieldIcon, 'Quality promise', 'Carefully finished materials in every pair.'],
];

function Head({ eyebrow, title, lead }) {
  return (
    <div className="center">
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="h2 mt-2">{title}</h2>
      {lead && <p className="mt-3 text-[15px] text-brand/60">{lead}</p>}
      <span className="rule" />
    </div>
  );
}

export default async function Home() {
  const country = await getCountry();
  const hidden = await getHiddenCategories(country);
  const [allBanners, categories, xceed, best, testimonials, storeCount, styleCount] = await Promise.all([
    prisma.banner.findMany({ where: { isActive: true, position: 'home-hero' }, orderBy: { sortOrder: 'asc' } }),
    prisma.category.findMany({ where: { slug: { in: ['sneakers', 'casual', 'formal'] }, ...categoryWhere(country) }, orderBy: { sortOrder: 'asc' } }),
    prisma.collection.findUnique({ where: { slug: 'xceed' } }),
    prisma.product.findMany({ where: availableProducts(country, { isBestSeller: true }), include: { variants: { orderBy: { id: 'asc' } }, category: true }, take: 4, orderBy: { id: 'asc' } }),
    prisma.testimonial.findMany({ take: 4 }),
    prisma.store.count(),
    prisma.product.count({ where: availableProducts(country) }),
  ]);
  const banners = await filterByLink(allBanners, country);
  const handmade = await prisma.category.findFirst({ where: { slug: HANDMADE_SLUG, ...categoryWhere(country) } });
  const handmadeRows = handmade
    ? await prisma.product.findMany({ where: availableProducts(country, { categoryId: handmade.id }), include: { variants: true, category: true }, orderBy: { id: 'desc' }, take: 4 })
    : [];
  const handmadeProducts = await withColours(handmadeRows.map((p) => localize(p, country)), country);
  const showSliders = !hidden.includes('sliders');
  const tiles = xceed ? [...categories, xceed] : categories;

  return (
    <>
      <div className="marquee">
        <div className="marquee-track">
          {[0, 1].map((g) => (
            <div key={g} className="marquee-group" aria-hidden={g === 1}>
              {[...marquee(isHome(country)), ...marquee(isHome(country))].map((t, i) => <span key={i} className="contents">{t}<i>●</i></span>)}
            </div>
          ))}
        </div>
      </div>

      <HeroSlider slides={banners.map((b, i) => ({ ...b, art: HERO_ART[i % HERO_ART.length] }))} />

      {handmade && <HandmadeSection category={handmade} products={handmadeProducts} />}

      <section className="sec">
        <div className="wrap">
          <div className="sec-head">
            <div><h2 className="h2">Shop by category</h2><span className="rule" /></div>
            <Link href="/collections/all" className="sec-link">View all styles →</Link>
          </div>
          <div className="cats">
            {tiles.map((t) => (
              <Link key={t.slug} href={`/collections/${t.slug}`} className="cat lift zoom">
                <img src={t.image || '/placeholder.svg'} alt={t.name} />
                <span>{t.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {best.length > 0 && (
        <section className="sec">
          <div className="wrap">
            <Head eyebrow="Best sellers" title="What everyone is wearing" />
            <div className="scroller">
              {best.map((row) => {
                const p = localize(row, country);
                const image = imgs(p)[0];
                return (
                  <div key={p.id} className="hcard lift">
                    <Link href={`/products/${p.slug}`} className="hcard-media zoom">
                      <img src={image} alt={p.name} />
                      <span className="badge">BEST SELLER</span>
                    </Link>
                    <div className="hcard-body">
                      <p className="ptype">{p.category?.name}</p>
                      <h3 className="hcard-title"><Link href={`/products/${p.slug}`}>{p.name}</Link></h3>
                      <p className="price">{money(p.price, p.currency)}{p.comparePrice > p.price && <s>{money(p.comparePrice, p.currency)}</s>}</p>
                      <QuickAdd product={{ productId: p.id, slug: p.slug, name: p.name, color: p.color, price: p.price, currency: p.currency, image }} variants={p.variants} gender={p.gender} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {showSliders && (
      <section className="sec">
        <div className="wrap">
          <Head eyebrow="Comfort range" title="Shop premium sliders" lead="Cushioned underfoot, feather-light on and built for the heat." />
          <div className="feature zoom">
            <img src="/photos/sliders-feature.jpg" alt="Sliders" />
            <Link href="/collections/sliders" className="pill pill-blue">Shop sliders →</Link>
          </div>
        </div>
      </section>
      )}

      <section className="dark-bg sec">
        <div className="wrap legacy relative">
          <div className="legacy-media zoom"><img src="/photos/story.jpg" alt="Leather shoes up close" /></div>
          <div>
            <p className="eyebrow !text-brand-sand">Our story</p>
            <h2 className="h2 mt-3">Made for every step, stitched to last.</h2>
            <span className="rule" />
            <p className="mt-5 max-w-md text-base font-light leading-7 text-white/75">Lidrah brings together casual, formal and sport styles with one goal: comfortable shoes that hold up to daily life.</p>
            <div className="stats">
              {[[styleCount, 'styles online'], [storeCount, 'retail stores'], [15, 'day exchange']].map(([n, l]) => (
                <div key={l}><b>{n}</b><span>{l}</span></div>
              ))}
            </div>
            <Link href="/collections/all" className="pill pill-white mt-7">Shop the collection →</Link>
          </div>
        </div>
      </section>

      <section className="sec bg-brand-soft">
        <div className="wrap benefits">
          {[payBenefit(isHome(country)), ...BENEFITS].map(([Icon, title, text]) => (
            <div key={title} className="benefit">
              <i><Icon size={17} /></i>
              <div><h3>{title}</h3><p>{text}</p></div>
            </div>
          ))}
        </div>
      </section>

      {testimonials.length > 0 && (
        <section className="sec">
          <div className="wrap">
            <Head eyebrow="Happy customers" title="Loved by our buyers" />
            <div className="scroller narrow">
              {testimonials.map((t) => (
                <figure key={t.id} className="story lift">
                  {t.image && t.image !== '/placeholder.svg' && <img src={t.image} alt="" />}
                  <blockquote>“{t.quote}”</blockquote>
                  <figcaption>{t.name}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
