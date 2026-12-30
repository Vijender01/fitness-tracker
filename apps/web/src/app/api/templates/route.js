import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { currentUser } from '@/server/auth/auth';

// Saved named workouts per user: list, save (upsert by title), delete.
export async function GET() {
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: 'Login required' }, { status: 401 });
  try {
    const templates = await db.workoutTemplate.findMany({ where: { userId: u.id }, orderBy: { updatedAt: 'desc' } });
    return NextResponse.json({ templates });
  } catch { return NextResponse.json({ templates: [] }); }
}
export async function POST(req) {
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: 'Login required' }, { status: 401 });
  const { title, exercises } = await req.json();
  const clean = (exercises || []).filter(e => e && e.name).map(e => ({
    name: String(e.name), sets: Math.min(10, Math.max(1, +e.sets || 3)),
    reps: String(e.reps || '8-12'), restSec: Math.min(600, Math.max(15, +e.restSec || 90)),
  }));
  if (!title || !clean.length) return NextResponse.json({ error: 'Title and exercises required' }, { status: 400 });
  const existing = await db.workoutTemplate.findFirst({ where: { userId: u.id, title: String(title) } });
  const template = existing
    ? await db.workoutTemplate.update({ where: { id: existing.id }, data: { exercises: clean } })
    : await db.workoutTemplate.create({ data: { userId: u.id, title: String(title), exercises: clean } });
  return NextResponse.json({ template });
}
export async function DELETE(req) {
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: 'Login required' }, { status: 401 });
  const { id } = await req.json();
  await db.workoutTemplate.deleteMany({ where: { id: String(id || ''), userId: u.id } });
  return NextResponse.json({ ok: true });
}
