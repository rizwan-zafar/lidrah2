import { prisma } from '@/lib/prisma';
import ProductCard from '@/components/ProductCard';
import { withColours } from '@/lib/catalog';
import { getCountry } from '@/lib/country';
import { availableProducts, localize } from '@/lib/availability';

export const metadata = { title: 'Search' };

export default async function Search(props) {
  const searchParams = await props.searchParams;
  const q = (searchParams?.q || '').trim();
  const country = await getCountry();
  const found = q
    ? await prisma.product.findMany({
        where: availableProducts(country, {
          OR: [
            { name: { contains: q } },
            { sku: { contains: q } },
            { category: { name: { contains: q } } },
          ],
        }),
        include: { variants: true, category: true },
        take: 60,
      })
    : [];
  const products = await withColours(found.map((p) => localize(p, country)), country);
  return (
    <div className="container-x py-10">
      <h1 className="text-4xl">Search</h1>
      <form className="mt-4 flex max-w-xl gap-2">
        <input name="q" defaultValue={q} placeholder="Search products…" className="input" />
        <button className="btn">Search</button>
      </form>
      {q && <p className="mt-6 text-sm text-neutral-500">{products.length} results for “{q}”</p>}
      <div className="pgrid">{products.map((p) => <ProductCard key={p.id} p={p} />)}</div>
    </div>
  );
}
