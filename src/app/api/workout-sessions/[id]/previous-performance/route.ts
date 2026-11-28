import { NextRequest, NextResponse } from 'next/server';
import { withProfile, DEFAULT_PROFILE_ID } from '@/lib/api-utils';
import { workoutSessionService } from '@/lib/services';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const session = await workoutSessionService.getById(id);
    if (!session || session.profileId !== profileId) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    // Get previous performance for each exercise in this session
    const exerciseIds = session.exercises.map((e: any) => e.exerciseId);
    const routineId = session.routineId;

    const previousSessions = await prisma.workoutSession.findMany({
      where: {
        profileId,
        completed: true,
        id: { not: id },
        ...(routineId ? { routineId } : {}),
        exercises: { some: { exerciseId: { in: exerciseIds } } },
      },
      orderBy: { date: 'desc' },
      take: 5,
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