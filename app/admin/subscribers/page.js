import { prisma } from '@/lib/prisma';
import { deleteSubscriber } from '../actions';
import AdminFilters from '@/components/AdminFilters';
import { readParams, words } from '@/lib/filters';
import Pagination from '@/components/Pagination';
import { pageInfo } from '@/lib/pagination';

export default async function AdminSubscribers(props) {
  const sp = readParams(await props.searchParams);
  const where = { AND: words(sp.q).map((w) => ({ email: { contains: w } })) };
  const [found, total] = await Promise.all([prisma.subscriber.count({ where }), prisma.subscriber.count()]);
  const list = pageInfo(found, sp.page, 20);
  const subs = await prisma.subscriber.findMany({ where, orderBy: { id: 'desc' }, skip: list.skip, take: list.perPage });
  return (
    <div>
      <h1 className="text-3xl">Subscribers ({found === total ? total : `${found} of ${total}`})</h1>
      <AdminFilters action="/admin/subscribers" values={sp} search={{ name: 'q', placeholder: 'Search email' }} />
      <div className="mt-6 overflow-x-auto">
        <table className="atable w-full text-left text-sm">
          <tbody>
            {subs.map((s) => (
              <tr key={s.id} className="border-b">
                <td className="atitle py-2">{s.email}</td><td data-label="Joined">{s.createdAt.toLocaleDateString('en-GB')}</td>
                <td className="aactions"><form action={deleteSubscriber}><input type="hidden" name="id" value={s.id} /><button className="text-red-600 underline">Remove</button></form></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!subs.length && <p className="py-10 text-center text-sm text-neutral-500">No subscribers found.</p>}
      <Pagination info={list} path="/admin/subscribers" params={sp} />
    </div>
  );
}
