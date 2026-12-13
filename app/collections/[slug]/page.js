import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { prisma } from '@/lib/prisma';
import { withColours } from '@/lib/catalog';
import { getCountry, getHiddenCategories } from '@/lib/country';
import { availableProducts, isAllowed, localize } from '@/lib/availability';
import { GENDER_LABEL, buildFacets, filterProducts, priceUnit, sortOrder } from '@/lib/listing';
import { readParams } from '@/lib/filters';
import { HANDMADE_LABEL, HANDMADE_SLUG, HANDMADE_TEXT, handmadeWhere } from '@/lib/handmade';
import { discountPct } from '@/lib/utils';
import ProductCard from '@/components/ProductCard';
import CollectionToolbar from '@/components/CollectionToolbar';

const PER_PAGE = 24;
const GENDERS = { men: 'MEN', women: 'WOMEN', kids: 'KIDS' };
const GROUPS = {
  accessories: ['bags', 'wallets', 'belts', 'socks', 'shoe-care', 'insoles'],
  fragrances: ['perfumes', 'body-mists'],
};
const SPECIAL = {
  all: ['All products', {}],
  sale: ['Sale', {}], // reduced items are picked out below, using the visitor's own prices
  'new-arrivals': ['New Arrivals', { isNew: true }],
  'best-sellers': ['Best Sellers', { isBestSeller: true }],
};

export async function generateMetadata(props) {
  const params = await props.params;
  const name = params.slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  return {
    title: name,
    description: `Shop handmade ${name.toLowerCase()} at Lidrah. Free delivery on every order, with easy exchanges and worldwide shipping.`,
    alternates: { canonical: `/collections/${params.slug}` },
  };
}

async function resolve(slug, country) {
  // gathers hand made products from every category
  if (slug === HANDMADE_SLUG) return { title: HANDMADE_LABEL, description: HANDMADE_TEXT, where: handmadeWhere };
  if (SPECIAL[slug]) return { title: SPECIAL[slug][0], where: SPECIAL[slug][1] };
  const title = slug[0].toUpperCase() + slug.slice(1);
  if (GENDERS[slug]) return { title, where: { gender: { in: [GENDERS[slug], 'UNISEX'] } } };
  if (GROUPS[slug]) {
    const hidden = await getHiddenCategories(country);
    if (GROUPS[slug].every((s) => hidden.includes(s))) notFound();
    return { title, where: { category: { slug: { in: GROUPS[slug] } } } };
  }
  const [cat, col] = await Promise.all([
    prisma.category.findUnique({ where: { slug } }),
    prisma.collection.findUnique({ where: { slug } }),
  ]);
  if (cat) {
    if (!isAllowed(cat, country)) notFound();
    return { title: cat.name, where: { categoryId: cat.id } };
  }
  if (col) return { title: col.name, description: col.description, where: { collections: { some: { id: col.id } } } };
  notFound();
}

export default async function Collection(props) {
  const params = await props.params;
  const searchParams = await props.searchParams;
  const { slug } = params;
  const sp = readParams(searchParams);
  const country = await getCountry();
  const { title, description, where } = await resolve(slug, country);

  const base = (
    await prisma.product.findMany({
      where: availableProducts(country, where),
      include: { variants: true, category: true },
      orderBy: sortOrder(sp.sort, country),
    })
  ).map((p) => localize(p, country));

  const matched = filterProducts(base, sp, country).filter((p) => slug !== 'sale' || discountPct(p) > 0);

  const show = Math.max(PER_PAGE, parseInt(sp.show) || PER_PAGE);
  const products = await withColours(matched.slice(0, show), country);
  const facets = buildFacets(base);
  const genders = sp.gender ? sp.gender.split(',') : [];

  const more = new URLSearchParams(Object.entries({ ...sp, show: show + PER_PAGE }));
  const heading = genders.length === 1 && GENDER_LABEL[genders[0]] && !GENDERS[slug] ? `${GENDER_LABEL[genders[0]]}: ${title}` : title;

  return (
    <>
      <section className="dark-bg">
        <div className="wrap chero relative">
          <nav className="crumb"><Link href="/">Home</Link><span>/</span><span>{title}</span></nav>
          <p className="eyebrow mt-5 !text-brand-sand">Fresh this season</p>
          <h1>{heading}</h1>
          <span className="rule" />
          {description && <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-brand-sand">{description}</p>}
        </div>
      </section>

      <Suspense>
        <CollectionToolbar count={matched.length} facets={facets} priceUnit={priceUnit(country)} />
      </Suspense>

      <div className="wrap pb-14">
        {products.length === 0 ? (
          <div className="py-24 text-center">
            <h2 className="text-xl">No products found</h2>
            <p className="mt-2 text-sm text-brand/60">Try removing a filter.</p>
            <Link href={`/collections/${slug}`} className="btn mt-6">Clear filters</Link>
          </div>
        ) : (
          <div className="pgrid">{products.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        )}
        {matched.length > show && (
          <div className="mt-12 text-center">
            <Link href={`/collections/${slug}?${more}`} scroll={false} className="btn-outline">Load more</Link>
            <p className="mt-3 text-xs text-brand/55">({matched.length - show} left)</p>
          </div>
        )}
      </div>
    </>
  );
}
