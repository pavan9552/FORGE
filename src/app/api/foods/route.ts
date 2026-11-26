import { NextRequest, NextResponse } from 'next/server';
import { withUser } from '@/lib/api-utils';
import { nutritionService } from '@/lib/services';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  return withUser(request, async (userId) => {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') ?? undefined;
    const categoryId = searchParams.get('categoryId') ?? undefined;
    const isCustom = searchParams.get('isCustom');
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : undefined;

    const foods = await nutritionService.getFoods(userId, {
      search,
      categoryId,
      isCustom: isCustom === 'true',
      take: limit,
    });
    return NextResponse.json(foods);
  });
}

export async function POST(request: NextRequest) {
  return withUser(request, async (userId) => {
    try {
      const body = await request.json();
      const food = await nutritionService.createFood(userId, body);
      return NextResponse.json(food, { status: 201 });
    } catch (error) {
      console.error('Error creating food:', error);
      return NextResponse.json({ error: 'Failed to create food' }, { status: 500 });
    }
  });
}