import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';

export async function generateMetadata(props) {
  const params = await props.params;
  const p = await prisma.blogPost.findUnique({ where: { slug: params.slug } });
  return { title: p?.title || 'Blog' };
}

export default async function Post(props) {
  const params = await props.params;
  const p = await prisma.blogPost.findUnique({ where: { slug: params.slug } });
  if (!p || !p.published) notFound();
  return (
    <article className="container-x max-w-3xl py-12">
      <h1 className="text-4xl">{p.title}</h1>
      <p className="mt-2 text-xs text-neutral-500">{p.createdAt.toLocaleDateString('en-GB')}</p>
      <img src={p.image || '/placeholder.svg'} alt="" className="mt-6 aspect-[16/9] w-full bg-brand-soft object-cover" />
      <div className="prose-lite mt-8" dangerouslySetInnerHTML={{ __html: p.content }} />
    </article>
  );
}
