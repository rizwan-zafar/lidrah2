// Serves photos uploaded through the admin panel. A production Next.js server only serves the
// files that were in /public when it started, so newer uploads are read from disk here.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { IMAGE_TYPES } from '@/lib/uploads';

export async function GET(_req, { params }) {
  const { file } = await params;
  const type = IMAGE_TYPES[path.extname(file).toLowerCase()];
  if (!type || !/^[a-z0-9-]+\.[a-z0-9]+$/i.test(file)) return new Response('Not found', { status: 404 });
  try {
    const data = await readFile(path.join(process.cwd(), 'public', 'uploads', file));
    return new Response(data, {
      headers: { 'Content-Type': type, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' },
    });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
