import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { workoutRoutineService, ServiceError, validate, ROUTINE_TYPES, type RoutineInput } from '@/lib/services/workout-routine';

type Params = { params: Promise<{ id: string }> };

function errorResponse(error: unknown) {
  if (error instanceof ServiceError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  throw error;
}

async function getOwnedRoutine(id: string, profileId: string) {
  const routine = await workoutRoutineService.getById(id);
  if (!routine || routine.profileId !== profileId) return null;
  return routine;
}

export async function GET(request: NextRequest, { params }: Params) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const routine = await getOwnedRoutine(id, profileId);
    if (!routine) {
      return NextResponse.json({ error: 'Routine not found' }, { status: 404 });
    }
    return NextResponse.json(routine);
  });
}

/** Update name/description/type/isTemplate and optionally replace the exercise list (order = array order). */
export async function PUT(request: NextRequest, { params }: Params) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    try {
      const routine = await getOwnedRoutine(id, profileId);
      if (!routine) {
        return NextResponse.json({ error: 'Routine not found' }, { status: 404 });
      }

      const body = await validate.json(request);
      const data: RoutineInput = {};
      if (body.name !== undefined) data.name = validate.reqString(body.name, 'Name', 120);
      const description = validate.optString(body.description, 'Description', 2000);
      if (description !== undefined) data.description = description;
      if (body.type !== undefined) data.type = validate.oneOf(body.type, 'type', ROUTINE_TYPES);
      const isTemplate = validate.optBool(body.isTemplate, 'isTemplate');
      if (isTemplate !== undefined) data.isTemplate = isTemplate;
      const exercises = validate.routineExercises(body.exercises);
      if (exercises !== undefined) data.exercises = exercises;

      const updated = await workoutRoutineService.update(id, profileId, data);
      return NextResponse.json(updated);
    } catch (error) {
      return errorResponse(error);
    }
  });
}

export async function DELETE(request: NextRequest, { params }: Params) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const routine = await getOwnedRoutine(id, profileId);
    if (!routine) {
      return NextResponse.json({ error: 'Routine not found' }, { status: 404 });
    }

    await workoutRoutineService.delete(id);
    return NextResponse.json({ success: true });
  });
}

/** Duplicate: { name? } */
export async function POST(request: NextRequest, { params }: Params) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    try {
      const routine = await getOwnedRoutine(id, profileId);
      if (!routine) {
        return NextResponse.json({ error: 'Routine not found' }, { status: 404 });
      }
      const body = await validate.json(request).catch(() => ({} as Record<string, unknown>));
      const name = body.name === undefined ? `${routine.name} (Copy)` : validate.reqString(body.name, 'Name', 120);

      const duplicated = await workoutRoutineService.duplicate(id, profileId, name);
      return NextResponse.json(duplicated, { status: 201 });
    } catch (error) {
      return errorResponse(error);
    }
  });
}
