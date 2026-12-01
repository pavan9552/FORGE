import { NextRequest, NextResponse } from 'next/server';
import { unstable_rethrow } from 'next/navigation';
import { withProfile } from '@/lib/api-utils';
import { prisma } from '@/lib/prisma';
import { analyzeProgression, getAllExerciseProgressions } from '@/lib/services/progression';
import { ServiceError, validate } from '@/lib/services/workout-routine';

export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    try {
      const { searchParams } = new URL(request.url);
      const exerciseId = searchParams.get('exerciseId');
      const all = searchParams.get('all') === 'true';
      const lookbackSessions = validate.queryInt(searchParams.get('lookback'), 'lookback', { min: 1, max: 100, fallback: 10 })!;

      if (exerciseId) {
        const exercise = await prisma.exercise.findFirst({
          where: { id: exerciseId, OR: [{ profileId: null }, { profileId }] },
          select: { id: true },
        });
        if (!exercise) {
          return NextResponse.json({ error: 'Exercise not found' }, { status: 404 });
        }
        const analysis = await analyzeProgression({ exerciseId, profileId, lookbackSessions });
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

      return NextResponse.json({ error: 'exerciseId or all=true required' }, { status: 400 });
    } catch (error) {
      unstable_rethrow(error);
      if (error instanceof ServiceError) {
        return NextResponse.json({ error: error.message }, { status: error.status });
      }
      console.error('Error fetching progression recommendations:', error);
      return NextResponse.json({ error: 'Failed to fetch progression recommendations' }, { status: 500 });
    }
  });
}
