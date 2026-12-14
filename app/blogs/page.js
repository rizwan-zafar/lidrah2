import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import Pagination from '@/components/Pagination';
import { readParams } from '@/lib/filters';
import { pageInfo } from '@/lib/pagination';

export const metadata = {
  title: 'Leather Shoe Guides & Style Advice',
  description: 'Practical guides on handmade leather shoes, boots, loafers and bags: how to choose, fit, style and care for them.',
  alternates: { canonical: '/blogs' },
};

export default async function Blogs(props) {
  const sp = readParams(await props.searchParams);
  const where = { published: true };
  const list = pageInfo(await prisma.blogPost.count({ where }), sp.page, 9);
  const posts = await prisma.blogPost.findMany({ where, orderBy: { id: 'desc' }, skip: list.skip, take: list.perPage });
  return (
    <div className="container-x py-12">
      <h1 className="text-4xl">The Lidrah Journal</h1>
      <div className="mt-8 grid gap-6 md:grid-cols-3">
        {posts.map((p) => (
          <Link key={p.id} href={`/blogs/${p.slug}`} className="group block">
            <img src={p.image || '/placeholder.svg'} alt={p.title} className="aspect-[4/3] w-full bg-brand-soft object-cover" />
            <h2 className="mt-3 text-xl group-hover:underline">{p.title}</h2>
            <p className="mt-1 text-sm text-neutral-600">{p.excerpt}</p>
          </Link>
        ))}
      </div>
      <Pagination info={list} path="/blogs" params={sp} />
    </div>
  );
}
