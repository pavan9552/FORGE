import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { nutritionService, readJsonObject, nutritionErrorResponse, NutritionError } from '@/lib/services/nutrition';

export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    return NextResponse.json(await nutritionService.getFavorites(profileId));
  });
}

export async function POST(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    try {
      const body = await readJsonObject(request);
      if (typeof body.foodId !== 'string' || !body.foodId) throw new NutritionError('foodId is required', 400);
      const food = await nutritionService.getVisibleFood(profileId, body.foodId);
      if (!food) throw new NutritionError('Food not found', 404);
      const favorite = await nutritionService.addFavorite(profileId, food.id);
      return NextResponse.json(favorite, { status: 201 });
    } catch (error) {
      const { body, status } = nutritionErrorResponse(error, 'Failed to add favorite');
      return NextResponse.json(body, { status });
    }
  });
}
