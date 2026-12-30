import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { currentUser } from '@/server/auth/auth';

// Per-exercise future-weight conditions. POST applies a factor delta
// (drop: -0.05, easy: +0.05, top: +0.025, below: -0.025), clamped 0.7-1.3,
// and stores the reason so the next session can explain itself.
export async function GET() {
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: 'Login required' }, { status: 401 });
  try {
    const rows = await db.exerciseAdjustment.findMany({ where: { userId: u.id } });
    const adjustments = {};
    rows.forEach(r => { adjustments[r.exercise] = { factor: r.factor, reason: r.reason }; });
    return NextResponse.json({ adjustments });
  } catch { return NextResponse.json({ adjustments: {} }); }
}
export async function POST(req) {
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: 'Login required' }, { status: 401 });
  const { exercise, delta, reason } = await req.json();
  if (!exercise || !delta) return NextResponse.json({ error: 'exercise and delta required' }, { status: 400 });
  const cur = await db.exerciseAdjustment.findUnique({ where: { userId_exercise: { userId: u.id, exercise: String(exercise) } } });
  const factor = Math.min(1.3, Math.max(0.7, (cur ? cur.factor : 1) + (+delta || 0)));
  const row = await db.exerciseAdjustment.upsert({
    where: { userId_exercise: { userId: u.id, exercise: String(exercise) } },
    create: { userId: u.id, exercise: String(exercise), factor, reason: String(reason || '') },
    update: { factor, reason: String(reason || '') },
  });
  return NextResponse.json({ adjustment: { exercise: row.exercise, factor: row.factor, reason: row.reason } });
}
