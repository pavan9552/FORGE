import { NextRequest, NextResponse } from 'next/server';
import { withUser, DEFAULT_USER_ID } from '@/lib/api-utils';
import { exerciseService } from '@/lib/services';

export async function GET(request: NextRequest) {
  return withUser(request, async (userId) => {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q') ?? '';
    const category = searchParams.get('category');
    const equipment = searchParams.get('equipment');
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 20;

    const exercises = await exerciseService.search(userId, query, { category: category ?? undefined, equipment: equipment ?? undefined, limit });
    return NextResponse.json(exercises);
  });
}