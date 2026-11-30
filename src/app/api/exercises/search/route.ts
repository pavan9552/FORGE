import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { exerciseService } from '@/lib/services';
import { ServiceError, validate } from '@/lib/services/workout-routine';

export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const { searchParams } = new URL(request.url);
    const query = (searchParams.get('q') ?? '').trim();
    const category = searchParams.get('category')?.toLowerCase() || undefined;
    const equipment = searchParams.get('equipment')?.toLowerCase() || undefined;
    let limit: number;
    try {
      limit = validate.queryInt(searchParams.get('limit'), 'limit', { min: 1, max: 500, fallback: 20 })!;
    } catch (error) {
      if (error instanceof ServiceError) return NextResponse.json({ error: error.message }, { status: error.status });
      throw error;
    }

    const exercises = await exerciseService.search(profileId, query, { category, equipment, limit });
    return NextResponse.json(exercises);
  });
}