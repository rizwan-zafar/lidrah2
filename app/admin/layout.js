import AdminNav from './AdminNav';
import { requireAdmin } from '@/lib/auth';

export const metadata = { title: 'Admin' };

export default async function AdminLayout({ children }) {
  const user = await requireAdmin();
  return (
    <div className="admin">
      <AdminNav name={user.name} />
      <section className="admin-main">{children}</section>
    </div>
  );
}
