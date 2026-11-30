import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { nutritionService, readJsonObject, nutritionErrorResponse, NutritionError } from '@/lib/services/nutrition';
import { parseDayKey } from '@/lib/services/nutrition';

/** Copy the profile's meals from one local day to another: { sourceDate, targetDate, mealIds? }. */
export async function POST(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    try {
      const body = await readJsonObject(request);
      const sourceDate = parseDayKey(body.sourceDate);
      const targetDate = parseDayKey(body.targetDate);
      if (!sourceDate || !targetDate) {
        throw new NutritionError('sourceDate and targetDate (yyyy-mm-dd) are required', 400);
      }
      let mealIds: string[] | undefined;
      if (body.mealIds !== undefined) {
        if (!Array.isArray(body.mealIds) || !body.mealIds.every(x => typeof x === 'string')) {
          throw new NutritionError('mealIds must be an array of strings', 400);
        }
        mealIds = body.mealIds as string[];
      }
      // copyMealFromDate only reads source meals with this profileId, so foreign ids are ignored.
      const meals = await nutritionService.copyMealFromDate(profileId, sourceDate, targetDate, mealIds);
      return NextResponse.json(meals, { status: 201 });
    } catch (error) {
      const { body, status } = nutritionErrorResponse(error, 'Failed to copy meals');
      return NextResponse.json(body, { status });
    }
  });
}
