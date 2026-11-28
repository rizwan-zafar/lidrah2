import { prisma } from '@/lib/prisma';
import { savePage, deletePage } from '../actions';

function Form({ p }) {
  return (
    <form action={savePage} className="space-y-3 border p-4">
      {p && <input type="hidden" name="id" value={p.id} />}
      <div className="grid gap-3 sm:grid-cols-2">
        <input required name="title" placeholder="Title" defaultValue={p?.title} className="input" />
        {p ? <p className="self-center text-sm text-neutral-500">/pages/{p.slug}</p> : <input name="slug" placeholder="Slug (optional)" className="input" />}
      </div>
      <textarea required name="content" rows={6} placeholder="Content (HTML allowed)" defaultValue={p?.content} className="input font-mono" />
      <button className="btn">{p ? 'Save page' : 'Add page'}</button>
    </form>
  );
}

export default async function AdminPages() {
  const pages = await prisma.page.findMany({ orderBy: { title: 'asc' } });
  return (
    <div className="space-y-6">
      <h1 className="text-3xl">Pages</h1>
      <Form />
      {pages.map((p) => (
        <div key={p.id}>
          <Form p={p} />
          <form action={deletePage} className="mt-1"><input type="hidden" name="id" value={p.id} /><button className="text-sm text-red-600 underline">Delete this page</button></form>
        </div>
      ))}
    </div>
  );
}
