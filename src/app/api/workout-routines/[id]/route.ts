import { NextRequest, NextResponse } from 'next/server';
import { withProfile, DEFAULT_PROFILE_ID } from '@/lib/api-utils';
import { workoutRoutineService } from '@/lib/services';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const routine = await workoutRoutineService.getById(id);
    if (!routine || routine.profileId !== profileId) {
      return NextResponse.json({ error: 'Routine not found' }, { status: 404 });
    }
    return NextResponse.json(routine);
  });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const routine = await workoutRoutineService.getById(id);
    if (!routine || routine.profileId !== profileId) {
      return NextResponse.json({ error: 'Routine not found' }, { status: 404 });
    }

    try {
      const body = await request.json();
      const { exercises, ...routineData } = body;

      const updated = await workoutRoutineService.update(id, {
        ...routineData,
        exercises: exercises?.map((ex: any) => ({
          id: ex.id,
          exerciseId: ex.exerciseId,
          order: ex.order,
          sets: ex.sets,
          reps: ex.reps,
          restTime: ex.restTime,
          rpe: ex.rpe,
          notes: ex.notes,
        })),
      });

      return NextResponse.json(updated);
    } catch (error) {
      console.error('Error updating routine:', error);
      return NextResponse.json({ error: 'Failed to update routine' }, { status: 500 });
    }
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const routine = await workoutRoutineService.getById(id);
    if (!routine || routine.profileId !== profileId) {
      return NextResponse.json({ error: 'Routine not found' }, { status: 404 });
    }

    await workoutRoutineService.delete(id);
    return NextResponse.json({ success: true });
  });
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const routine = await workoutRoutineService.getById(id);
    if (!routine || routine.profileId !== profileId) {
      return NextResponse.json({ error: 'Routine not found' }, { status: 404 });
    }

    try {
      const body = await request.json();
      const { name } = body;

      const duplicated = await workoutRoutineService.duplicate(id, profileId, name ?? `${routine.name} (Copy)`);
      return NextResponse.json(duplicated, { status: 201 });
    } catch (error) {
      console.error('Error duplicating routine:', error);
      return NextResponse.json({ error: 'Failed to duplicate routine' }, { status: 500 });
    }
  });
}