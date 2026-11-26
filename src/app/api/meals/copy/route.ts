import { NextRequest, NextResponse } from 'next/server';
import { withUser } from '@/lib/api-utils';
import { nutritionService } from '@/lib/services';

export async function POST(request: NextRequest) {
  return withUser(request, async (userId) => {
    try {
      const body = await request.json();
      const { sourceDate, targetDate, mealIds } = body;

      if (!sourceDate || !targetDate) {
        return NextResponse.json({ error: 'sourceDate and targetDate are required' }, { status: 400 });
      }

      const meals = await nutritionService.copyMealFromDate(
        userId,
        new Date(sourceDate),
        new Date(targetDate),
        mealIds
      );

      return NextResponse.json(meals, { status: 201 });
    } catch (error) {
      console.error('Error copying meals:', error);
      return NextResponse.json({ error: 'Failed to copy meals' }, { status: 500 });
    }
  });
}