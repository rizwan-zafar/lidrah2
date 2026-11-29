import { prisma } from '@/lib/prisma';
import { saveBlog, deleteBlog } from '../actions';
import AdminFilters from '@/components/AdminFilters';
import { matches, readParams } from '@/lib/filters';
import Pagination from '@/components/Pagination';
import { pageOf } from '@/lib/pagination';

function Form({ p }) {
  return (
    <form action={saveBlog} encType="multipart/form-data" className="space-y-3 border p-4">
      {p && <input type="hidden" name="id" value={p.id} />}
      <input required name="title" placeholder="Title" defaultValue={p?.title} className="input" />
      <input name="excerpt" placeholder="Short excerpt" defaultValue={p?.excerpt || ''} className="input" />
      <input name="image" placeholder="Image URL" defaultValue={p?.image || ''} className="input" />
      <input type="file" name="files" accept="image/*" className="text-sm" />
      <textarea required name="content" rows={6} placeholder="Content (HTML allowed)" defaultValue={p?.content} className="input font-mono" />
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="published" defaultChecked={p ? p.published : true} /> Published</label>
      <button className="btn">{p ? 'Save post' : 'Add post'}</button>
    </form>
  );
}

export default async function AdminBlog(props) {
  const sp = readParams(await props.searchParams);
  const all = await prisma.blogPost.findMany({ orderBy: { id: 'desc' } });
  const posts = all.filter((p) =>
    matches(sp.q, p.title, p.slug, p.excerpt) && (!sp.status || p.published === (sp.status === 'published')));
  const list = pageOf(posts, sp.page, 10);
  return (
    <div className="space-y-6">
      <h1 className="text-3xl">Blog posts</h1>
      <Form />
      <div className="border-t pt-2">
        <AdminFilters
          action="/admin/blog"
          values={sp}
          search={{ name: 'q', placeholder: 'Search posts' }}
          selects={[{ name: 'status', label: 'Any status', options: [['published', 'Published'], ['draft', 'Not published']] }]}
        />
      </div>
      {!posts.length && <p className="text-center text-sm text-neutral-500">No posts match.</p>}
      {list.rows.map((p) => (
        <div key={p.id}>
          <Form p={p} />
          <form action={deleteBlog} className="mt-1"><input type="hidden" name="id" value={p.id} /><button className="text-sm text-red-600 underline">Delete this post</button></form>
        </div>
      ))}
      <Pagination info={list} path="/admin/blog" params={sp} />
    </div>
  );
}
