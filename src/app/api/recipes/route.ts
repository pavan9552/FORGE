import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import {
  nutritionService, readJsonObject, optString, optNumber, parseRecipeFoods, nutritionErrorResponse, NutritionError,
} from '@/lib/services/nutrition';

export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const { searchParams } = new URL(request.url);
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!, 10) : undefined;
    const offset = searchParams.get('offset') ? parseInt(searchParams.get('offset')!, 10) : undefined;
    if ((limit !== undefined && !(limit >= 0)) || (offset !== undefined && !(offset >= 0))) {
      return NextResponse.json({ error: 'limit/offset must be non-negative integers' }, { status: 400 });
    }
    const recipes = await nutritionService.getRecipes(profileId, { take: limit, skip: offset });
    return NextResponse.json(recipes);
  });
}

export async function POST(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    try {
      const body = await readJsonObject(request);
      const name = optString(body, 'name', 200);
      if (!name) throw new NutritionError('name is required', 400);
      const foods = await parseRecipeFoods(profileId, body.foods);
      if (foods.length === 0) throw new NutritionError('at least one ingredient is required', 400);

      const recipe = await nutritionService.createRecipe(profileId, {
        profileId,
        name,
        description: optString(body, 'description', 2000) || null,
        instructions: optString(body, 'instructions', 10000) || null,
        servings: Math.max(1, optNumber(body, 'servings', { int: true }) ?? 1),
        prepTime: optNumber(body, 'prepTime', { int: true }) ?? null,
        cookTime: optNumber(body, 'cookTime', { int: true }) ?? null,
        imageUrl: optString(body, 'imageUrl', 2000) || null,
        isPublic: body.isPublic === true,
        foods: { create: foods },
      });
      return NextResponse.json(recipe, { status: 201 });
    } catch (error) {
      const { body, status } = nutritionErrorResponse(error, 'Failed to create recipe');
      return NextResponse.json(body, { status });
    }
  });
}
