import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import {
  nutritionService, readJsonObject, optNumber, optUnit, isMealType, nutritionErrorResponse, NutritionError,
} from '@/lib/services/nutrition';
import { parseDayKey } from '@/lib/services/nutrition';

/**
 * Log a food into the meal of `type` on `date` (local yyyy-mm-dd), creating the
 * meal if that day has none of that type. Body: { date, type, foodId, amount, unit }.
 */
export async function POST(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    try {
      const body = await readJsonObject(request);
      const date = parseDayKey(body.date);
      if (!date) throw new NutritionError('date must be yyyy-mm-dd', 400);
      if (!isMealType(body.type)) throw new NutritionError('type must be a valid meal type', 400);
      if (typeof body.foodId !== 'string' || !body.foodId) throw new NutritionError('foodId is required', 400);
      const amount = optNumber(body, 'amount', { positive: true });
      if (amount === undefined) throw new NutritionError('amount is required', 400);

      const meal = await nutritionService.logFood(profileId, {
        date, type: body.type, foodId: body.foodId, amount, unit: optUnit(body) ?? 'g',
      });
      return NextResponse.json(meal, { status: 201 });
    } catch (error) {
      const { body, status } = nutritionErrorResponse(error, 'Failed to log food');
      return NextResponse.json(body, { status });
    }
  });
}
