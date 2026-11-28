import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { nutritionService } from '@/lib/services';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    try {
      const { id } = await params;
      const recipe = await nutritionService.getRecipeById(id);
      if (!recipe || recipe.profileId !== profileId) {
        return NextResponse.json({ error: 'Recipe not found' }, { status: 404 });
      }
      return NextResponse.json(recipe);
    } catch (error) {
      console.error('Error fetching recipe:', error);
      return NextResponse.json({ error: 'Failed to fetch recipe' }, { status: 500 });
    }
  });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    try {
      const { id } = await params;
      const body = await request.json();
      const { name, description, instructions, servings, prepTime, cookTime, foods, imageUrl, isPublic } = body;

      // Verify ownership
      const existing = await nutritionService.getRecipeById(id);
      if (!existing || existing.profileId !== profileId) {
        return NextResponse.json({ error: 'Recipe not found' }, { status: 404 });
      }

      const recipe = await nutritionService.updateRecipe(id, {
        name,
        description,
        instructions,
        servings,
        prepTime,
        cookTime,
        imageUrl,
        isPublic,
        ...(foods && {
          foods: {
            deleteMany: {},
            create: foods.map((f: any, idx: number) => ({
              foodId: f.foodId,
              amount: f.amount,
              unit: f.unit,
              order: idx,
            })),
          },
        }),
      });

      return NextResponse.json(recipe);
    } catch (error) {
      console.error('Error updating recipe:', error);
      return NextResponse.json({ error: 'Failed to update recipe' }, { status: 500 });
    }
  });
}

export async function DELETE(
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

      await nutritionService.deleteRecipe(id);
      return NextResponse.json({ success: true });
    } catch (error) {
      console.error('Error deleting recipe:', error);
      return NextResponse.json({ error: 'Failed to delete recipe' }, { status: 500 });
    }
  });
}