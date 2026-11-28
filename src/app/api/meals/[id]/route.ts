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
    const meal = await nutritionService.getMealById(id);
    if (!meal || meal.profileId !== profileId) {
      return NextResponse.json({ error: 'Meal not found' }, { status: 404 });
    }
    return NextResponse.json(meal);
  });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const body = await request.json();
    const { foods, ...mealData } = body;

    const meal = await prisma.meal.findUnique({ where: { id } });
    if (!meal || meal.profileId !== profileId) {
      return NextResponse.json({ error: 'Meal not found' }, { status: 404 });
    }

    await prisma.meal.update({ where: { id }, data: mealData });

    if (foods) {
      await prisma.mealFood.deleteMany({ where: { mealId: id } });
      await prisma.mealFood.createMany({
        data: foods.map((f: any) => ({
          mealId: id,
          foodId: f.foodId,
          name: f.name,
          amount: f.amount,
          unit: f.unit,
          calories: f.calories,
          protein: f.protein,
          carbs: f.carbs,
          fat: f.fat,
          fiber: f.fiber,
        })),
      });
    }

    const updated = await nutritionService.getMealById(id);
    return NextResponse.json(updated);
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const meal = await prisma.meal.findUnique({ where: { id } });
    if (!meal || meal.profileId !== profileId) {
      return NextResponse.json({ error: 'Meal not found' }, { status: 404 });
    }

    await nutritionService.deleteMeal(id);
    return NextResponse.json({ success: true });
  });
}