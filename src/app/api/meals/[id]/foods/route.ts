import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import {
  nutritionService, readJsonObject, optNumber, optUnit, nutritionErrorResponse, NutritionError,
} from '@/lib/services/nutrition';

/** Add a food to a meal: { foodId, amount, unit }. Returns the updated meal. */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    try {
      const { id } = await params;
      const meal = await nutritionService.getOwnedMeal(profileId, id);
      if (!meal) return NextResponse.json({ error: 'Meal not found' }, { status: 404 });

      const body = await readJsonObject(request);
      if (typeof body.foodId !== 'string' || !body.foodId) throw new NutritionError('foodId is required', 400);
      const amount = optNumber(body, 'amount', { positive: true });
      if (amount === undefined) throw new NutritionError('amount is required', 400);
      const updated = await nutritionService.addFoodToMeal(profileId, id, {
        foodId: body.foodId,
        amount,
        unit: optUnit(body) ?? 'g',
      });
      return NextResponse.json(updated, { status: 201 });
    } catch (error) {
      const { body, status } = nutritionErrorResponse(error, 'Failed to add food to meal');
      return NextResponse.json(body, { status });
    }
  });
}
