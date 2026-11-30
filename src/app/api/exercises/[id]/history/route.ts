import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { prisma } from '@/lib/prisma';
import { COMPLETED_SESSION_WHERE } from '@/lib/services/workout-routine';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    try {
      const { id: exerciseId } = await params;

      // Get completed workout sessions that include this exercise
      const sessions = await prisma.workoutSession.findMany({
        where: {
          profileId,
          ...COMPLETED_SESSION_WHERE,
          exercises: {
            some: {
              exerciseId,
            },
          },
        },
        include: {
          exercises: {
            where: { exerciseId },
            include: {
              sets: {
                orderBy: { setNumber: 'asc' },
              },
            },
          },
        },
        orderBy: { date: 'desc' },
        take: 20,
      });

      const history = sessions.map((session) => {
        // A session can contain the exercise more than once; merge its sets.
        const allSets = session.exercises.flatMap((e) => e.sets);
        const workingSets = allSets.filter((s) => !s.isWarmup && s.completed);
        const volume = workingSets.reduce((sum, s) => sum + s.weight * s.reps, 0);

        const startedAt = session.startTime || session.date;
        const endedAt = session.endTime;

        return {
          sessionId: session.id,
          sessionName: session.name,
          date: session.date.toISOString(),
          sets: allSets.map((s) => ({
            setNumber: s.setNumber,
            weight: s.weight,
            reps: s.reps,
            rir: s.rir,
            rpe: s.rpe,
            isWarmup: s.isWarmup,
            completed: s.completed,
          })),
          volume,
          duration: endedAt ? Math.round((endedAt.getTime() - startedAt.getTime()) / 60000) : session.duration,
        };
      });

      return NextResponse.json(history);
    } catch (error) {
      console.error('Error fetching exercise history:', error);
      return NextResponse.json(
        { error: 'Failed to fetch exercise history' },
        { status: 500 }
      );
    }
  });
}