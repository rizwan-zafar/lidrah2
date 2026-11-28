import Link from 'next/link';
import { prisma } from '@/lib/prisma';

export const metadata = { title: 'Blogs' };

export default async function Blogs() {
  const posts = await prisma.blogPost.findMany({ where: { published: true }, orderBy: { id: 'desc' } });
  return (
    <div className="container-x py-12">
      <h1 className="text-4xl">Blogs</h1>
      <div className="mt-8 grid gap-6 md:grid-cols-3">
        {posts.map((p) => (
          <Link key={p.id} href={`/blogs/${p.slug}`} className="group block">
            <img src={p.image || '/placeholder.svg'} alt="" className="aspect-[4/3] w-full bg-brand-soft object-cover" />
            <h2 className="mt-3 text-xl group-hover:underline">{p.title}</h2>
            <p className="mt-1 text-sm text-neutral-600">{p.excerpt}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
