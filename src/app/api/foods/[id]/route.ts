import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import {
  nutritionService, readJsonObject, parseFoodInput, nutritionErrorResponse,
} from '@/lib/services/nutrition';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const food = await nutritionService.getVisibleFood(profileId, id);
    if (!food) return NextResponse.json({ error: 'Food not found' }, { status: 404 });
    return NextResponse.json(food);
  });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    try {
      const { id } = await params;
      const food = await prisma.food.findUnique({ where: { id } });
      if (!food) return NextResponse.json({ error: 'Food not found' }, { status: 404 });
      if (food.profileId !== profileId) {
        return NextResponse.json({ error: 'Cannot modify built-in food' }, { status: 403 });
      }
      const body = await readJsonObject(request);
      const data = await parseFoodInput(profileId, body, true);
      return NextResponse.json(await nutritionService.updateFood(id, data));
    } catch (error) {
      if ((error as { code?: string })?.code === 'P2002') {
        return NextResponse.json({ error: 'A food with this barcode already exists' }, { status: 409 });
      }
      const { body, status } = nutritionErrorResponse(error, 'Failed to update food');
      return NextResponse.json(body, { status });
    }
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const food = await prisma.food.findUnique({ where: { id } });
    if (!food) return NextResponse.json({ error: 'Food not found' }, { status: 404 });
    if (food.profileId !== profileId) {
      return NextResponse.json({ error: 'Cannot delete built-in food' }, { status: 403 });
    }
    await nutritionService.deleteFood(id);
    return NextResponse.json({ success: true });
  });
}
