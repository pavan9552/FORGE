import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { prisma } from '@/lib/prisma';
import {
  workoutSessionService,
  ServiceError,
  validate,
  COMPLETED_SESSION_WHERE,
  type SessionExerciseInput,
} from '@/lib/services/workout-routine';
import type { Prisma } from '@prisma/client';

function errorResponse(error: unknown) {
  if (error instanceof ServiceError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  throw error;
}

const QUICK_TEMPLATES: Record<string, { name: string; match: string }> = {
  push: { name: 'Push Day', match: 'push' },
  pull: { name: 'Pull Day', match: 'pull' },
  legs: { name: 'Leg Day', match: 'leg' },
};

export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    try {
      const { searchParams } = new URL(request.url);
      const limit = validate.queryInt(searchParams.get('limit'), 'limit', { min: 1, max: 500 });
      const status = searchParams.get('status');
      const completed = searchParams.get('completed');

      const where: Prisma.WorkoutSessionWhereInput = {};
      if (status) {
        const statuses = status.split(',').filter(Boolean);
        where.status = { in: statuses };
      }
      if (completed === 'true') Object.assign(where, COMPLETED_SESSION_WHERE);
      if (completed === 'false') {
        where.completed = false;
        where.NOT = { status: 'completed' };
      }

      const sessions = await workoutSessionService.getAll(profileId, { take: limit, where });
      return NextResponse.json(sessions);
    } catch (error) {
      return errorResponse(error);
    }
  });
}

/**
 * Start a session. Exactly one of:
 *  - { routineId }        start from a saved routine
 *  - { repeatSessionId }  copy exercises/set targets of an earlier session
 *  - { template: 'push' | 'pull' | 'legs' }  use the newest matching routine, or an empty named session
 *  - { name?, notes?, exercises?: [{ exerciseId, notes?, sets?: [...] }] }
 */
export async function POST(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    try {
      const body = await validate.json(request);

      if (body.routineId !== undefined) {
        const routineId = validate.id(body.routineId, 'routineId');
        const { session } = await workoutSessionService.startFromRoutine(profileId, routineId);
        return NextResponse.json(session, { status: 201 });
      }

      if (body.repeatSessionId !== undefined) {
        const sourceId = validate.id(body.repeatSessionId, 'repeatSessionId');
        const session = await workoutSessionService.repeat(profileId, sourceId);
        return NextResponse.json(session, { status: 201 });
      }

      if (body.template !== undefined) {
        const key = validate.oneOf(body.template, 'template', Object.keys(QUICK_TEMPLATES));
        const tpl = QUICK_TEMPLATES[key];
        // Newest routine whose name mentions the day ("Push/Pull/Legs" split names don't count by themselves).
        const routines = await prisma.workoutRoutine.findMany({
          where: { profileId },
          orderBy: { updatedAt: 'desc' },
          select: { id: true, name: true },
        });
        const routine = routines.find(r =>
          r.name.toLowerCase().replace(/push\s*\/\s*pull\s*\/\s*legs?/g, '').includes(tpl.match)
        );
        const session = routine
          ? (await workoutSessionService.startFromRoutine(profileId, routine.id)).session
          : await workoutSessionService.create(profileId, { name: tpl.name });
        return NextResponse.json(session, { status: 201 });
      }

      const name = body.name === undefined ? 'Custom Workout' : validate.reqString(body.name, 'Name', 120);
      const notes = validate.optString(body.notes, 'Notes', 5000);
      let exercises: SessionExerciseInput[] | undefined;
      if (body.exercises !== undefined) {
        if (!Array.isArray(body.exercises) || body.exercises.length > 50) {
          throw new ServiceError('exercises must be an array of at most 50 items', 400);
        }
        exercises = body.exercises.map((raw: unknown, i: number) => {
          const ex = (raw ?? {}) as Record<string, unknown>;
          let sets: SessionExerciseInput['sets'];
          if (ex.sets !== undefined) {
            if (!Array.isArray(ex.sets) || ex.sets.length > 30) {
              throw new ServiceError(`Sets for exercise #${i + 1} must be an array of at most 30 items`, 400);
            }
            sets = ex.sets.map((s: unknown) => {
              const f = validate.setFields((s ?? {}) as Record<string, unknown>, { partial: false });
              return { weight: f.weight!, reps: f.reps!, rir: f.rir, rpe: f.rpe, isWarmup: f.isWarmup, notes: f.notes };
            });
          }
          return {
            exerciseId: validate.id(ex.exerciseId, `exerciseId for exercise #${i + 1}`),
            notes: validate.optString(ex.notes, 'Exercise notes', 2000),
            sets,
          };
        });
      }

      const session = await workoutSessionService.create(profileId, { name, notes, exercises });
      return NextResponse.json(session, { status: 201 });
    } catch (error) {
      return errorResponse(error);
    }
  });
}
