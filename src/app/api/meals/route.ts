import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { nutritionService } from '@/lib/services';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get('date');
    const type = searchParams.get('type') ?? undefined;
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : undefined;

    let meals;
    if (date) {
      meals = await nutritionService.getMealsByDate(profileId, new Date(date));
    } else {
      meals = await nutritionService.getMeals(profileId, { type, take: limit });
    }
    return NextResponse.json(meals);
  });
}

export async function POST(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    try {
      const body = await request.json();
      const { foods, ...mealData } = body;

      const meal = await prisma.meal.create({
        data: {
          ...mealData,
          profileId,
          foods: {
            create: foods?.map((f: any) => ({
              foodId: f.foodId,
              name: f.name,
              amount: f.amount,
              unit: f.unit,
              calories: f.calories,
              protein: f.protein,
              carbs: f.carbs,
              fat: f.fat,
              fiber: f.fiber,
            })) ?? [],
          },
        },
        include: { foods: { include: { food: true } } },
      });

      return NextResponse.json(meal, { status: 201 });
    } catch (error) {
      console.error('Error creating meal:', error);
      return NextResponse.json({ error: 'Failed to create meal' }, { status: 500 });
    }
  });
}