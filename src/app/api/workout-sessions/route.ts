import { NextRequest, NextResponse } from 'next/server';
import { withProfile, DEFAULT_PROFILE_ID } from '@/lib/api-utils';
import { workoutSessionService } from '@/lib/services';

export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const { searchParams } = new URL(request.url);
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : undefined;
    const status = searchParams.get('status');
    const completed = searchParams.get('completed');

    const where: any = { profileId };
    if (status) where.status = status;
    if (completed !== null) where.completed = completed === 'true';

    const sessions = await workoutSessionService.getAll(profileId, { take: limit, where });
    return NextResponse.json(sessions);
  });
}

export async function POST(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    try {
      const body = await request.json();
      const { routineId, exercises, ...sessionData } = body;

      let session;
      if (routineId) {
        const result = await workoutSessionService.startFromRoutine(profileId, routineId);
        session = result.session;
      } else {
        session = await workoutSessionService.create(profileId, {
          ...sessionData,
          exercises: exercises?.map((ex: any, index: number) => ({
            order: ex.order ?? index + 1,
            exerciseId: ex.exerciseId,
            notes: ex.notes,
            sets: ex.sets?.map((s: any) => ({
              setNumber: s.setNumber,
              weight: s.weight,
              reps: s.reps,
              rir: s.rir,
              rpe: s.rpe,
              isWarmup: s.isWarmup ?? false,
              notes: s.notes,
            })) ?? [],
          })) ?? [],
        });
      }

      return NextResponse.json(session, { status: 201 });
    } catch (error) {
      console.error('Error creating session:', error);
      return NextResponse.json({ error: 'Failed to create session' }, { status: 500 });
    }
  });
}