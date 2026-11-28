import { prisma } from '@/lib/prisma';
import { deleteSubscriber } from '../actions';

export default async function AdminSubscribers() {
  const subs = await prisma.subscriber.findMany({ orderBy: { id: 'desc' } });
  return (
    <div>
      <h1 className="text-3xl">Subscribers ({subs.length})</h1>
      <table className="mt-6 w-full text-left text-sm">
        <tbody>
          {subs.map((s) => (
            <tr key={s.id} className="border-b">
              <td className="py-2">{s.email}</td><td>{s.createdAt.toLocaleDateString('en-GB')}</td>
              <td><form action={deleteSubscriber}><input type="hidden" name="id" value={s.id} /><button className="text-red-600 underline">Remove</button></form></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
