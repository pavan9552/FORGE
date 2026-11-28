import { NextRequest, NextResponse } from 'next/server';
import { withProfile, DEFAULT_PROFILE_ID } from '@/lib/api-utils';
import { exerciseService } from '@/lib/services';

export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q') ?? '';
    const category = searchParams.get('category');
    const equipment = searchParams.get('equipment');
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 20;

    const exercises = await exerciseService.search(profileId, query, { category: category ?? undefined, equipment: equipment ?? undefined, limit });
    return NextResponse.json(exercises);
  });
}