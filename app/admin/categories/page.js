import { prisma } from '@/lib/prisma';
import { saveCategory, deleteCategory, saveCollection, deleteCollection } from '../actions';
import { MarketChecks } from '@/components/MarketFields';

export default async function AdminCategories(props) {
  const searchParams = await props.searchParams;
  const [cats, cols] = await Promise.all([
    prisma.category.findMany({ orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }], include: { _count: { select: { products: true } } } }),
    prisma.collection.findMany({ orderBy: { name: 'asc' }, include: { _count: { select: { products: true } } } }),
  ]);
  return (
    <div className="space-y-12">
      <div>
        <h1 className="text-3xl">Categories</h1>
        {searchParams?.error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{searchParams.error}</p>}
        <form action={saveCategory} className="mt-4 flex flex-wrap gap-2">
          <input required name="name" placeholder="New category name" className="input max-w-xs" />
          <input name="image" placeholder="Image URL (optional)" className="input max-w-xs" />
          <input name="sortOrder" type="number" placeholder="Order" className="input w-24" />
          <MarketChecks />
          <button className="btn">Add</button>
        </form>
        <table className="mt-6 w-full text-left text-sm">
          <tbody>
            {cats.map((c) => (
              <tr key={c.id} className="border-b">
                <td className="py-2">
                  <form key={`${c.name}-${c.inPakistan}-${c.isWorldwide}`} action={saveCategory} className="flex items-center gap-2">
                    <input type="hidden" name="id" value={c.id} />
                    <input name="name" defaultValue={c.name} className="input !w-32" />
                    <input name="image" defaultValue={c.image || ''} className="input !w-32" />
                    <input name="sortOrder" type="number" defaultValue={c.sortOrder} className="input !w-16" />
                    <MarketChecks row={c} />
                    <button className="btn-outline !px-4 !py-2">Save</button>
                  </form>
                </td>
                <td className="text-neutral-500">{c._count.products} products</td>
                <td><form action={deleteCategory}><input type="hidden" name="id" value={c.id} /><button className="text-red-600 underline">Delete</button></form></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div>
        <h2 className="text-3xl">Collections</h2>
        <form action={saveCollection} className="mt-4 flex flex-wrap gap-2">
          <input required name="name" placeholder="New collection name" className="input max-w-xs" />
          <input name="description" placeholder="Description" className="input max-w-sm" />
          <button className="btn">Add</button>
        </form>
        <table className="mt-6 w-full text-left text-sm">
          <tbody>
            {cols.map((c) => (
              <tr key={c.id} className="border-b">
                <td className="py-2">
                  <form action={saveCollection} className="flex gap-2">
                    <input type="hidden" name="id" value={c.id} />
                    <input name="name" defaultValue={c.name} className="input max-w-xs" />
                    <input name="description" defaultValue={c.description || ''} className="input max-w-sm" />
                    <button className="btn-outline !px-4 !py-2">Save</button>
                  </form>
                </td>
                <td className="text-neutral-500">{c._count.products} products</td>
                <td><form action={deleteCollection}><input type="hidden" name="id" value={c.id} /><button className="text-red-600 underline">Delete</button></form></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
