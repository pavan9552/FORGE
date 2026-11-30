import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { workoutService } from '@/lib/services';
import { prisma } from '@/lib/prisma';
import { ServiceError, validate } from '@/lib/services/workout-routine';
import { parseWorkoutExercises, parseWorkoutFields } from './validation';

function errorResponse(error: unknown) {
  if (error instanceof ServiceError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  throw error;
}

export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    try {
      const { searchParams } = new URL(request.url);
      const limit = validate.queryInt(searchParams.get('limit'), 'limit', { min: 1, max: 500 });
      const completed = searchParams.get('completed');

      const where = completed !== null ? { completed: completed === 'true' } : undefined;
      const workouts = await workoutService.getAll(profileId, { take: limit, where });
      return NextResponse.json(workouts);
    } catch (error) {
      return errorResponse(error);
    }
  });
}

export async function POST(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    try {
      const body = await validate.json(request);
      const fields = parseWorkoutFields(body);
      if (!fields.name) throw new ServiceError('Name is required', 400);
      const exercises = (await parseWorkoutExercises(body.exercises, profileId)) ?? [];

      const workout = await prisma.workout.create({
        data: {
          ...fields,
          name: fields.name,
          profileId,
          exercises: { create: exercises },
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
      return errorResponse(error);
    }
  });
}
