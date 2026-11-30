import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { workoutSessionService, COMPLETED_SESSION_WHERE } from '@/lib/services/workout-routine';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const session = await workoutSessionService.getOwned(id, profileId);
    if (!session) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    // Get previous performance for each exercise in this session
    // Most recent earlier completed performance of each exercise (any routine).
    const exerciseIds = session.exercises.map((e) => e.exerciseId);

    const previousSessions = await prisma.workoutSession.findMany({
      where: {
        profileId,
        ...COMPLETED_SESSION_WHERE,
        id: { not: id },
        date: { lt: session.date },
        exercises: { some: { exerciseId: { in: exerciseIds } } },
      },
      orderBy: { date: 'desc' },
      take: 30,
      include: {
        exercises: {
          where: { exerciseId: { in: exerciseIds } },
          include: {
            exercise: true,
            sets: { orderBy: { setNumber: 'asc' } },
          },
        },
      },
    });

    // Format as array of previous performances per exercise
    const performanceMap = new Map();
    previousSessions.forEach(ps => {
      ps.exercises.forEach((ex: any) => {
        if (!performanceMap.has(ex.exerciseId)) {
          performanceMap.set(ex.exerciseId, {
            exerciseId: ex.exerciseId,
            exercise: ex.exercise,
            sets: ex.sets,
            date: ps.date,
          });
        }
      });
    });

    return NextResponse.json(Array.from(performanceMap.values()));
  });
}