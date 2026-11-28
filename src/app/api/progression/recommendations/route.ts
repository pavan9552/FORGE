import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { analyzeProgression, getAllExerciseProgressions } from '@/lib/services/progression';

export async function GET(request: NextRequest) {
  // Force dynamic by accessing request.url
  request.url;
  return withProfile(request, async (profileId) => {
    try {
      const { searchParams } = new URL(request.url);
      const exerciseId = searchParams.get('exerciseId');
      const all = searchParams.get('all') === 'true';
      const lookbackSessions = parseInt(searchParams.get('lookback') || '10', 10);

      if (exerciseId) {
        const analysis = await analyzeProgression({
          exerciseId,
          profileId,
          lookbackSessions,
        });
        return NextResponse.json(analysis);
      }

      if (all) {
        const exerciseIds = searchParams.get('exerciseIds')?.split(',').filter(Boolean);
        const analyses = await getAllExerciseProgressions(profileId, {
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