import { NextResponse } from 'next/server';
import { BACKEND } from '@/lib/apiProxy';

// Serves the uploaded media kit as bytes: shown in the browser by default,
// saved to disk with ?download=1. The PDF is already public on the website.
export async function GET(req) {
  const res = await fetch(`${BACKEND}/api/public/media-kit`, { cache: 'no-store' });
  if (!res.ok) {
    return NextResponse.json({ error: 'Could not load the media kit' }, { status: res.status });
  }
  let disposition = res.headers.get('content-disposition') || 'attachment; filename="media-kit.pdf"';
  if (!req.nextUrl.searchParams.has('download')) disposition = disposition.replace(/^attachment/, 'inline');
  return new NextResponse(await res.arrayBuffer(), {
    headers: { 'content-type': 'application/pdf', 'content-disposition': disposition, 'cache-control': 'no-store' },
  });
}
