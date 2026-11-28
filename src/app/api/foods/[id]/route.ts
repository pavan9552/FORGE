import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { nutritionService } from '@/lib/services';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const food = await nutritionService.getFoodById(id);
    if (!food) {
      return NextResponse.json({ error: 'Food not found' }, { status: 404 });
    }
    return NextResponse.json(food);
  });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const body = await request.json();
    const food = await prisma.food.findUnique({ where: { id } });
    if (!food) {
      return NextResponse.json({ error: 'Food not found' }, { status: 404 });
    }
    if (food.profileId !== profileId) {
      return NextResponse.json({ error: 'Cannot modify built-in food' }, { status: 403 });
    }

    const updated = await nutritionService.updateFood(id, body);
    return NextResponse.json(updated);
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const food = await prisma.food.findUnique({ where: { id } });
    if (!food) {
      return NextResponse.json({ error: 'Food not found' }, { status: 404 });
    }
    if (food.profileId !== profileId) {
      return NextResponse.json({ error: 'Cannot delete built-in food' }, { status: 403 });
    }

    await nutritionService.deleteFood(id);
    return NextResponse.json({ success: true });
  });
}