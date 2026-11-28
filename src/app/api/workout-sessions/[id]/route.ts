import { NextRequest, NextResponse } from 'next/server';
import { withProfile, DEFAULT_PROFILE_ID } from '@/lib/api-utils';
import { workoutSessionService } from '@/lib/services';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const session = await workoutSessionService.getById(id);
    if (!session || session.profileId !== profileId) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }
    return NextResponse.json(session);
  });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const session = await workoutSessionService.getById(id);
    if (!session || session.profileId !== profileId) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    try {
      const body = await request.json();
      const { action, ...data } = body;

      let result;
      switch (action) {
        case 'complete':
          result = await workoutSessionService.complete(id);
          break;
        case 'pause':
          result = await workoutSessionService.pause(id);
          break;
        case 'resume':
          result = await workoutSessionService.resume(id);
          break;
        case 'recover':
          result = await workoutSessionService.recover(id);
          break;
        case 'addExercise':
          result = await workoutSessionService.addExercise(id, data.exerciseId, data.order, data.sets);
          break;
        case 'removeExercise':
          await workoutSessionService.removeExercise(id, data.exerciseId);
          result = await workoutSessionService.getById(id);
          break;
        case 'reorderExercises':
          await workoutSessionService.reorderExercises(id, data.exerciseOrders);
          result = await workoutSessionService.getById(id);
          break;
        default:
          result = await workoutSessionService.update(id, data);
      }

      return NextResponse.json(result);
    } catch (error) {
      console.error('Error updating session:', error);
      return NextResponse.json({ error: 'Failed to update session' }, { status: 500 });
    }
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const session = await workoutSessionService.getById(id);
    if (!session || session.profileId !== profileId) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    await workoutSessionService.delete(id);
    return NextResponse.json({ success: true });
  });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const session = await workoutSessionService.getById(id);
    if (!session || session.profileId !== profileId) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    try {
      const body = await request.json();
      const { sessionExerciseId, setNumber, ...setData } = body;

      if (sessionExerciseId && setNumber) {
        const result = await workoutSessionService.updateSet(sessionExerciseId, setNumber, setData);
        return NextResponse.json(result);
      }

      return NextResponse.json({ error: 'sessionExerciseId and setNumber required' }, { status: 400 });
    } catch (error) {
      console.error('Error updating set:', error);
      return NextResponse.json({ error: 'Failed to update set' }, { status: 500 });
    }
  });
}