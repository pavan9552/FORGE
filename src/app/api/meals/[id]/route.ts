import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import {
  nutritionService, readJsonObject, optString, optNumber, isMealType, nutritionErrorResponse, NutritionError,
} from '@/lib/services/nutrition';
import { parseDayKey } from '@/lib/services/nutrition';
import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const meal = await nutritionService.getOwnedMeal(profileId, id);
    if (!meal) return NextResponse.json({ error: 'Meal not found' }, { status: 404 });
    return NextResponse.json(meal);
  });
}

/**
 * Update meal metadata: { name?, type?, notes?, date? }. Food items are edited via
 * /api/meals/[id]/foods. Manual macro totals are only accepted for meals without
 * food items (otherwise totals are always derived from the items).
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    try {
      const { id } = await params;
      const meal = await nutritionService.getOwnedMeal(profileId, id);
      if (!meal) return NextResponse.json({ error: 'Meal not found' }, { status: 404 });

      const body = await readJsonObject(request);
      const data: Prisma.MealUpdateInput = {};
      const name = optString(body, 'name', 200);
      if (name !== undefined) data.name = name ?? '';
      const notes = optString(body, 'notes', 2000);
      if (notes !== undefined) data.notes = notes;
      if (body.type !== undefined) {
        if (!isMealType(body.type)) throw new NutritionError('type must be a valid meal type', 400);
        data.type = body.type;
      }
      if (body.date !== undefined) {
        const date = parseDayKey(body.date);
        if (!date) throw new NutritionError('date must be yyyy-mm-dd', 400);
        data.date = date;
      }
      if (meal.foods.length === 0) {
        const calories = optNumber(body, 'calories', { int: true });
        if (calories !== undefined) data.calories = calories;
        for (const k of ['protein', 'carbs', 'fat', 'fiber'] as const) {
          const v = optNumber(body, k);
          if (v !== undefined) data[k] = v;
        }
      }

      await prisma.meal.update({ where: { id }, data });
      return NextResponse.json(await nutritionService.getMealById(id));
    } catch (error) {
      const { body, status } = nutritionErrorResponse(error, 'Failed to update meal');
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
    const meal = await nutritionService.getOwnedMeal(profileId, id);
    if (!meal) return NextResponse.json({ error: 'Meal not found' }, { status: 404 });
    await nutritionService.deleteMeal(id);
    return NextResponse.json({ success: true });
  });
}
