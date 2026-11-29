import Link from 'next/link';
import { Suspense } from 'react';
import { prisma } from '@/lib/prisma';
import ProductCard from '@/components/ProductCard';
import CollectionToolbar from '@/components/CollectionToolbar';
import { withColours } from '@/lib/catalog';
import { getCountry } from '@/lib/country';
import { availableProducts, localize } from '@/lib/availability';
import { buildFacets, filterProducts, priceUnit, sortOrder } from '@/lib/listing';
import { readParams, words } from '@/lib/filters';

export const metadata = { title: 'Search' };

const PER_PAGE = 24;

export default async function Search(props) {
  const sp = readParams(await props.searchParams);
  const q = sp.q || '';
  const country = await getCountry();
  // every word has to match the name, SKU, colour or category
  const terms = words(q).map((w) => ({
    OR: [
      { name: { contains: w } },
      { sku: { contains: w } },
      { color: { contains: w } },
      { category: { name: { contains: w } } },
    ],
  }));
  const base = terms.length
    ? (
        await prisma.product.findMany({
          where: availableProducts(country, ...terms),
          include: { variants: true, category: true },
          orderBy: sortOrder(sp.sort, country),
        })
      ).map((p) => localize(p, country))
    : [];
  const matched = filterProducts(base, sp, country);
  const show = Math.max(PER_PAGE, parseInt(sp.show) || PER_PAGE);
  const products = await withColours(matched.slice(0, show), country);
  const more = new URLSearchParams({ ...sp, show: show + PER_PAGE });

  return (
    <>
      <div className="wrap pb-6 pt-10">
        <h1 className="text-4xl">Search</h1>
        <form key={q} className="mt-4 flex max-w-xl gap-2" role="search">
          <input type="search" name="q" defaultValue={q} placeholder="Search products…" aria-label="Search products" className="input" />
          <button className="btn">Search</button>
        </form>
        {q && <p className="mt-6 text-sm text-neutral-500">{matched.length} results for “{q}”</p>}
      </div>

      {base.length > 0 && (
        <Suspense>
          <CollectionToolbar count={matched.length} facets={buildFacets(base)} priceUnit={priceUnit(country)} />
        </Suspense>
      )}

      <div className="wrap pb-14">
        {products.length > 0 && <div className="pgrid">{products.map((p) => <ProductCard key={p.id} p={p} />)}</div>}
        {base.length > 0 && matched.length === 0 && (
          <div className="py-24 text-center">
            <h2 className="text-xl">No products match these filters</h2>
            <Link href={`/search?${new URLSearchParams({ q })}`} className="btn mt-6">Clear filters</Link>
          </div>
        )}
        {q && base.length === 0 && (
          <div className="py-24 text-center">
            <h2 className="text-xl">No products found</h2>
            <p className="mt-2 text-sm text-brand/60">Try another word, or browse everything.</p>
            <Link href="/collections/all" className="btn mt-6">All products</Link>
          </div>
        )}
        {matched.length > show && (
          <div className="mt-12 text-center">
            <Link href={`/search?${more}`} scroll={false} className="btn-outline">Load more</Link>
            <p className="mt-3 text-xs text-brand/55">({matched.length - show} left)</p>
          </div>
        )}
      </div>
    </>
  );
}
