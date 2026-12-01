import Link from 'next/link';
import AdminNav from './AdminNav';
import { requireAdmin } from '@/lib/auth';
import LogoutButton from '@/components/LogoutButton';

export const metadata = { title: 'Admin' };

const LINKS = [
  ['Dashboard', '/admin'], ['Products', '/admin/products'], ['Categories & Collections', '/admin/categories'],
  ['Orders', '/admin/orders'], ['Customers', '/admin/customers'], ['Menu', '/admin/menu'], ['Banners', '/admin/banners'],
  ['Blog', '/admin/blog'], ['Pages', '/admin/pages'], ['Stores', '/admin/stores'], ['Subscribers', '/admin/subscribers'],
  ['Social media', '/admin/social'],
];

export default async function AdminLayout({ children }) {
  const user = await requireAdmin();
  return (
    <div className="admin container-x grid grid-cols-1 gap-5 py-4 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-8 lg:py-8">
      <aside className="min-w-0">
        {/* phones: title, store link and logout share one line, with the menu underneath */}
        <div className="flex flex-wrap items-center gap-x-4 lg:block">
          <p className="text-xs font-semibold uppercase tracking-widest text-neutral-500 lg:mb-3">Admin</p>
          <Link href="/" className="text-sm text-brand-accent lg:mb-3 lg:block lg:px-3">← View store</Link>
          <div className="ml-auto lg:hidden"><LogoutButton className="btn-outline !px-4 !py-1.5" /></div>
        </div>
        <AdminNav links={LINKS} />
        <div className="mt-4 hidden border-t px-3 pt-4 lg:block">
          <p className="mb-2 truncate text-xs text-neutral-500">Signed in as {user.name}</p>
          <LogoutButton className="btn-outline w-full !px-4 !py-2" />
        </div>
      </aside>
      <section className="min-w-0">{children}</section>
    </div>
  );
}
