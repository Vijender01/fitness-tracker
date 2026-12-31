import { NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
// Receives client-side crash reports from error boundaries and writes them
// to the server log (Vercel runtime logs) so the exact error is visible.
export async function POST(req) {
  try {
    const text = (await req.text()).slice(0, 4000);
    console.error('CLIENT_ERROR ' + text);
  } catch {}
  return new NextResponse(null, { status: 204 });
}
