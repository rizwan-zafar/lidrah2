'use client';
import { useRouter } from 'next/navigation';

export default function CitySelect({ cities, value }) {
  const router = useRouter();
  return (
    <select className="input mt-4" aria-label="City" value={value} onChange={(e) => router.push(`/stores?city=${encodeURIComponent(e.target.value)}`)}>
      {cities.map((c) => <option key={c}>{c}</option>)}
    </select>
  );
}
