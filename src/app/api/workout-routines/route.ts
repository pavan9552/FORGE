import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { workoutRoutineService, ServiceError, validate, ROUTINE_TYPES } from '@/lib/services/workout-routine';

function errorResponse(error: unknown) {
  if (error instanceof ServiceError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  throw error;
}

export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const { searchParams } = new URL(request.url);
    const template = searchParams.get('template');

    const routines = await workoutRoutineService.getAll(profileId, {
      where: template === 'true' ? { isTemplate: true } : undefined,
    });
    return NextResponse.json(routines);
  });
}

export async function POST(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    try {
      const body = await validate.json(request);
      const exercises = validate.routineExercises(body.exercises) ?? [];
      if (exercises.some(e => e.id)) throw new ServiceError('New routines cannot reference existing routine exercises', 400);

      const routine = await workoutRoutineService.create(profileId, {
        name: validate.reqString(body.name, 'Name', 120),
        description: validate.optString(body.description, 'Description', 2000) ?? null,
        type: body.type === undefined ? 'custom' : validate.oneOf(body.type, 'type', ROUTINE_TYPES),
        isTemplate: validate.optBool(body.isTemplate, 'isTemplate') ?? false,
        exercises,
      });

      return NextResponse.json(routine, { status: 201 });
    } catch (error) {
      return errorResponse(error);
    }
  });
}
