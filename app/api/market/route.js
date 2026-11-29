// Tells an open page which market the visitor is in right now (proxy.js has just checked the IP).
import { NextResponse } from 'next/server';
import { getCountry } from '@/lib/country';
import { isHome } from '@/lib/availability';

export async function GET() {
  return NextResponse.json({ home: isHome(await getCountry()) }, { headers: { 'Cache-Control': 'private, no-store, max-age=0' } });
}
