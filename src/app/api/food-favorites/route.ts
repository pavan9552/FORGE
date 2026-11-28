import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { nutritionService } from '@/lib/services';

export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const favorites = await nutritionService.getFavorites(profileId);
    return NextResponse.json(favorites);
  });
}

export async function POST(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    try {
      const body = await request.json();
      const { foodId } = body;
      if (!foodId) {
        return NextResponse.json({ error: 'foodId is required' }, { status: 400 });
      }
      const favorite = await nutritionService.addFavorite(profileId, foodId);
      return NextResponse.json(favorite, { status: 201 });
    } catch (error) {
      console.error('Error adding favorite:', error);
      return NextResponse.json({ error: 'Failed to add favorite' }, { status: 500 });
    }
  });
}