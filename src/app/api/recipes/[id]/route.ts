import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import {
  nutritionService, readJsonObject, optString, optNumber, parseRecipeFoods, nutritionErrorResponse, NutritionError,
} from '@/lib/services/nutrition';
import type { Prisma } from '@prisma/client';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const recipe = await nutritionService.getRecipeById(id);
    if (!recipe || recipe.profileId !== profileId) {
      return NextResponse.json({ error: 'Recipe not found' }, { status: 404 });
    }
    return NextResponse.json(recipe);
  });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    try {
      const { id } = await params;
      const existing = await nutritionService.getRecipeById(id);
      if (!existing || existing.profileId !== profileId) {
        return NextResponse.json({ error: 'Recipe not found' }, { status: 404 });
      }
      const body = await readJsonObject(request);
      const data: Prisma.RecipeUpdateInput = {};
      const name = optString(body, 'name', 200);
      if (name !== undefined) {
        if (!name) throw new NutritionError('name cannot be empty', 400);
        data.name = name;
      }
      const description = optString(body, 'description', 2000);
      if (description !== undefined) data.description = description || null;
      const instructions = optString(body, 'instructions', 10000);
      if (instructions !== undefined) data.instructions = instructions || null;
      const imageUrl = optString(body, 'imageUrl', 2000);
      if (imageUrl !== undefined) data.imageUrl = imageUrl || null;
      const servings = optNumber(body, 'servings', { int: true, positive: true });
      if (servings !== undefined) data.servings = Math.max(1, servings);
      const prepTime = optNumber(body, 'prepTime', { int: true });
      if (prepTime !== undefined) data.prepTime = prepTime;
      const cookTime = optNumber(body, 'cookTime', { int: true });
      if (cookTime !== undefined) data.cookTime = cookTime;
      if (typeof body.isPublic === 'boolean') data.isPublic = body.isPublic;
      if (body.foods !== undefined) {
        const foods = await parseRecipeFoods(profileId, body.foods);
        data.foods = { deleteMany: {}, create: foods };
      }
      return NextResponse.json(await nutritionService.updateRecipe(id, data));
    } catch (error) {
      const { body, status } = nutritionErrorResponse(error, 'Failed to update recipe');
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
    const existing = await nutritionService.getRecipeById(id);
    if (!existing || existing.profileId !== profileId) {
      return NextResponse.json({ error: 'Recipe not found' }, { status: 404 });
    }
    await nutritionService.deleteRecipe(id);
    return NextResponse.json({ success: true });
  });
}
