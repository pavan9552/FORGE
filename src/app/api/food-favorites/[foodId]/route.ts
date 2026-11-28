import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { nutritionService } from '@/lib/services';

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ foodId: string }> }
) {
  return withProfile(request, async (profileId) => {
    try {
      const { foodId } = await params;
      await nutritionService.removeFavorite(profileId, foodId);
      return NextResponse.json({ success: true });
    } catch (error) {
      console.error('Error removing favorite:', error);
      return NextResponse.json({ error: 'Failed to remove favorite' }, { status: 500 });
    }
  });
}