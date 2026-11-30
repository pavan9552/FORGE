import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { prisma } from '@/lib/prisma';
import {
  lifestyleService,
  lifestyleGuard,
  readLifestyleJson,
  asLifestyleBody,
  parseLifestyleDay,
  parseLifestyleNumber,
  LifestyleInputError,
} from '@/lib/services/lifestyle';

type Ctx = { params: Promise<{ id: string }> };

async function isOwned(id: string, profileId: string) {
  const habit = await prisma.habit.findUnique({ where: { id }, select: { profileId: true } });
  return !!habit && habit.profileId === profileId;
}

/** POST { date: yyyy-mm-dd, count?, notes? } marks the habit done for that local day. */
export async function POST(request: NextRequest, { params }: Ctx) {
  return withProfile(request, (profileId) => lifestyleGuard(async () => {
    const { id } = await params;
    if (!(await isOwned(id, profileId))) {
      return NextResponse.json({ error: 'Habit not found' }, { status: 404 });
    }
    const input = asLifestyleBody(await readLifestyleJson(request));
    const date = parseLifestyleDay(input.date);
    const count = parseLifestyleNumber(input, 'count', { min: 1, max: 1_000_000, int: true }) ?? 1;
    let notes: string | null = null;
    if (input.notes !== undefined && input.notes !== null) {
      if (typeof input.notes !== 'string' || input.notes.length > 500) {
        throw new LifestyleInputError('notes must be a string of at most 500 characters');
      }
      notes = input.notes.trim() || null;
    }
    const completion = await lifestyleService.completeHabit(id, date, count, notes);
    return NextResponse.json(completion, { status: 201 });
  }));
}

/** DELETE ?date=yyyy-mm-dd removes that day's completion (idempotent). */
export async function DELETE(request: NextRequest, { params }: Ctx) {
  return withProfile(request, (profileId) => lifestyleGuard(async () => {
    const { id } = await params;
    if (!(await isOwned(id, profileId))) {
      return NextResponse.json({ error: 'Habit not found' }, { status: 404 });
    }
    const date = parseLifestyleDay(new URL(request.url).searchParams.get('date'));
    const removed = await lifestyleService.uncompleteHabit(id, date);
    return NextResponse.json({ success: true, removed });
  }));
}
