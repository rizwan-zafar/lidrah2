import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import LogoutButton from '@/components/LogoutButton';

export const metadata = { title: 'Admin' };

const LINKS = [
  ['Dashboard', '/admin'], ['Products', '/admin/products'], ['Categories & Collections', '/admin/categories'],
  ['Orders', '/admin/orders'], ['Customers', '/admin/customers'], ['Banners', '/admin/banners'],
  ['Blog', '/admin/blog'], ['Pages', '/admin/pages'], ['Stores', '/admin/stores'], ['Subscribers', '/admin/subscribers'],
];

export default async function AdminLayout({ children }) {
  const user = await requireAdmin();
  return (
    <div className="container-x grid gap-8 py-8 lg:grid-cols-[220px_1fr]">
      <aside>
        <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-neutral-500">Admin</p>
        <Link href="/" className="mb-3 block px-3 text-sm text-brand-accent">← View store</Link>
        <ul className="space-y-1 text-sm">
          {LINKS.map(([l, h]) => (
            <li key={h}><Link href={h} className="block px-3 py-2 hover:bg-brand-soft">{l}</Link></li>
          ))}
        </ul>
        <div className="mt-4 border-t px-3 pt-4">
          <p className="mb-2 truncate text-xs text-neutral-500">Signed in as {user.name}</p>
          <LogoutButton className="btn-outline w-full !px-4 !py-2" />
        </div>
      </aside>
      <section className="min-w-0">{children}</section>
    </div>
  );
}
