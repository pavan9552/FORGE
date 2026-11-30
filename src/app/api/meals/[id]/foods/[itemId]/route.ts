import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import {
  nutritionService, readJsonObject, optNumber, optUnit, nutritionErrorResponse,
} from '@/lib/services/nutrition';

/** Change a meal item's amount/unit: { amount?, unit? }. Macros are recomputed server-side. */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; itemId: string }> }
) {
  return withProfile(request, async (profileId) => {
    try {
      const { id, itemId } = await params;
      const meal = await nutritionService.getOwnedMeal(profileId, id);
      if (!meal) return NextResponse.json({ error: 'Meal not found' }, { status: 404 });

      const body = await readJsonObject(request);
      const updated = await nutritionService.updateMealFood(id, itemId, {
        amount: optNumber(body, 'amount', { positive: true }),
        unit: optUnit(body),
      });
      return NextResponse.json(updated);
    } catch (error) {
      const { body, status } = nutritionErrorResponse(error, 'Failed to update meal item');
      return NextResponse.json(body, { status });
    }
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; itemId: string }> }
) {
  return withProfile(request, async (profileId) => {
    try {
      const { id, itemId } = await params;
      const meal = await nutritionService.getOwnedMeal(profileId, id);
      if (!meal) return NextResponse.json({ error: 'Meal not found' }, { status: 404 });
      return NextResponse.json(await nutritionService.removeMealFood(id, itemId));
    } catch (error) {
      const { body, status } = nutritionErrorResponse(error, 'Failed to remove meal item');
      return NextResponse.json(body, { status });
    }
  });
}
