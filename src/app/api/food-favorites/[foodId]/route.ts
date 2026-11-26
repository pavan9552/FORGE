import { NextRequest, NextResponse } from 'next/server';
import { withUser } from '@/lib/api-utils';
import { nutritionService } from '@/lib/services';

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ foodId: string }> }
) {
  return withUser(request, async (userId) => {
    try {
      const { foodId } = await params;
      await nutritionService.removeFavorite(userId, foodId);
      return NextResponse.json({ success: true });
    } catch (error) {
      console.error('Error removing favorite:', error);
      return NextResponse.json({ error: 'Failed to remove favorite' }, { status: 500 });
    }
  });
}