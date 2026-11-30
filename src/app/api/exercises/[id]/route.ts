import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { exerciseService } from '@/lib/services';
import { prisma } from '@/lib/prisma';
import { ServiceError, validate } from '@/lib/services/workout-routine';
import { parseExerciseFields } from '../validation';

type Params = { params: Promise<{ id: string }> };

/** Only custom exercises owned by the active profile may be edited or deleted. */
async function loadEditable(id: string, profileId: string) {
  const exercise = await prisma.exercise.findUnique({ where: { id } });
  if (!exercise || (exercise.profileId !== null && exercise.profileId !== profileId)) {
    return { response: NextResponse.json({ error: 'Exercise not found' }, { status: 404 }) };
  }
  if (!exercise.isCustom || exercise.profileId !== profileId) {
    return { response: NextResponse.json({ error: 'Built-in exercises cannot be modified' }, { status: 403 }) };
  }
  return { exercise };
}

export async function GET(request: NextRequest, { params }: Params) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const exercise = await exerciseService.getById(id, profileId);
    if (!exercise) {
      return NextResponse.json({ error: 'Exercise not found' }, { status: 404 });
    }
    return NextResponse.json({
      ...exercise,
      canEdit: exercise.isCustom && exercise.profileId === profileId,
    });
  });
}

export async function PUT(request: NextRequest, { params }: Params) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    try {
      const { response } = await loadEditable(id, profileId);
      if (response) return response;

      const body = await validate.json(request);
      const fields = parseExerciseFields(body, { partial: true });
      if (Object.keys(fields).length === 0) throw new ServiceError('Nothing to update', 400);

      const updated = await exerciseService.update(id, fields);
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
    const { response } = await loadEditable(id, profileId);
    if (response) return response;

    await exerciseService.delete(id);
    return NextResponse.json({ success: true });
  });
}
