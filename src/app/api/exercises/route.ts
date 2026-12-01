import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { prisma } from '@/lib/prisma';
import { ServiceError, validate } from '@/lib/services/workout-routine';
import { parseExerciseFields } from './validation';
import type { Prisma } from '@prisma/client';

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
      const category = searchParams.get('category')?.toLowerCase() || undefined;
      const search = searchParams.get('search') || undefined;
      const limit = validate.queryInt(searchParams.get('limit'), 'limit', { min: 1, max: 1000 });

      const where: Prisma.ExerciseWhereInput = {
        OR: [{ profileId: null }, { profileId }],
        ...(category ? { category } : {}),
        ...(search ? { name: { contains: search, mode: 'insensitive' } } : {}),
      };

      const exercises = await prisma.exercise.findMany({
        where,
        take: limit,
        orderBy: [{ isCustom: 'asc' }, { category: 'asc' }, { name: 'asc' }],
        include: {
          exerciseConfigs: { where: { profileId } },
          _count: {
            select: {
              workoutRoutineExercises: { where: { routine: { profileId } } },
              workoutSessionExercises: { where: { session: { profileId } } },
            },
          },
        },
      });
      return NextResponse.json(exercises);
    } catch (error) {
      return errorResponse(error);
    }
  });
}

/** Create a custom exercise owned by the active profile. */
export async function POST(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    try {
      const body = await validate.json(request);
      const fields = parseExerciseFields(body, { partial: false });
      const exercise = await prisma.exercise.create({
        data: {
          name: fields.name!,
          category: fields.category!,
          muscleGroup: fields.muscleGroup!,
          equipment: fields.equipment ?? null,
          instructions: fields.instructions ?? null,
          videoUrl: fields.videoUrl ?? null,
          isCustom: true,
          profileId,
        },
      });
      return NextResponse.json(exercise, { status: 201 });
    } catch (error) {
      return errorResponse(error);
    }
  });
}
