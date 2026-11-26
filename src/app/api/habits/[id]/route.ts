import { NextRequest, NextResponse } from 'next/server';
import { withUser } from '@/lib/api-utils';
import { lifestyleService } from '@/lib/services';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withUser(request, async (userId) => {
    const { id } = await params;
    const habit = await lifestyleService.getHabitById(id);
    if (!habit || habit.userId !== userId) {
      return NextResponse.json({ error: 'Habit not found' }, { status: 404 });
    }
    return NextResponse.json(habit);
  });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withUser(request, async (userId) => {
    const { id } = await params;
    const body = await request.json();
    const habit = await prisma.habit.findUnique({ where: { id } });
    if (!habit || habit.userId !== userId) {
      return NextResponse.json({ error: 'Habit not found' }, { status: 404 });
    }
    const updated = await lifestyleService.updateHabit(id, body);
    return NextResponse.json(updated);
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withUser(request, async (userId) => {
    const { id } = await params;
    const habit = await prisma.habit.findUnique({ where: { id } });
    if (!habit || habit.userId !== userId) {
      return NextResponse.json({ error: 'Habit not found' }, { status: 404 });
    }
    await lifestyleService.deleteHabit(id);
    return NextResponse.json({ success: true });
  });
}