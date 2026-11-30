import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import {
  nutritionService, readJsonObject, optNumber, isMealType, nutritionErrorResponse, NutritionError,
} from '@/lib/services/nutrition';
import { parseDayKey } from '@/lib/services/nutrition';

/** Log a recipe as a meal: { date: 'yyyy-mm-dd', servings?, type? }. */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    try {
      const { id } = await params;
      const body = await readJsonObject(request);
      const date = parseDayKey(body.date);
      if (!date) throw new NutritionError('date (yyyy-mm-dd) is required', 400);
      const servings = optNumber(body, 'servings', { positive: true }) ?? 1;
      let type = 'lunch';
      if (body.type !== undefined) {
        if (!isMealType(body.type)) throw new NutritionError('type must be a valid meal type', 400);
        type = body.type;
      }
      const meal = await nutritionService.createMealFromRecipe(profileId, id, date, servings, type);
      return NextResponse.json(meal, { status: 201 });
    } catch (error) {
      const { body, status } = nutritionErrorResponse(error, 'Failed to create meal from recipe');
      return NextResponse.json(body, { status });
    }
  });
}
