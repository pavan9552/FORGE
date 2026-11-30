import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import {
  nutritionService, readJsonObject, optString, optNumber, optUnit, isMealType, sumMacros,
  nutritionErrorResponse, NutritionError,
} from '@/lib/services/nutrition';
import { parseDayKey } from '@/lib/services/nutrition';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const { searchParams } = new URL(request.url);
    const dateParam = searchParams.get('date');
    const type = searchParams.get('type') ?? undefined;
    const limitParam = searchParams.get('limit');
    const limit = limitParam ? parseInt(limitParam, 10) : undefined;
    if (limit !== undefined && (!Number.isFinite(limit) || limit < 0)) {
      return NextResponse.json({ error: 'limit must be a non-negative integer' }, { status: 400 });
    }

    if (dateParam) {
      const date = parseDayKey(dateParam);
      if (!date) return NextResponse.json({ error: 'date must be yyyy-mm-dd' }, { status: 400 });
      return NextResponse.json(await nutritionService.getMealsByDate(profileId, date));
    }
    return NextResponse.json(await nutritionService.getMeals(profileId, { type, take: limit }));
  });
}

/**
 * Create a meal. Body: { type, date: 'yyyy-mm-dd', name?, notes?, foods?: [{ foodId, amount, unit }] }.
 * Macros for linked foods are computed server-side. A meal with no foods may carry
 * manual totals (calories, protein, carbs, fat, fiber).
 */
export async function POST(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    try {
      const body = await readJsonObject(request);
      if (!isMealType(body.type)) throw new NutritionError('type must be a valid meal type', 400);
      let date = new Date();
      if (body.date !== undefined && body.date !== null) {
        const parsed = parseDayKey(body.date);
        if (!parsed) throw new NutritionError('date must be yyyy-mm-dd', 400);
        date = parsed;
      }

      const foodsIn = body.foods;
      if (foodsIn !== undefined && !Array.isArray(foodsIn)) throw new NutritionError('foods must be an array', 400);
      const rows = [];
      for (const raw of (foodsIn as unknown[] | undefined) ?? []) {
        if (!raw || typeof raw !== 'object') throw new NutritionError('each food must be an object', 400);
        const f = raw as Record<string, unknown>;
        if (typeof f.foodId !== 'string' || !f.foodId) throw new NutritionError('each food needs a foodId', 400);
        const amount = optNumber(f, 'amount', { positive: true });
        if (amount === undefined) throw new NutritionError('each food needs an amount', 400);
        rows.push(await nutritionService.buildMealFoodFromFood(profileId, f.foodId, amount, optUnit(f) ?? 'g'));
      }

      const totals = rows.length > 0 ? sumMacros(rows) : {
        calories: optNumber(body, 'calories', { int: true }) ?? 0,
        protein: optNumber(body, 'protein') ?? 0,
        carbs: optNumber(body, 'carbs') ?? 0,
        fat: optNumber(body, 'fat') ?? 0,
        fiber: optNumber(body, 'fiber') ?? 0,
      };

      const meal = await prisma.meal.create({
        data: {
          profileId,
          type: body.type,
          name: optString(body, 'name', 200) ?? '',
          notes: optString(body, 'notes', 2000) ?? null,
          date,
          ...totals,
          foods: { create: rows },
        },
        include: { foods: { include: { food: true } } },
      });
      return NextResponse.json(meal, { status: 201 });
    } catch (error) {
      const { body, status } = nutritionErrorResponse(error, 'Failed to create meal');
      return NextResponse.json(body, { status });
    }
  });
}
