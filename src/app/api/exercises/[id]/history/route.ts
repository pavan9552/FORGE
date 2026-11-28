import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { prisma } from '@/lib/prisma';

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
          status: 'completed',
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

      const history = sessions.map((session: any) => {
        const exercise = session.exercises[0];
        const workingSets = exercise.sets.filter((s: any) => !s.isWarmup);
        const volume = workingSets.reduce((sum: number, s: any) => sum + s.weight * s.reps, 0);

        const startedAt = session.startTime || session.date;
        const endedAt = session.endTime;

        return {
          date: session.date.toISOString(),
          sets: exercise.sets.map((s: any) => ({
            setNumber: s.setNumber,
            weight: s.weight,
            reps: s.reps,
            rir: s.rir,
            rpe: s.rpe,
            isWarmup: s.isWarmup,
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