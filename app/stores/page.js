import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import CitySelect from './CitySelect';

export const metadata = { title: 'Store Locator' };

export default async function Stores(props) {
  const searchParams = await props.searchParams;
  const all = await prisma.store.findMany({ orderBy: [{ city: 'asc' }, { name: 'asc' }] });
  const cities = [...new Set(all.map((s) => s.city))];
  const city = cities.includes(searchParams?.city) ? searchParams.city : cities.includes('Lahore') ? 'Lahore' : cities[0];
  const stores = all.filter((s) => s.city === city);
  const current = stores.find((s) => String(s.id) === searchParams?.store) || stores[0];
  const query = current ? encodeURIComponent(`${current.address}, ${current.city}, Pakistan`) : 'Pakistan';

  return (
    <div className="locator">
      <aside className="border-r p-5">
        <h1 className="text-2xl font-bold">Find our stores</h1>
        {cities.length > 0 && <CitySelect cities={cities} value={city} />}
        <div className="mt-4 space-y-3">
          {stores.map((s) => (
            <Link key={s.id} href={`/stores?city=${encodeURIComponent(s.city)}&store=${s.id}`} scroll={false} className={`block rounded-xl border p-4 text-xs leading-6 ${s.id === current.id ? 'border-brand-accent bg-brand-soft' : ''}`}>
              <h2 className="text-sm">{s.name}</h2>
              <p className="mt-1">{s.address}</p>
              {s.phone && <p>{s.phone}</p>}
              {s.hours && <p className="text-brand/55">{s.hours}</p>}
            </Link>
          ))}
          {!stores.length && <p className="text-sm text-brand/60">No stores yet.</p>}
        </div>
      </aside>
      <iframe title="Store map" loading="lazy" src={`https://maps.google.com/maps?q=${query}&z=14&output=embed`} />
    </div>
  );
}
