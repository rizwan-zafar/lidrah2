import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || 'https://lidrah.com').replace(/\/$/, '');
const abs = (u) => (!u ? undefined : u.startsWith('http') ? u : `${SITE}${u.startsWith('/') ? '' : '/'}${u}`);
const plain = (h = '') => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

export async function generateMetadata(props) {
  const params = await props.params;
  const p = await prisma.blogPost.findUnique({ where: { slug: params.slug } });
  if (!p || !p.published) return { title: 'Blog' };
  const description = (p.excerpt || plain(p.content)).slice(0, 158);
  const url = `/blogs/${p.slug}`;
  return {
    title: p.title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: 'article',
      title: p.title,
      description,
      url,
      publishedTime: p.createdAt.toISOString(),
      images: p.image ? [{ url: abs(p.image) }] : undefined,
    },
    twitter: { card: 'summary_large_image', title: p.title, description },
  };
}

export default async function Post(props) {
  const params = await props.params;
  const p = await prisma.blogPost.findUnique({ where: { slug: params.slug } });
  if (!p || !p.published) notFound();
  const url = `${SITE}/blogs/${p.slug}`;
  const jsonLd = JSON.stringify([
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: p.title,
      description: (p.excerpt || plain(p.content)).slice(0, 200),
      image: p.image ? [abs(p.image)] : undefined,
      datePublished: p.createdAt.toISOString(),
      dateModified: p.createdAt.toISOString(),
      mainEntityOfPage: url,
      author: { '@type': 'Organization', name: 'Lidrah', url: SITE },
      publisher: { '@type': 'Organization', name: 'Lidrah', url: SITE },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE },
        { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE}/blogs` },
        { '@type': 'ListItem', position: 3, name: p.title, item: url },
      ],
    },
  ]).replace(/</g, '\\u003c');
  return (
    <article className="container-x max-w-3xl py-12">
      <nav aria-label="Breadcrumb" className="mb-4 text-xs text-neutral-500">
        <Link href="/" className="hover:underline">Home</Link> / <Link href="/blogs" className="hover:underline">Blog</Link>
      </nav>
      <h1 className="text-4xl">{p.title}</h1>
      <p className="mt-2 text-xs text-neutral-500">
        By Lidrah · <time dateTime={p.createdAt.toISOString()}>{p.createdAt.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</time>
      </p>
      {p.image && <img src={p.image} alt={p.title} className="mt-6 aspect-[16/9] w-full bg-brand-soft object-cover" />}
      <div className="prose-lite mt-8" dangerouslySetInnerHTML={{ __html: p.content }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
    </article>
  );
}
