import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { lifestyleService } from '@/lib/services';
import { prisma } from '@/lib/prisma';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const body = await request.json();
    const { date, count, notes } = body;

    const habit = await prisma.habit.findUnique({ where: { id } });
    if (!habit || habit.profileId !== profileId) {
      return NextResponse.json({ error: 'Habit not found' }, { status: 404 });
    }

    const completion = await lifestyleService.completeHabit(id, new Date(date), count, notes);
    return NextResponse.json(completion, { status: 201 });
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const date = searchParams.get('date') ?? new Date().toISOString();

    const habit = await prisma.habit.findUnique({ where: { id } });
    if (!habit || habit.profileId !== profileId) {
      return NextResponse.json({ error: 'Habit not found' }, { status: 404 });
    }

    await lifestyleService.uncompleteHabit(id, new Date(date));
    return NextResponse.json({ success: true });
  });
}