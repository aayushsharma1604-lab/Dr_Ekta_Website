import { NextResponse } from 'next/server';
import { proxy, BACKEND } from '@/lib/apiProxy';

export async function GET(req) { return proxy(req, '/api/admin/media-kit'); }
export async function DELETE(req) { return proxy(req, '/api/admin/media-kit'); }

// The shared proxy reads bodies as text, which would corrupt a PDF.
export async function PUT(req) {
  const res = await fetch(`${BACKEND}/api/admin/media-kit${req.nextUrl.search}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/pdf',
      Authorization: req.headers.get('authorization') || '',
      Cookie: req.headers.get('cookie') || '',
    },
    body: await req.arrayBuffer(),
  });
  return new NextResponse(await res.text(), {
    status: res.status,
    headers: { 'content-type': res.headers.get('content-type') || 'application/json' },
  });
}
