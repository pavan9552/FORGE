import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { prisma } from '@/lib/prisma';
import { workoutSessionService, ServiceError, validate } from '@/lib/services/workout-routine';

type Params = { params: Promise<{ id: string }> };

function errorResponse(error: unknown) {
  if (error instanceof ServiceError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  throw error;
}

/**
 * Session with a per-exercise `restTime` (seconds) resolved from the routine
 * (if any), then the profile's exercise config, then 90s.
 */
async function loadSessionView(id: string, profileId: string) {
  const session = await workoutSessionService.getOwned(id, profileId);
  if (!session) return null;
  const configs = await prisma.exerciseConfig.findMany({
    where: { profileId, exerciseId: { in: session.exercises.map(e => e.exerciseId) } },
    select: { exerciseId: true, defaultRest: true },
  });
  return {
    ...session,
    exercises: session.exercises.map(ex => {
      const routineEx = session.routine?.exercises.find(r => r.exerciseId === ex.exerciseId);
      const config = configs.find(c => c.exerciseId === ex.exerciseId);
      return { ...ex, restTime: routineEx?.restTime ?? config?.defaultRest ?? 90 };
    }),
  };
}

export async function GET(request: NextRequest, { params }: Params) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const session = await loadSessionView(id, profileId);
    if (!session) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }
    return NextResponse.json(session);
  });
}

/**
 * Body: { action, ...args }. Every action returns the full, refreshed session
 * (the `complete` action also returns `newRecords`). Without an action only
 * name / description / notes may be updated.
 */
async function handleUpdate(request: NextRequest, { params }: Params) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    try {
      const session = await workoutSessionService.getOwned(id, profileId);
      if (!session) {
        return NextResponse.json({ error: 'Session not found' }, { status: 404 });
      }

      const body = await validate.json(request);
      const action = body.action;
      const sessionExerciseId = () => validate.id(body.sessionExerciseId, 'sessionExerciseId');
      const isCompleted = session.status === 'completed';
      let extra: Record<string, unknown> = {};

      switch (action) {
        case 'complete': {
          if (isCompleted) throw new ServiceError('Session is already completed', 409);
          const result = await workoutSessionService.complete(id);
          extra = { newRecords: result.newRecords };
          break;
        }
        case 'pause':
          await workoutSessionService.pause(id);
          break;
        case 'resume':
          await workoutSessionService.resume(id);
          break;
        case 'addExercise': {
          const exerciseId = validate.id(body.exerciseId, 'exerciseId');
          const order = validate.num(body.order, 'order', { min: 1, max: 100, integer: true }) ?? undefined;
          const sets = validate.num(body.sets, 'sets', { min: 1, max: 20, integer: true }) ?? undefined;
          await workoutSessionService.addExercise(id, profileId, exerciseId, order, sets);
          break;
        }
        case 'removeExercise':
          await workoutSessionService.removeExercise(id, sessionExerciseId());
          break;
        case 'swapExercise':
          await workoutSessionService.swapExercise(id, profileId, sessionExerciseId(), validate.id(body.exerciseId, 'exerciseId'));
          break;
        case 'reorderExercises': {
          let orderedIds: string[];
          if (Array.isArray(body.orderedIds)) {
            orderedIds = body.orderedIds.map((v: unknown) => validate.id(v, 'orderedIds item'));
          } else if (Array.isArray(body.exerciseOrders)) {
            // Legacy shape: [{ id, order }] — sorted by order.
            orderedIds = [...body.exerciseOrders]
              .map((o: { id?: unknown; order?: unknown } | null | undefined) => ({ id: validate.id(o?.id, 'exerciseOrders.id'), order: Number(o?.order) }))
              .sort((a, b) => a.order - b.order)
              .map(o => o.id);
          } else {
            throw new ServiceError('orderedIds (array of session exercise ids) is required', 400);
          }
          await workoutSessionService.reorderExercises(id, orderedIds);
          break;
        }
        case 'addSet':
          await workoutSessionService.addSet(id, sessionExerciseId());
          break;
        case 'removeSet': {
          const setNumber = validate.num(body.setNumber, 'setNumber', { min: 1, max: 1000, integer: true });
          if (setNumber == null) throw new ServiceError('setNumber is required', 400);
          await workoutSessionService.removeSet(id, sessionExerciseId(), setNumber);
          break;
        }
        case 'completeExercise': {
          const completed = validate.optBool(body.completed, 'completed') ?? true;
          await workoutSessionService.completeExercise(id, sessionExerciseId(), completed);
          break;
        }
        case 'updateExerciseNotes': {
          const notes = validate.optString(body.notes, 'Exercise notes', 2000);
          await workoutSessionService.updateExerciseNotes(id, sessionExerciseId(), notes ?? null);
          break;
        }
        case undefined:
        case null: {
          const data: { name?: string; description?: string | null; notes?: string | null } = {};
          if (body.name !== undefined) data.name = validate.reqString(body.name, 'Name', 120);
          const description = validate.optString(body.description, 'Description', 2000);
          const notes = validate.optString(body.notes, 'Notes', 5000);
          if (description !== undefined) data.description = description;
          if (notes !== undefined) data.notes = notes;
          if (Object.keys(data).length === 0) {
            throw new ServiceError('Nothing to update (allowed: name, description, notes)', 400);
          }
          await workoutSessionService.updateDetails(id, data);
          break;
        }
        default:
          throw new ServiceError(`Unknown action "${String(action)}"`, 400);
      }

      // Editing a finished session keeps it completed but its totals must follow the sets.
      if (isCompleted && ['addExercise', 'removeExercise', 'swapExercise', 'addSet', 'removeSet'].includes(String(action))) {
        await workoutSessionService.refreshTotals(id);
      }

      const result = await loadSessionView(id, profileId);
      return NextResponse.json({ ...result, ...extra });
    } catch (error) {
      return errorResponse(error);
    }
  });
}

export const PUT = handleUpdate;

export async function DELETE(request: NextRequest, { params }: Params) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const session = await workoutSessionService.getOwned(id, profileId);
    if (!session) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    await workoutSessionService.delete(id);
    return NextResponse.json({ success: true });
  });
}

/**
 * Update one set: { sessionExerciseId, setNumber, weight?, reps?, rir?, rpe?, completed?, isWarmup?, notes? }.
 * RIR/RPE accept null (cleared). Weight and reps cannot be null.
 * Any other body (with an `action`) is treated like PUT.
 */
export async function PATCH(request: NextRequest, ctx: Params) {
  const peek = await request.clone().json().catch(() => null);
  if (peek && typeof peek === 'object' && 'action' in peek) {
    return handleUpdate(request, ctx);
  }

  return withProfile(request, async (profileId) => {
    const { id } = await ctx.params;
    try {
      const session = await workoutSessionService.getOwned(id, profileId);
      if (!session) {
        return NextResponse.json({ error: 'Session not found' }, { status: 404 });
      }

      const body = await validate.json(request);
      const sessionExerciseId = validate.id(body.sessionExerciseId, 'sessionExerciseId');
      const setNumber = validate.num(body.setNumber, 'setNumber', { min: 1, max: 1000, integer: true });
      if (setNumber == null) throw new ServiceError('setNumber is required', 400);
      const data = validate.setFields(body, { partial: true });
      if (Object.keys(data).length === 0) throw new ServiceError('No set fields to update', 400);

      const set = await workoutSessionService.updateSet(id, sessionExerciseId, setNumber, data);
      if (session.status === 'completed') {
        await workoutSessionService.refreshTotals(id);
      }
      return NextResponse.json(set);
    } catch (error) {
      return errorResponse(error);
    }
  });
}
