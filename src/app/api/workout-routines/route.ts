import { NextRequest, NextResponse } from 'next/server';
import { withProfile, DEFAULT_PROFILE_ID } from '@/lib/api-utils';
import { workoutRoutineService } from '@/lib/services';

export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const { searchParams } = new URL(request.url);
    const template = searchParams.get('template');

    const where: any = { profileId };
    if (template === 'true') where.isTemplate = true;

    const routines = await workoutRoutineService.getAll(profileId, { where });
    return NextResponse.json(routines);
  });
}

export async function POST(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    try {
      const body = await request.json();
      const { exercises, ...routineData } = body;

      const routine = await workoutRoutineService.create(profileId, {
        ...routineData,
        exercises: exercises?.map((ex: any, index: number) => ({
          order: ex.order ?? index + 1,
          sets: ex.sets,
          reps: ex.reps,
          restTime: ex.restTime,
          rpe: ex.rpe,
          notes: ex.notes,
          exerciseId: ex.exerciseId,
        })) ?? [],
      });

      return NextResponse.json(routine, { status: 201 });
    } catch (error) {
      console.error('Error creating routine:', error);
      return NextResponse.json({ error: 'Failed to create routine' }, { status: 500 });
    }
  });
}