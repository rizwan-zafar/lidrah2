import { prisma } from '@/lib/prisma';
import { saveBanner, deleteBanner } from '../actions';

function Form({ b }) {
  return (
    <form action={saveBanner} encType="multipart/form-data" className="grid gap-3 border p-4 sm:grid-cols-2">
      {b && <input type="hidden" name="id" value={b.id} />}
      <input required name="title" placeholder="Title" defaultValue={b?.title} className="input" />
      <input name="subtitle" placeholder="Subtitle" defaultValue={b?.subtitle || ''} className="input" />
      <input name="image" placeholder="Image URL" defaultValue={b?.image || ''} className="input" />
      <input name="link" placeholder="Link (e.g. /collections/sale)" defaultValue={b?.link || ''} className="input" />
      <input name="position" placeholder="Position" defaultValue={b?.position || 'home-hero'} className="input" />
      <input name="sortOrder" type="number" placeholder="Order" defaultValue={b?.sortOrder ?? 0} className="input" />
      <input type="file" name="files" accept="image/*" className="text-sm" />
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="isActive" defaultChecked={b ? b.isActive : true} /> Active</label>
      <button className="btn sm:col-span-2">{b ? 'Save banner' : 'Add banner'}</button>
    </form>
  );
}

export default async function AdminBanners() {
  const banners = await prisma.banner.findMany({ orderBy: [{ position: 'asc' }, { sortOrder: 'asc' }] });
  return (
    <div className="space-y-6">
      <h1 className="text-3xl">Banners</h1>
      <Form />
      {banners.map((b) => (
        <div key={b.id}>
          <Form b={b} />
          <form action={deleteBanner} className="mt-1"><input type="hidden" name="id" value={b.id} /><button className="text-sm text-red-600 underline">Delete this banner</button></form>
        </div>
      ))}
    </div>
  );
}
