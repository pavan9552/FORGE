import { NextRequest, NextResponse } from 'next/server';
import { withProfile, DEFAULT_PROFILE_ID } from '@/lib/api-utils';
import { workoutService } from '@/lib/services';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const { searchParams } = new URL(request.url);
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : undefined;
    const completed = searchParams.get('completed');

    const where: any = { profileId };
    if (completed !== null) where.completed = completed === 'true';

    const workouts = await workoutService.getAll(profileId, { take: limit, where });
    return NextResponse.json(workouts);
  });
}

export async function POST(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    try {
      const body = await request.json();
      const { exercises, ...workoutData } = body;

      const workout = await prisma.workout.create({
        data: {
          ...workoutData,
          profileId,
          exercises: {
            create: exercises?.map((ex: any, index: number) => ({
              order: ex.order ?? index + 1,
              sets: ex.sets,
              reps: ex.reps,
              weight: ex.weight,
              restTime: ex.restTime,
              rir: ex.rir,
              rpe: ex.rpe,
              notes: ex.notes,
              exerciseId: ex.exerciseId,
            })) ?? [],
          },
        },
        include: {
          exercises: {
            include: { exercise: true },
            orderBy: { order: 'asc' },
          },
        },
      });

      return NextResponse.json(workout, { status: 201 });
    } catch (error) {
      console.error('Error creating workout:', error);
      return NextResponse.json({ error: 'Failed to create workout' }, { status: 500 });
    }
  });
}