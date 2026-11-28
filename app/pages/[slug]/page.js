import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';

export async function generateMetadata(props) {
  const params = await props.params;
  const p = await prisma.page.findUnique({ where: { slug: params.slug } });
  return { title: p?.title || 'Page' };
}

export default async function CmsPage(props) {
  const params = await props.params;
  const p = await prisma.page.findUnique({ where: { slug: params.slug } });
  if (!p) notFound();
  return (
    <div className="container-x max-w-3xl py-12">
      <h1 className="text-4xl">{p.title}</h1>
      <div className="prose-lite mt-6" dangerouslySetInnerHTML={{ __html: p.content }} />
    </div>
  );
}
