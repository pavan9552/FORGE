import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { markUsed, resolveToken } from '@/lib/integrations/appleHealth';
import { endOfLocalDay, parseDateKey, startOfLocalDay } from '@/lib/dates';

/**
 * Ingest endpoint for the Apple Shortcut.
 * POST with header `Authorization: Bearer <token>` and JSON:
 *   { date?: "yyyy-mm-dd", steps?: number, weightKg?: number, sleepHours?: number, waterLiters?: number }
 * Each provided metric is written for that local day (steps/sleep/water replace the day's
 * value; weight adds a measurement). Unknown fields are ignored.
 */
export async function POST(request: NextRequest) {
  const auth = request.headers.get('authorization') ?? '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  const profileId = token ? await resolveToken(token) : null;
  if (!profileId) return NextResponse.json({ error: 'Invalid or missing token' }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const day = body.date === undefined ? startOfLocalDay() : parseDateKey(body.date);
  if (!day) return NextResponse.json({ error: 'date must be yyyy-mm-dd' }, { status: 400 });
  const start = startOfLocalDay(day);

  const num = (k: string, min: number, max: number) => {
    const v = body[k];
    if (v === undefined || v === null || v === '') return undefined;
    const n = typeof v === 'string' ? Number(v.replace(',', '.')) : v;
    if (typeof n !== 'number' || !Number.isFinite(n) || n < min || n > max) throw new Error(`${k} must be between ${min} and ${max}`);
    return n;
  };

  let steps, weightKg, sleepHours, waterLiters;
  try {
    steps = num('steps', 0, 200_000);
    weightKg = num('weightKg', 25, 350);
    sleepHours = num('sleepHours', 0, 24);
    waterLiters = num('waterLiters', 0, 15);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
  if ([steps, weightKg, sleepHours, waterLiters].every((v) => v === undefined)) {
    return NextResponse.json({ error: 'Send at least one of steps, weightKg, sleepHours, waterLiters' }, { status: 400 });
  }

  const profile = await prisma.profile.findUnique({ where: { id: profileId } });
  if (!profile) return NextResponse.json({ error: 'Profile no longer exists' }, { status: 404 });
  const saved: Record<string, number> = {};

  if (steps !== undefined) {
    await prisma.stepsEntry.upsert({
      where: { profileId_date: { profileId, date: start } },
      update: { steps: Math.round(steps) },
      create: { profileId, date: start, steps: Math.round(steps), goal: profile.targetSteps ?? 10000 },
    });
    saved.steps = Math.round(steps);
  }
  if (sleepHours !== undefined && sleepHours > 0) {
    const wake = new Date(start.getTime() + 7 * 3600_000);
    const bed = new Date(wake.getTime() - sleepHours * 3600_000);
    await prisma.sleepEntry.upsert({
      where: { profileId_date: { profileId, date: start } },
      update: { duration: sleepHours },
      create: { profileId, date: start, duration: sleepHours, bedTime: bed, wakeTime: wake, notes: 'Imported from Apple Health (times approximate)' },
    });
    saved.sleepHours = sleepHours;
  }
  if (waterLiters !== undefined) {
    const existing = await prisma.waterEntry.findFirst({ where: { profileId, date: { gte: start, lte: endOfLocalDay(start) } } });
    if (existing) await prisma.waterEntry.update({ where: { id: existing.id }, data: { amount: waterLiters } });
    else await prisma.waterEntry.create({ data: { profileId, date: start, amount: waterLiters, goal: profile.targetWater ?? 3 } });
    saved.waterLiters = waterLiters;
  }
  if (weightKg !== undefined) {
    await prisma.measurement.create({ data: { profileId, date: new Date(), weight: weightKg, notes: 'Imported from Apple Health' } });
    await prisma.profile.update({ where: { id: profileId }, data: { weight: weightKg } });
    saved.weightKg = weightKg;
  }

  await markUsed(profileId, { date: start.toISOString(), ...saved });
  return NextResponse.json({ ok: true, saved });
}
