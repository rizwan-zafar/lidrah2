import { prisma } from '@/lib/prisma';
import { readMenu } from '@/lib/menu-store';
import { readParams } from '@/lib/filters';
import ConfirmButton from '@/components/ConfirmButton';
import MenuEditor from './MenuEditor';
import { resetMenu } from './actions';

export default async function AdminMenu(props) {
  const sp = readParams(await props.searchParams);
  const [{ ready, custom, menu }, categories, collections] = await Promise.all([
    readMenu(),
    prisma.category.findMany({ orderBy: { name: 'asc' } }),
    prisma.collection.findMany({ orderBy: { name: 'asc' } }),
  ]);
  // suggestions offered in the link boxes
  const pages = [
    ['/collections/all', 'All products'], ['/collections/sale', 'Sale'], ['/collections/new-arrivals', 'New arrivals'], ['/collections/best-sellers', 'Best sellers'],
    ['/collections/men', 'Men'], ['/collections/women', 'Women'], ['/collections/kids', 'Kids'], ['/collections/accessories', 'All accessories'], ['/collections/fragrances', 'All fragrances'],
    ...categories.map((c) => [`/collections/${c.slug}`, `Category: ${c.name}`]),
    ...collections.map((c) => [`/collections/${c.slug}`, `Collection: ${c.name}`]),
  ];

  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl">Menu</h1>
      <p className="mt-2 text-sm leading-6 text-neutral-500">
        The menu at the top of the website. Untick <b>Show</b> to hide an item such as Fragrances, use the arrows to change the order, or press <b>Edit</b> to change its name, columns and links.
        The gold <b>Hand Made</b> button is separate and stays first. Hiding a menu item does not hide its products from search.
      </p>
      {!ready && (
        <p role="alert" className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm">
          <b>One database step is missing.</b> Run <code>prisma/migrations/7_site_settings/migration.sql</code> on this database, then reload this page.
        </p>
      )}
      {sp.saved && <p role="status" className="mt-4 rounded-xl bg-green-50 p-3 text-sm text-green-800">{sp.saved === 'reset' ? 'The original menu is back.' : 'Saved. The website menu is updated.'}</p>}

      {/* the key starts the editor again after a save or reset */}
      <MenuEditor key={JSON.stringify(menu)} start={menu} pages={pages} ready={ready} />

      {custom && (
        <form action={resetMenu} className="mt-8 border-t pt-4">
          <ConfirmButton message="Replace your menu with the original one? Your changes will be lost.">Restore the original menu</ConfirmButton>
        </form>
      )}
    </div>
  );
}
