import { prisma } from '@/lib/prisma';
import { saveStore, deleteStore } from '../actions';

function Form({ s }) {
  return (
    <form action={saveStore} className="grid gap-3 border p-4 sm:grid-cols-2">
      {s && <input type="hidden" name="id" value={s.id} />}
      <input required name="name" placeholder="Store name" defaultValue={s?.name} className="input" />
      <input required name="city" placeholder="City" defaultValue={s?.city} className="input" />
      <input required name="address" placeholder="Address" defaultValue={s?.address} className="input" />
      <input name="phone" placeholder="Phone" defaultValue={s?.phone || ''} className="input" />
      <input name="hours" placeholder="Opening hours" defaultValue={s?.hours || ''} className="input sm:col-span-2" />
      <button className="btn sm:col-span-2">{s ? 'Save store' : 'Add store'}</button>
    </form>
  );
}

export default async function AdminStores() {
  const stores = await prisma.store.findMany({ orderBy: { city: 'asc' } });
  return (
    <div className="space-y-6">
      <h1 className="text-3xl">Stores</h1>
      <Form />
      {stores.map((s) => (
        <div key={s.id}>
          <Form s={s} />
          <form action={deleteStore} className="mt-1"><input type="hidden" name="id" value={s.id} /><button className="text-sm text-red-600 underline">Delete this store</button></form>
        </div>
      ))}
    </div>
  );
}
