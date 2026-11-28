import { prisma } from '@/lib/prisma';
import { saveBlog, deleteBlog } from '../actions';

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

export default async function AdminBlog() {
  const posts = await prisma.blogPost.findMany({ orderBy: { id: 'desc' } });
  return (
    <div className="space-y-6">
      <h1 className="text-3xl">Blog posts</h1>
      <Form />
      {posts.map((p) => (
        <div key={p.id}>
          <Form p={p} />
          <form action={deleteBlog} className="mt-1"><input type="hidden" name="id" value={p.id} /><button className="text-sm text-red-600 underline">Delete this post</button></form>
        </div>
      ))}
    </div>
  );
}
