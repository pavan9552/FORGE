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
      const { date } = body;

      const meal = await nutritionService.duplicateMeal(userId, id, date ? new Date(date) : undefined);
      return NextResponse.json(meal, { status: 201 });
    } catch (error) {
      console.error('Error duplicating meal:', error);
      return NextResponse.json({ error: 'Failed to duplicate meal' }, { status: 500 });
    }
  });
}