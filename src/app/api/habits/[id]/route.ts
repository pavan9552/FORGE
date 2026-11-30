import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { prisma } from '@/lib/prisma';
import { lifestyleService, lifestyleGuard, readLifestyleJson, parseHabitInput } from '@/lib/services/lifestyle';

type Ctx = { params: Promise<{ id: string }> };

async function isOwned(id: string, profileId: string) {
  const habit = await prisma.habit.findUnique({ where: { id }, select: { profileId: true } });
  return !!habit && habit.profileId === profileId;
}

export async function GET(request: NextRequest, { params }: Ctx) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const habit = await lifestyleService.getHabitById(id);
    if (!habit || habit.profileId !== profileId) {
      return NextResponse.json({ error: 'Habit not found' }, { status: 404 });
    }
    return NextResponse.json(habit);
  });
}

/** Partial update; returns the habit including recent `completions`. */
export async function PUT(request: NextRequest, { params }: Ctx) {
  return withProfile(request, (profileId) => lifestyleGuard(async () => {
    const { id } = await params;
    if (!(await isOwned(id, profileId))) {
      return NextResponse.json({ error: 'Habit not found' }, { status: 404 });
    }
    const data = parseHabitInput(await readLifestyleJson(request), true);
    const updated = await lifestyleService.updateHabit(id, data);
    return NextResponse.json(updated);
  }));
}

export async function DELETE(request: NextRequest, { params }: Ctx) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    if (!(await isOwned(id, profileId))) {
      return NextResponse.json({ error: 'Habit not found' }, { status: 404 });
    }
    await lifestyleService.deleteHabit(id);
    return NextResponse.json({ success: true });
  });
}
