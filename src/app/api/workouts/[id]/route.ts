import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { workoutService } from '@/lib/services';
import { prisma } from '@/lib/prisma';
import { ServiceError, validate } from '@/lib/services/workout-routine';
import { parseWorkoutExercises, parseWorkoutFields } from '../validation';

type Params = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const workout = await workoutService.getById(id);
    if (!workout || workout.profileId !== profileId) {
      return NextResponse.json({ error: 'Workout not found' }, { status: 404 });
    }
    return NextResponse.json(workout);
  });
}

export async function PUT(request: NextRequest, { params }: Params) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    try {
      const workout = await prisma.workout.findUnique({ where: { id } });
      if (!workout || workout.profileId !== profileId) {
        return NextResponse.json({ error: 'Workout not found' }, { status: 404 });
      }

      const body = await validate.json(request);
      const fields = parseWorkoutFields(body);
      const exercises = await parseWorkoutExercises(body.exercises, profileId);

      await prisma.$transaction(async (tx) => {
        await tx.workout.update({ where: { id }, data: fields });
        if (exercises) {
          await tx.workoutExercise.deleteMany({ where: { workoutId: id } });
          await tx.workoutExercise.createMany({
            data: exercises.map(ex => ({ ...ex, workoutId: id })),
          });
        }
      });

      const updated = await workoutService.getById(id);
      return NextResponse.json(updated);
    } catch (error) {
      if (error instanceof ServiceError) {
        return NextResponse.json({ error: error.message }, { status: error.status });
      }
      throw error;
    }
  });
}

export async function DELETE(request: NextRequest, { params }: Params) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const workout = await prisma.workout.findUnique({ where: { id } });
    if (!workout || workout.profileId !== profileId) {
      return NextResponse.json({ error: 'Workout not found' }, { status: 404 });
    }

    await workoutService.delete(id);
    return NextResponse.json({ success: true });
  });
}
