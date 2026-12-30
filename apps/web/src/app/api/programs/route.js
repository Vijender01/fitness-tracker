import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { currentUser } from '@/server/auth/auth';

// Custom weekly programs per user. Additive feature: existing templates,
// proven programs and history are untouched. One program may be active;
// the Workout/Dashboard pages load today's weekday from the active program.
const cleanExercises = list => (Array.isArray(list) ? list : []).filter(e => e && e.name).slice(0, 20).map(e => ({
  name: String(e.name).slice(0, 80),
  sets: Math.min(10, Math.max(1, +e.sets || 3)),
  reps: String(e.reps || '8-12').slice(0, 12),
  restSec: Math.min(600, Math.max(15, +e.restSec || 90)),
  startWeightKg: Math.min(500, Math.max(0, +e.startWeightKg || 0)),
  muscle: String(e.muscle || '').slice(0, 60),
}));
const cleanDays = days => {
  const byWeekday = {};
  (Array.isArray(days) ? days : []).forEach(d => {
    const weekday = Math.min(7, Math.max(1, +d.weekday || 1));
    byWeekday[weekday] = {
      weekday,
      title: String(d.title || '').slice(0, 60),
      isRest: !!d.isRest,
      exercises: d.isRest ? [] : cleanExercises(d.exercises),
    };
  });
  return [1,2,3,4,5,6,7].map(w => byWeekday[w] || { weekday: w, title: '', isRest: true, exercises: [] });
};
const withDays = p => p && ({ ...p, days: [...(p.days || [])].sort((a,b) => a.weekday - b.weekday) });

export async function GET() {
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: 'Login required' }, { status: 401 });
  try {
    const programs = await db.customProgram.findMany({
      where: { userId: u.id }, orderBy: { updatedAt: 'desc' }, include: { days: true },
    });
    return NextResponse.json({ programs: programs.map(withDays) });
  } catch { return NextResponse.json({ programs: [] }); }
}

export async function POST(req) {
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: 'Login required' }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const name = String(body.name || '').trim().slice(0, 60);
  if (!name) return NextResponse.json({ error: 'Program name required' }, { status: 400 });
  const days = cleanDays(body.days);
  const isActive = !!body.isActive;
  try {
    let program = null;
    if (body.id) program = await db.customProgram.findFirst({ where: { id: String(body.id), userId: u.id } });
    if (isActive) await db.customProgram.updateMany({ where: { userId: u.id }, data: { isActive: false } });
    if (program) {
      program = await db.customProgram.update({ where: { id: program.id }, data: { name, isActive } });
      await db.customProgramDay.deleteMany({ where: { programId: program.id } });
    } else {
      program = await db.customProgram.create({ data: { userId: u.id, name, isActive } });
    }
    await db.customProgramDay.createMany({ data: days.map(d => ({ ...d, programId: program.id })) });
    const saved = await db.customProgram.findUnique({ where: { id: program.id }, include: { days: true } });
    return NextResponse.json({ program: withDays(saved) });
  } catch (e) {
    return NextResponse.json({ error: 'Could not save program — try again' }, { status: 500 });
  }
}

export async function DELETE(req) {
  const u = await currentUser();
  if (!u) return NextResponse.json({ error: 'Login required' }, { status: 401 });
  const { id } = await req.json().catch(() => ({}));
  await db.customProgram.deleteMany({ where: { id: String(id || ''), userId: u.id } });
  return NextResponse.json({ ok: true });
}
