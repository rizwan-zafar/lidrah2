import { prisma } from '@/lib/prisma';
import { saveStore, deleteStore } from '../actions';
import AdminFilters from '@/components/AdminFilters';
import { matches, readParams } from '@/lib/filters';
import Pagination from '@/components/Pagination';
import { pageOf } from '@/lib/pagination';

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

export default async function AdminStores(props) {
  const sp = readParams(await props.searchParams);
  const all = await prisma.store.findMany({ orderBy: { city: 'asc' } });
  const stores = all.filter((x) => matches(sp.q, x.name, x.city, x.address, x.phone) && (!sp.city || x.city === sp.city));
  const list = pageOf(stores, sp.page, 10);
  return (
    <div className="space-y-6">
      <h1 className="text-3xl">Stores</h1>
      <Form />
      <div className="border-t pt-2">
        <AdminFilters
          action="/admin/stores"
          values={sp}
          search={{ name: 'q', placeholder: 'Search name, address or phone' }}
          selects={[{ name: 'city', label: 'All cities', options: [...new Set(all.map((x) => x.city))].map((c) => [c, c]) }]}
        />
      </div>
      {!stores.length && <p className="text-center text-sm text-neutral-500">No stores match.</p>}
      {list.rows.map((s) => (
        <div key={s.id}>
          <Form s={s} />
          <form action={deleteStore} className="mt-1"><input type="hidden" name="id" value={s.id} /><button className="text-sm text-red-600 underline">Delete this store</button></form>
        </div>
      ))}
      <Pagination info={list} path="/admin/stores" params={sp} />
    </div>
  );
}
