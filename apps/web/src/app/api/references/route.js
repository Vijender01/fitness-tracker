export const revalidate = 3600;
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { SOURCES, PROGRAMS, LAST_REVIEWED } from '@/lib/references';

// Trusted references served from backend DB (ReferenceSource), seeded by
// prisma/sql/005_references.sql; falls back to the same seeded data in code
// if the table is not applied yet, so the page never breaks.
export async function GET() {
  let sources = SOURCES, fromDb = false;
  try {
    const rows = await db.referenceSource.findMany({ orderBy: { name: 'asc' } });
    if (rows && rows.length) { sources = rows; fromDb = true; }
  } catch {}
  return NextResponse.json({ sources, fromDb, lastReviewed: LAST_REVIEWED, programs: PROGRAMS.map(p => ({ id: p.id, goal: p.goal, badge: p.badge, sourceIds: p.sourceIds })) },{headers:{'Cache-Control':'public, s-maxage=3600, stale-while-revalidate=86400'}});
}
