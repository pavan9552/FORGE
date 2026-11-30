import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';
import { recordService } from './record';

type Tx = Prisma.TransactionClient;

/** Error carrying an HTTP status so route handlers can map it to a response. */
export class ServiceError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

/** A session counts as finished if either legacy flag says so. */
export const COMPLETED_SESSION_WHERE: Prisma.WorkoutSessionWhereInput = {
  OR: [{ completed: true }, { status: 'completed' }],
};

const sessionInclude = {
  exercises: {
    include: {
      exercise: true,
      sets: { orderBy: { setNumber: 'asc' } },
    },
    orderBy: { order: 'asc' },
  },
  routine: {
    include: {
      exercises: {
        include: { exercise: true },
        orderBy: { order: 'asc' },
      },
    },
  },
} satisfies Prisma.WorkoutSessionInclude;

const routineInclude = {
  exercises: {
    include: { exercise: true },
    orderBy: { order: 'asc' },
  },
} satisfies Prisma.WorkoutRoutineInclude;

export interface RoutineExerciseInput {
  id?: string;
  exerciseId: string;
  sets: number;
  reps: string;
  restTime?: number;
  rpe?: number | null;
  notes?: string | null;
}

export interface RoutineInput {
  name?: string;
  description?: string | null;
  type?: string;
  isTemplate?: boolean;
  exercises?: RoutineExerciseInput[];
}

export interface SessionSetInput {
  weight: number;
  reps: number;
  rir?: number | null;
  rpe?: number | null;
  isWarmup?: boolean;
  notes?: string | null;
}

export interface SessionExerciseInput {
  exerciseId: string;
  notes?: string | null;
  /** When omitted, default sets are generated from the profile's exercise config. */
  sets?: SessionSetInput[];
}

export interface SetUpdateInput {
  weight?: number;
  reps?: number;
  rir?: number | null;
  rpe?: number | null;
  completed?: boolean;
  isWarmup?: boolean;
  notes?: string | null;
}

function firstRep(reps: string): number {
  return parseInt(reps.split('-')[0]) || parseInt(reps.split(',')[0]) || 8;
}

/** Ensure every exercise id is visible to the profile (built-in or owned). */
async function assertExercisesVisible(profileId: string, exerciseIds: string[]) {
  const unique = [...new Set(exerciseIds)];
  if (unique.length === 0) return;
  const found = await prisma.exercise.findMany({
    where: { id: { in: unique }, OR: [{ profileId: null }, { profileId }] },
    select: { id: true },
  });
  if (found.length !== unique.length) {
    throw new ServiceError('One or more exercises were not found', 400);
  }
}

async function defaultSetsFor(profileId: string, exerciseId: string, count?: number): Promise<SessionSetInput[]> {
  const config = await prisma.exerciseConfig.findUnique({
    where: { profileId_exerciseId: { profileId, exerciseId } },
  });
  const n = count ?? config?.defaultSets ?? 3;
  return Array.from({ length: n }, () => ({
    weight: config?.defaultWeight ?? 0,
    reps: firstRep(config?.defaultReps ?? '8-12'),
    rir: null,
    rpe: null,
    isWarmup: false,
  }));
}

/**
 * Renumber session exercises to 1..n in the given id order. Uses temporary
 * negative orders first so @@unique([sessionId, order]) never collides.
 */
async function renumberSessionExercises(tx: Tx, orderedIds: string[]) {
  for (let i = 0; i < orderedIds.length; i++) {
    await tx.workoutSessionExercise.update({ where: { id: orderedIds[i] }, data: { order: -(i + 1) } });
  }
  for (let i = 0; i < orderedIds.length; i++) {
    await tx.workoutSessionExercise.update({ where: { id: orderedIds[i] }, data: { order: i + 1 } });
  }
}

/** Renumber sets to 1..n in the given id order (same negative-temp strategy). */
async function renumberSets(tx: Tx, orderedSetIds: string[]) {
  for (let i = 0; i < orderedSetIds.length; i++) {
    await tx.workoutSet.update({ where: { id: orderedSetIds[i] }, data: { setNumber: -(i + 1) } });
  }
  for (let i = 0; i < orderedSetIds.length; i++) {
    await tx.workoutSet.update({ where: { id: orderedSetIds[i] }, data: { setNumber: i + 1 } });
  }
}

export const workoutRoutineService = {
  async getAll(profileId: string, options?: {
    take?: number;
    skip?: number;
    orderBy?: Prisma.WorkoutRoutineOrderByWithRelationInput;
    where?: Prisma.WorkoutRoutineWhereInput;
  }) {
    return prisma.workoutRoutine.findMany({
      where: { ...options?.where, profileId },
      take: options?.take,
      skip: options?.skip,
      orderBy: options?.orderBy ?? { createdAt: 'desc' },
      include: routineInclude,
    });
  },

  async getTemplates(profileId: string) {
    return prisma.workoutRoutine.findMany({
      where: { profileId, isTemplate: true },
      orderBy: { createdAt: 'desc' },
      include: routineInclude,
    });
  },

  async getById(id: string) {
    return prisma.workoutRoutine.findUnique({
      where: { id },
      include: routineInclude,
    });
  },

  async create(profileId: string, data: RoutineInput & { name: string; type: string }) {
    const exercises = data.exercises ?? [];
    await assertExercisesVisible(profileId, exercises.map(e => e.exerciseId));
    return prisma.workoutRoutine.create({
      data: {
        name: data.name,
        description: data.description ?? null,
        type: data.type,
        isTemplate: data.isTemplate ?? false,
        profileId,
        exercises: {
          create: exercises.map((ex, index) => ({
            order: index + 1,
            sets: ex.sets,
            reps: ex.reps,
            restTime: ex.restTime ?? 90,
            rpe: ex.rpe ?? null,
            notes: ex.notes ?? null,
            exerciseId: ex.exerciseId,
          })),
        },
      },
      include: routineInclude,
    });
  },

  /**
   * Update routine fields and (optionally) replace its exercise list. Exercise
   * order is taken from array position. Runs in one transaction with temporary
   * negative orders to respect @@unique([routineId, order]).
   */
  async update(id: string, profileId: string, data: RoutineInput) {
    const { exercises, ...fields } = data;
    if (exercises) {
      await assertExercisesVisible(profileId, exercises.map(e => e.exerciseId));
    }

    await prisma.$transaction(async (tx) => {
      if (exercises) {
        const existing = await tx.workoutRoutineExercise.findMany({
          where: { routineId: id },
          select: { id: true },
        });
        const existingIds = new Set(existing.map(e => e.id));
        for (const ex of exercises) {
          if (ex.id && !existingIds.has(ex.id)) {
            throw new ServiceError('Routine exercise does not belong to this routine', 400);
          }
        }
        const keepIds = new Set(exercises.filter(e => e.id).map(e => e.id!));
        await tx.workoutRoutineExercise.deleteMany({
          where: { routineId: id, id: { notIn: [...keepIds] } },
        });
        // Move kept rows out of the way.
        let tmp = -1;
        for (const keepId of keepIds) {
          await tx.workoutRoutineExercise.update({ where: { id: keepId }, data: { order: tmp-- } });
        }
        for (let i = 0; i < exercises.length; i++) {
          const ex = exercises[i];
          const row = {
            order: i + 1,
            sets: ex.sets,
            reps: ex.reps,
            restTime: ex.restTime ?? 90,
            rpe: ex.rpe ?? null,
            notes: ex.notes ?? null,
            exerciseId: ex.exerciseId,
          };
          if (ex.id) {
            await tx.workoutRoutineExercise.update({ where: { id: ex.id }, data: row });
          } else {
            await tx.workoutRoutineExercise.create({ data: { ...row, routineId: id } });
          }
        }
      }
      await tx.workoutRoutine.update({ where: { id }, data: fields });
    });

    return this.getById(id);
  },

  async delete(id: string) {
    return prisma.workoutRoutine.delete({ where: { id } });
  },

  async duplicate(id: string, profileId: string, newName: string) {
    const routine = await this.getById(id);
    if (!routine || routine.profileId !== profileId) throw new ServiceError('Routine not found', 404);

    return this.create(profileId, {
      name: newName,
      description: routine.description,
      type: routine.type,
      isTemplate: routine.isTemplate,
      exercises: routine.exercises.map((ex) => ({
        exerciseId: ex.exerciseId,
        sets: ex.sets,
        reps: ex.reps,
        restTime: ex.restTime,
        rpe: ex.rpe,
        notes: ex.notes,
      })),
    });
  },
};

export const workoutSessionService = {
  async getAll(profileId: string, options?: {
    take?: number;
    skip?: number;
    orderBy?: Prisma.WorkoutSessionOrderByWithRelationInput;
    where?: Prisma.WorkoutSessionWhereInput;
  }) {
    return prisma.workoutSession.findMany({
      where: { ...options?.where, profileId },
      take: options?.take,
      skip: options?.skip,
      orderBy: options?.orderBy ?? { date: 'desc' },
      include: {
        exercises: {
          include: {
            exercise: true,
            sets: { orderBy: { setNumber: 'asc' } },
          },
          orderBy: { order: 'asc' },
        },
        routine: true,
      },
    });
  },

  /**
   * Completed sessions (newest first) with exercises + sets. `volume` (kg, working
   * sets only), `duration` (min) and `rpe` are stored on each session when it is
   * completed. Intended for dashboards/analytics.
   */
  async getCompleted(profileId: string, options?: { since?: Date; until?: Date; take?: number }) {
    return prisma.workoutSession.findMany({
      where: {
        profileId,
        ...COMPLETED_SESSION_WHERE,
        ...(options?.since || options?.until
          ? { date: { ...(options.since ? { gte: options.since } : {}), ...(options.until ? { lt: options.until } : {}) } }
          : {}),
      },
      take: options?.take,
      orderBy: { date: 'desc' },
      include: {
        exercises: {
          include: { exercise: true, sets: { orderBy: { setNumber: 'asc' } } },
          orderBy: { order: 'asc' },
        },
      },
    });
  },

  async getById(id: string) {
    return prisma.workoutSession.findUnique({
      where: { id },
      include: sessionInclude,
    });
  },

  /** Returns the session only if it belongs to the profile. */
  async getOwned(id: string, profileId: string) {
    const session = await this.getById(id);
    if (!session || session.profileId !== profileId) return null;
    return session;
  },

  async getActive(profileId: string) {
    return prisma.workoutSession.findFirst({
      where: { profileId, status: { in: ['active', 'paused'] } },
      orderBy: { date: 'desc' },
      include: sessionInclude,
    });
  },

  async create(profileId: string, data: {
    name: string;
    description?: string | null;
    notes?: string | null;
    routineId?: string | null;
    exercises?: SessionExerciseInput[];
  }) {
    const exercises = data.exercises ?? [];
    await assertExercisesVisible(profileId, exercises.map(e => e.exerciseId));

    const resolved = [] as Array<{ exerciseId: string; notes: string | null; sets: SessionSetInput[] }>;
    for (const ex of exercises) {
      resolved.push({
        exerciseId: ex.exerciseId,
        notes: ex.notes ?? null,
        sets: ex.sets ?? (await defaultSetsFor(profileId, ex.exerciseId)),
      });
    }

    const created = await prisma.workoutSession.create({
      data: {
        name: data.name,
        description: data.description ?? null,
        notes: data.notes ?? null,
        routineId: data.routineId ?? null,
        profileId,
        status: 'active',
        completed: false,
        startTime: new Date(),
        exercises: {
          create: resolved.map((ex, index) => ({
            order: index + 1,
            notes: ex.notes,
            exerciseId: ex.exerciseId,
            sets: {
              create: ex.sets.map((s, i) => ({
                setNumber: i + 1,
                weight: s.weight,
                reps: s.reps,
                rir: s.rir ?? null,
                rpe: s.rpe ?? null,
                isWarmup: s.isWarmup ?? false,
                notes: s.notes ?? null,
              })),
            },
          })),
        },
      },
    });
    return (await this.getById(created.id))!;
  },

  async startFromRoutine(profileId: string, routineId: string) {
    const routine = await workoutRoutineService.getById(routineId);
    if (!routine || routine.profileId !== profileId) throw new ServiceError('Routine not found', 404);

    // Previous completed session of this routine, used to pre-fill targets.
    const previousSession = await prisma.workoutSession.findFirst({
      where: { profileId, routineId, ...COMPLETED_SESSION_WHERE },
      orderBy: { date: 'desc' },
      include: {
        exercises: {
          include: { sets: { orderBy: { setNumber: 'asc' } } },
          orderBy: { order: 'asc' },
        },
      },
    });

    const session = await this.create(profileId, {
      name: routine.name,
      description: routine.description,
      routineId,
      exercises: routine.exercises.map((ex) => {
        const prev = previousSession?.exercises.find(pe => pe.exerciseId === ex.exerciseId);
        return {
          exerciseId: ex.exerciseId,
          notes: ex.notes,
          sets: prev && prev.sets.length > 0
            ? prev.sets.map(s => ({
                weight: s.weight,
                reps: s.reps,
                rir: s.rir,
                rpe: s.rpe,
                isWarmup: s.isWarmup,
              }))
            : Array.from({ length: ex.sets }, () => ({
                weight: 0,
                reps: firstRep(ex.reps),
                rir: null,
                rpe: null,
                isWarmup: false,
              })),
        };
      }),
    });

    return { session, previousSession };
  },

  /** Start a new session copying exercises and set targets of an earlier session. */
  async repeat(profileId: string, sourceId: string) {
    const source = await this.getOwned(sourceId, profileId);
    if (!source) throw new ServiceError('Session to repeat not found', 404);
    return this.create(profileId, {
      name: source.name,
      description: source.description,
      routineId: source.routineId,
      exercises: source.exercises.map(ex => ({
        exerciseId: ex.exerciseId,
        notes: ex.notes,
        sets: ex.sets.map(s => ({
          weight: s.weight,
          reps: s.reps,
          rir: s.rir,
          rpe: s.rpe,
          isWarmup: s.isWarmup,
        })),
      })),
    });
  },

  /** Only whitelisted descriptive fields; status/completed change via actions only. */
  async updateDetails(id: string, data: { name?: string; description?: string | null; notes?: string | null }) {
    await prisma.workoutSession.update({ where: { id }, data });
    return this.getById(id);
  },

  /** Recompute stored volume / average RPE from completed working sets. */
  async computeTotals(id: string) {
    const session = await prisma.workoutSession.findUnique({
      where: { id },
      include: { exercises: { include: { sets: true } } },
    });
    if (!session) throw new ServiceError('Session not found', 404);
    const working = session.exercises.flatMap(e => e.sets.filter(s => s.completed && !s.isWarmup));
    const volume = working.reduce((sum, s) => sum + s.weight * s.reps, 0);
    const rpeSets = working.filter(s => s.rpe !== null);
    const rpe = rpeSets.length > 0
      ? Math.round((rpeSets.reduce((sum, s) => sum + (s.rpe ?? 0), 0) / rpeSets.length) * 10) / 10
      : null;
    return { session, volume, rpe };
  },

  async refreshTotals(id: string) {
    const { volume, rpe } = await this.computeTotals(id);
    await prisma.workoutSession.update({ where: { id }, data: { volume, rpe } });
  },

  /**
   * Mark the session finished, store totals and run PR detection for every
   * exercise with completed working sets. Idempotent: completing an already
   * completed session does not re-run PR detection.
   */
  async complete(id: string) {
    const { session, volume, rpe } = await this.computeTotals(id);
    if (session.status === 'completed' && session.completed) {
      return { session: (await this.getById(id))!, newRecords: [] as Array<{ exerciseId: string; type: string; value: number; unit: string }> };
    }

    const now = new Date();
    // While paused, endTime holds the moment the session was paused.
    const stopAt = session.status === 'paused' && session.endTime ? session.endTime : now;
    const duration = session.startTime
      ? Math.max(0, Math.round((stopAt.getTime() - session.startTime.getTime()) / 60000))
      : session.duration;

    await prisma.workoutSession.update({
      where: { id },
      data: {
        completed: true,
        status: 'completed',
        endTime: stopAt,
        duration,
        volume,
        rpe,
      },
    });

    const newRecords: Array<{ exerciseId: string; type: string; value: number; unit: string }> = [];
    for (const ex of session.exercises) {
      const sets = ex.sets
        .filter(s => s.completed && !s.isWarmup && s.reps > 0)
        .map(s => ({ weight: s.weight, reps: s.reps, rpe: s.rpe ?? undefined }));
      if (sets.length === 0) continue;
      // PersonalRecord.workoutId references the legacy Workout table, so it stays null for sessions.
      const records = await recordService.checkAndUpdatePR(session.profileId, null, ex.exerciseId, sets, {
        date: session.date,
        notes: `Session: ${session.name}`,
        excludeSessionId: session.id,
      });
      newRecords.push(...records.map(r => ({ ...r, exerciseId: ex.exerciseId })));
    }

    return { session: (await this.getById(id))!, newRecords };
  },

  /** Pause: freeze the clock by storing the pause moment in endTime. */
  async pause(id: string) {
    const session = await prisma.workoutSession.findUnique({ where: { id } });
    if (!session) throw new ServiceError('Session not found', 404);
    if (session.status !== 'active') throw new ServiceError(`Cannot pause a ${session.status} session`, 409);
    await prisma.workoutSession.update({ where: { id }, data: { status: 'paused', endTime: new Date() } });
    return this.getById(id);
  },

  /** Resume: shift startTime forward by the paused span so elapsed time excludes it. */
  async resume(id: string) {
    const session = await prisma.workoutSession.findUnique({ where: { id } });
    if (!session) throw new ServiceError('Session not found', 404);
    if (session.status !== 'paused') throw new ServiceError(`Cannot resume a ${session.status} session`, 409);
    const now = Date.now();
    const pausedMs = session.endTime ? Math.max(0, now - session.endTime.getTime()) : 0;
    const startTime = session.startTime ? new Date(session.startTime.getTime() + pausedMs) : new Date(now);
    await prisma.workoutSession.update({ where: { id }, data: { status: 'active', endTime: null, startTime } });
    return this.getById(id);
  },

  async delete(id: string) {
    return prisma.workoutSession.delete({ where: { id } });
  },

  /** Load a session exercise and verify it belongs to the given session. */
  async getSessionExercise(sessionId: string, sessionExerciseId: string) {
    const se = await prisma.workoutSessionExercise.findUnique({
      where: { id: sessionExerciseId },
      include: { sets: { orderBy: { setNumber: 'asc' } } },
    });
    if (!se || se.sessionId !== sessionId) throw new ServiceError('Exercise not found in this session', 404);
    return se;
  },

  /** Insert an exercise at 1-based position `order` (default: end). */
  async addExercise(id: string, profileId: string, exerciseId: string, order?: number, setCount?: number) {
    await assertExercisesVisible(profileId, [exerciseId]);
    const sets = await defaultSetsFor(profileId, exerciseId, setCount);

    const createdId = await prisma.$transaction(async (tx) => {
      const existing = await tx.workoutSessionExercise.findMany({
        where: { sessionId: id },
        orderBy: { order: 'asc' },
        select: { id: true },
      });
      const position = order && order >= 1 && order <= existing.length + 1 ? order : existing.length + 1;
      const created = await tx.workoutSessionExercise.create({
        data: {
          sessionId: id,
          exerciseId,
          order: -(existing.length + 100), // temporary, renumbered below
          notes: null,
          sets: {
            create: sets.map((s, i) => ({
              setNumber: i + 1,
              weight: s.weight,
              reps: s.reps,
              rir: s.rir ?? null,
              rpe: s.rpe ?? null,
              isWarmup: false,
            })),
          },
        },
      });
      const ids = existing.map(e => e.id);
      ids.splice(position - 1, 0, created.id);
      await renumberSessionExercises(tx, ids);
      return created.id;
    });
    return createdId;
  },

  async removeExercise(sessionId: string, sessionExerciseId: string) {
    await this.getSessionExercise(sessionId, sessionExerciseId);
    await prisma.$transaction(async (tx) => {
      await tx.workoutSessionExercise.delete({ where: { id: sessionExerciseId } }); // sets cascade
      const remaining = await tx.workoutSessionExercise.findMany({
        where: { sessionId },
        orderBy: { order: 'asc' },
        select: { id: true },
      });
      await renumberSessionExercises(tx, remaining.map(r => r.id));
    });
  },

  /** Replace the exercise in a slot, keeping its sets, notes and position. */
  async swapExercise(sessionId: string, profileId: string, sessionExerciseId: string, exerciseId: string) {
    await this.getSessionExercise(sessionId, sessionExerciseId);
    await assertExercisesVisible(profileId, [exerciseId]);
    await prisma.workoutSessionExercise.update({
      where: { id: sessionExerciseId },
      data: { exerciseId, completed: false },
    });
  },

  /** Reorder to exactly the given list of session-exercise ids. */
  async reorderExercises(sessionId: string, orderedIds: string[]) {
    const existing = await prisma.workoutSessionExercise.findMany({
      where: { sessionId },
      select: { id: true },
    });
    const existingIds = new Set(existing.map(e => e.id));
    if (
      orderedIds.length !== existing.length ||
      new Set(orderedIds).size !== orderedIds.length ||
      !orderedIds.every(i => existingIds.has(i))
    ) {
      throw new ServiceError('orderedIds must list every exercise of this session exactly once', 400);
    }
    await prisma.$transaction(async (tx) => renumberSessionExercises(tx, orderedIds));
  },

  async completeExercise(sessionId: string, sessionExerciseId: string, completed = true) {
    await this.getSessionExercise(sessionId, sessionExerciseId);
    return prisma.workoutSessionExercise.update({
      where: { id: sessionExerciseId },
      data: { completed },
    });
  },

  async updateExerciseNotes(sessionId: string, sessionExerciseId: string, notes: string | null) {
    await this.getSessionExercise(sessionId, sessionExerciseId);
    return prisma.workoutSessionExercise.update({
      where: { id: sessionExerciseId },
      data: { notes },
    });
  },

  async updateSet(sessionId: string, sessionExerciseId: string, setNumber: number, data: SetUpdateInput) {
    await this.getSessionExercise(sessionId, sessionExerciseId);
    const set = await prisma.workoutSet.findUnique({
      where: { sessionExerciseId_setNumber: { sessionExerciseId, setNumber } },
    });
    if (!set) throw new ServiceError('Set not found', 404);

    const updateData: Prisma.WorkoutSetUpdateInput = { ...data };
    if (data.completed === true && !set.completed) updateData.completedAt = new Date();
    else if (data.completed === false) updateData.completedAt = null;

    return prisma.workoutSet.update({ where: { id: set.id }, data: updateData });
  },

  async addSet(sessionId: string, sessionExerciseId: string) {
    const se = await this.getSessionExercise(sessionId, sessionExerciseId);
    const lastSet = se.sets[se.sets.length - 1];
    const nextSetNumber = (lastSet?.setNumber ?? 0) + 1;

    return prisma.workoutSet.create({
      data: {
        sessionExerciseId,
        setNumber: nextSetNumber,
        weight: lastSet?.weight ?? 0,
        reps: lastSet?.reps ?? 8,
        rir: lastSet?.rir ?? null,
        rpe: lastSet?.rpe ?? null,
        isWarmup: false,
        completed: false,
      },
    });
  },

  async removeSet(sessionId: string, sessionExerciseId: string, setNumber: number) {
    const se = await this.getSessionExercise(sessionId, sessionExerciseId);
    const target = se.sets.find(s => s.setNumber === setNumber);
    if (!target) throw new ServiceError('Set not found', 404);
    await prisma.$transaction(async (tx) => {
      await tx.workoutSet.delete({ where: { id: target.id } });
      await renumberSets(tx, se.sets.filter(s => s.id !== target.id).map(s => s.id));
    });
  },

  async getPreviousPerformance(profileId: string, exerciseId: string, routineId?: string) {
    const where: Prisma.WorkoutSessionWhereInput = {
      profileId,
      ...COMPLETED_SESSION_WHERE,
      exercises: { some: { exerciseId } },
    };

    if (routineId) where.routineId = routineId;

    return prisma.workoutSession.findFirst({
      where,
      orderBy: { date: 'desc' },
      include: {
        exercises: {
          where: { exerciseId },
          include: {
            exercise: true,
            sets: { orderBy: { setNumber: 'asc' } },
          },
        },
      },
    });
  },
};

// ---------------------------------------------------------------------------
// Request validation helpers shared by the workout/exercise API routes.
// They throw ServiceError(400) with a user-readable message.
// ---------------------------------------------------------------------------

export const EXERCISE_CATEGORIES = ['chest', 'back', 'legs', 'shoulders', 'arms', 'core', 'cardio'] as const;
export const ROUTINE_TYPES = ['push_pull_legs', 'upper_lower', 'full_body', 'custom'] as const;
export const RECORD_TYPES = ['max_weight', 'max_reps', 'max_volume', 'fastest_time', 'longest_distance'] as const;

export const validate = {
  async json(request: Request): Promise<Record<string, unknown>> {
    try {
      const body = await request.json();
      if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error();
      return body as Record<string, unknown>;
    } catch {
      throw new ServiceError('Request body must be a JSON object', 400);
    }
  },

  /** undefined = not provided; null/'' = cleared. */
  optString(value: unknown, field: string, max = 2000): string | null | undefined {
    if (value === undefined) return undefined;
    if (value === null) return null;
    if (typeof value !== 'string') throw new ServiceError(`${field} must be a string`, 400);
    if (value.length > max) throw new ServiceError(`${field} is too long (max ${max} characters)`, 400);
    return value;
  },

  reqString(value: unknown, field: string, max = 200): string {
    if (typeof value !== 'string' || !value.trim()) throw new ServiceError(`${field} is required`, 400);
    if (value.length > max) throw new ServiceError(`${field} is too long (max ${max} characters)`, 400);
    return value.trim();
  },

  optBool(value: unknown, field: string): boolean | undefined {
    if (value === undefined) return undefined;
    if (typeof value !== 'boolean') throw new ServiceError(`${field} must be true or false`, 400);
    return value;
  },

  /** Finite number in [min, max]; null allowed only when `nullable`. */
  num(value: unknown, field: string, opts: { min: number; max: number; integer?: boolean; nullable?: boolean }): number | null | undefined {
    if (value === undefined) return undefined;
    if (value === null || value === '') {
      if (opts.nullable) return null;
      throw new ServiceError(`${field} is required`, 400);
    }
    const n = typeof value === 'string' ? Number(value) : value;
    if (typeof n !== 'number' || !Number.isFinite(n)) throw new ServiceError(`${field} must be a number`, 400);
    if (opts.integer && !Number.isInteger(n)) throw new ServiceError(`${field} must be a whole number`, 400);
    if (n < opts.min || n > opts.max) throw new ServiceError(`${field} must be between ${opts.min} and ${opts.max}`, 400);
    return n;
  },

  oneOf<T extends string>(value: unknown, field: string, allowed: readonly T[]): T {
    if (typeof value !== 'string' || !(allowed as readonly string[]).includes(value)) {
      throw new ServiceError(`${field} must be one of: ${allowed.join(', ')}`, 400);
    }
    return value as T;
  },

  optDate(value: unknown, field: string): Date | undefined {
    if (value === undefined || value === null) return undefined;
    const d = new Date(value as string);
    if (typeof value !== 'string' && typeof value !== 'number') throw new ServiceError(`${field} must be a date`, 400);
    if (isNaN(d.getTime())) throw new ServiceError(`${field} must be a valid date`, 400);
    return d;
  },

  id(value: unknown, field: string): string {
    if (typeof value !== 'string' || !value || value.length > 100) throw new ServiceError(`${field} is required`, 400);
    return value;
  },

  /** Query-string integer with default; invalid values are a 400, not NaN. */
  queryInt(raw: string | null, field: string, opts: { min: number; max: number; fallback?: number }): number | undefined {
    if (raw === null || raw === '') return opts.fallback;
    const n = Number(raw);
    if (!Number.isInteger(n) || n < opts.min || n > opts.max) {
      throw new ServiceError(`${field} must be a whole number between ${opts.min} and ${opts.max}`, 400);
    }
    return n;
  },

  /** Weight / reps / RIR / RPE for one set. weight & reps cannot be null (schema is non-nullable). */
  setFields(body: Record<string, unknown>, opts: { partial: boolean }): SetUpdateInput {
    const out: SetUpdateInput = {};
    const weight = validate.num(body.weight, 'Weight', { min: 0, max: 2000 });
    const reps = validate.num(body.reps, 'Reps', { min: 0, max: 1000, integer: true });
    const rir = validate.num(body.rir, 'RIR', { min: 0, max: 10, integer: true, nullable: true });
    const rpe = validate.num(body.rpe, 'RPE', { min: 1, max: 10, nullable: true });
    if (!opts.partial && (weight === undefined || reps === undefined)) {
      throw new ServiceError('Weight and reps are required for each set', 400);
    }
    if (weight !== undefined) out.weight = weight as number;
    if (reps !== undefined) out.reps = reps as number;
    if (rir !== undefined) out.rir = rir;
    if (rpe !== undefined) out.rpe = rpe;
    const completed = validate.optBool(body.completed, 'completed');
    const isWarmup = validate.optBool(body.isWarmup, 'isWarmup');
    const notes = validate.optString(body.notes, 'Set notes', 500);
    if (completed !== undefined) out.completed = completed;
    if (isWarmup !== undefined) out.isWarmup = isWarmup;
    if (notes !== undefined) out.notes = notes;
    return out;
  },

  routineExercises(value: unknown): RoutineExerciseInput[] | undefined {
    if (value === undefined) return undefined;
    if (!Array.isArray(value)) throw new ServiceError('exercises must be an array', 400);
    if (value.length > 50) throw new ServiceError('A routine can have at most 50 exercises', 400);
    return value.map((raw, i) => {
      if (!raw || typeof raw !== 'object') throw new ServiceError(`Exercise #${i + 1} is invalid`, 400);
      const ex = raw as Record<string, unknown>;
      const repsRaw = typeof ex.reps === 'number' ? String(ex.reps) : ex.reps;
      const reps = validate.reqString(repsRaw, `Reps for exercise #${i + 1}`, 50);
      if (!/^\d+(\s*[-,]\s*\d+)*$/.test(reps)) {
        throw new ServiceError(`Reps for exercise #${i + 1} must look like "8-12", "5" or "5,5,5"`, 400);
      }
      return {
        id: ex.id === undefined || ex.id === null ? undefined : validate.id(ex.id, 'Routine exercise id'),
        exerciseId: validate.id(ex.exerciseId, `exerciseId for exercise #${i + 1}`),
        sets: validate.num(ex.sets, `Sets for exercise #${i + 1}`, { min: 1, max: 20, integer: true }) ?? 3,
        reps,
        restTime: (validate.num(ex.restTime, `Rest for exercise #${i + 1}`, { min: 0, max: 1800, integer: true, nullable: true }) ?? undefined) || undefined,
        rpe: validate.num(ex.rpe, `RPE for exercise #${i + 1}`, { min: 1, max: 10, nullable: true }) ?? null,
        notes: validate.optString(ex.notes, `Notes for exercise #${i + 1}`, 1000) ?? null,
      };
    });
  },
};
