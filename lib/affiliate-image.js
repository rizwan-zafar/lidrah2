// Saves a photo uploaded by an affiliate. Visitors can register themselves, so the file's
// real contents are checked, not only its name.
import { mkdir, writeFile } from 'fs/promises';
import path from 'path';

const MAX_BYTES = 3 * 1024 * 1024;

function kind(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return '.jpg';
  if (bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return '.png';
  if (bytes.subarray(0, 4).toString() === 'RIFF' && bytes.subarray(8, 12).toString() === 'WEBP') return '.webp';
  return null;
}

// Returns { path } (or { path: null } when no file was chosen), or { error }.
export async function saveAffiliateImage(file) {
  if (!file || typeof file !== 'object' || !file.size) return { path: null };
  if (file.size > MAX_BYTES) return { error: 'The picture must be smaller than 3 MB.' };
  const bytes = Buffer.from(await file.arrayBuffer());
  const ext = kind(bytes);
  if (!ext) return { error: 'The picture must be a JPG, PNG or WebP file.' };
  const dir = path.join(process.cwd(), 'public', 'uploads');
  await mkdir(dir, { recursive: true });
  const name = `aff-${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
  await writeFile(path.join(dir, name), bytes);
  return { path: `/uploads/${name}` };
}
