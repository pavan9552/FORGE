import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { recordService } from '@/lib/services';
import { prisma } from '@/lib/prisma';
import { ServiceError, validate, RECORD_TYPES } from '@/lib/services/workout-routine';

export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const { searchParams } = new URL(request.url);
    const exerciseId = searchParams.get('exerciseId');

    const records = await recordService.getAll(profileId, exerciseId ?? undefined);
    return NextResponse.json(records);
  });
}

export async function POST(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    try {
      const body = await validate.json(request);
      const exerciseId = validate.id(body.exerciseId, 'exerciseId');
      const exercise = await prisma.exercise.findFirst({
        where: { id: exerciseId, OR: [{ profileId: null }, { profileId }] },
        select: { id: true },
      });
      if (!exercise) throw new ServiceError('Exercise not found', 400);

      let workoutId: string | null = null;
      if (body.workoutId !== undefined && body.workoutId !== null) {
        workoutId = validate.id(body.workoutId, 'workoutId');
        const workout = await prisma.workout.findUnique({ where: { id: workoutId }, select: { profileId: true } });
        if (!workout || workout.profileId !== profileId) throw new ServiceError('Workout not found', 400);
      }

      const record = await recordService.create(profileId, {
        profileId,
        exerciseId,
        workoutId,
        type: validate.oneOf(body.type, 'type', RECORD_TYPES),
        value: validate.num(body.value, 'value', { min: 0, max: 1e6 }) ?? (() => { throw new ServiceError('value is required', 400); })(),
        unit: validate.reqString(body.unit, 'unit', 20),
        date: validate.optDate(body.date, 'date'),
        notes: validate.optString(body.notes, 'notes', 1000) ?? null,
      });
      return NextResponse.json(record, { status: 201 });
    } catch (error) {
      if (error instanceof ServiceError) {
        return NextResponse.json({ error: error.message }, { status: error.status });
      }
      throw error;
    }
  });
}
