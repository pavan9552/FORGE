import { NextRequest, NextResponse } from 'next/server';
import { withUser } from '@/lib/api-utils';
import { analyzeProgression, getAllExerciseProgressions } from '@/lib/services/progression';
import { headers } from 'next/headers';

export async function GET(request: NextRequest) {
  return withUser(request, async (userId) => {
    // Force dynamic by reading headers
    headers();
    try {
      const { searchParams } = new URL(request.url);
      const exerciseId = searchParams.get('exerciseId');
      const all = searchParams.get('all') === 'true';
      const lookbackSessions = parseInt(searchParams.get('lookback') || '10', 10);

      if (exerciseId) {
        const analysis = await analyzeProgression({
          exerciseId,
          userId,
          lookbackSessions,
        });
        return NextResponse.json(analysis);
      }

      if (all) {
        const exerciseIds = searchParams.get('exerciseIds')?.split(',').filter(Boolean);
        const analyses = await getAllExerciseProgressions(userId, {
          exerciseIds: exerciseIds || undefined,
          lookbackSessions,
        });
        return NextResponse.json(analyses);
      }

      return NextResponse.json(
        { error: 'exerciseId or all=true required' },
        { status: 400 }
      );
    } catch (error) {
      console.error('Error fetching progression recommendations:', error);
      return NextResponse.json(
        { error: 'Failed to fetch progression recommendations' },
        { status: 500 }
      );
    }
  });
}