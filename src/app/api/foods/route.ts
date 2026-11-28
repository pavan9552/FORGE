import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { nutritionService } from '@/lib/services';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') ?? undefined;
    const categoryId = searchParams.get('categoryId') ?? undefined;
    const isCustom = searchParams.get('isCustom');
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : undefined;

    const foods = await nutritionService.getFoods(profileId, {
      search,
      categoryId,
      isCustom: isCustom === 'true',
      take: limit,
    });
    return NextResponse.json(foods);
  });
}

export async function POST(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    try {
      const body = await request.json();
      const food = await nutritionService.createFood(profileId, body);
      return NextResponse.json(food, { status: 201 });
    } catch (error) {
      console.error('Error creating food:', error);
      return NextResponse.json({ error: 'Failed to create food' }, { status: 500 });
    }
  });
}