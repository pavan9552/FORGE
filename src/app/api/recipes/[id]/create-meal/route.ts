import { NextRequest, NextResponse } from 'next/server';
import { withUser } from '@/lib/api-utils';
import { nutritionService } from '@/lib/services';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withUser(request, async (userId) => {
    try {
      const { id } = await params;
      const body = await request.json();
      const { date, servings } = body;

      if (!date) {
        return NextResponse.json({ error: 'date is required' }, { status: 400 });
      }

      const meal = await nutritionService.createMealFromRecipe(
        userId,
        id,
        new Date(date),
        servings ?? 1
      );

      return NextResponse.json(meal, { status: 201 });
    } catch (error) {
      console.error('Error creating meal from recipe:', error);
      return NextResponse.json({ error: 'Failed to create meal from recipe' }, { status: 500 });
    }
  });
}