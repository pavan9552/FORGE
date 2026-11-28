import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { nutritionService } from '@/lib/services';

export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const { searchParams } = new URL(request.url);
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : undefined;
    const offset = searchParams.get('offset') ? parseInt(searchParams.get('offset')!) : undefined;

    const recipes = await nutritionService.getRecipes(profileId, { take: limit, skip: offset });
    return NextResponse.json(recipes);
  });
}

export async function POST(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    try {
      const body = await request.json();
      const { name, description, instructions, servings, prepTime, cookTime, foods, imageUrl, isPublic } = body;

      if (!name || !foods || !Array.isArray(foods)) {
        return NextResponse.json({ error: 'name and foods array are required' }, { status: 400 });
      }

      const recipe = await nutritionService.createRecipe(profileId, {
        profileId,
        name,
        description,
        instructions,
        servings: servings ?? 1,
        prepTime,
        cookTime,
        imageUrl,
        isPublic: isPublic ?? false,
        foods: {
          create: foods.map((f: any, idx: number) => ({
            foodId: f.foodId,
            amount: f.amount,
            unit: f.unit,
            order: idx,
          })),
        },
      });

      return NextResponse.json(recipe, { status: 201 });
    } catch (error) {
      console.error('Error creating recipe:', error);
      return NextResponse.json({ error: 'Failed to create recipe' }, { status: 500 });
    }
  });
}