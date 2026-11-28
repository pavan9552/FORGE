import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';

export const workoutRoutineService = {
  async getAll(profileId: string, options?: {
    take?: number;
    skip?: number;
    orderBy?: Prisma.WorkoutRoutineOrderByWithRelationInput;
    where?: Prisma.WorkoutRoutineWhereInput;
  }) {
    return prisma.workoutRoutine.findMany({
      where: { profileId, ...options?.where },
      take: options?.take,
      skip: options?.skip,
      orderBy: options?.orderBy ?? { createdAt: 'desc' },
      include: {
        exercises: {
          include: { exercise: true },
          orderBy: { order: 'asc' },
        },
      },
    });
  },

  async getTemplates(profileId: string) {
    return prisma.workoutRoutine.findMany({
      where: { profileId, isTemplate: true },
      orderBy: { createdAt: 'desc' },
      include: {
        exercises: {
          include: { exercise: true },
          orderBy: { order: 'asc' },
        },
      },
    });
  },

  async getById(id: string) {
    return prisma.workoutRoutine.findUnique({
      where: { id },
      include: {
        exercises: {
          include: { exercise: true },
          orderBy: { order: 'asc' },
        },
      },
    });
  },

  async create(profileId: string, data: Prisma.WorkoutRoutineUncheckedCreateInput & {
    exercises?: Array<{
      exerciseId: string;
      order: number;
      sets: number;
      reps: string;
      restTime?: number;
      rpe?: number;
      notes?: string;
    }>;
  }) {
    const { exercises, ...routineData } = data;
    return prisma.workoutRoutine.create({
      data: {
        ...routineData,
        profileId,
        exercises: {
          create: exercises?.map((ex) => ({
            order: ex.order,
            sets: ex.sets,
            reps: ex.reps,
            restTime: ex.restTime ?? 90,
            rpe: ex.rpe,
            notes: ex.notes,
            exerciseId: ex.exerciseId,
          })) ?? [],
        },
      },
      include: {
        exercises: {
          include: { exercise: true },
          orderBy: { order: 'asc' },
        },
      },
    });
  },

  async update(id: string, data: Prisma.WorkoutRoutineUpdateInput & {
    exercises?: Array<{
      id?: string;
      exerciseId: string;
      order: number;
      sets: number;
      reps: string;
      restTime?: number;
      rpe?: number;
      notes?: string;
    }>;
  }) {
    const { exercises, ...routineData } = data;

    if (exercises) {
      // Delete existing exercises not in the update
      const existingExercises = await prisma.workoutRoutineExercise.findMany({
        where: { routineId: id },
        select: { id: true },
      });
      const updatedIds = exercises.filter(e => e.id).map(e => e.id!);
      const toDelete = existingExercises.filter(e => !updatedIds.includes(e.id));

      await prisma.workoutRoutineExercise.deleteMany({
        where: { id: { in: toDelete.map(e => e.id) } },
      });

      // Upsert exercises
      for (const ex of exercises) {
        if (ex.id) {
          await prisma.workoutRoutineExercise.update({
            where: { id: ex.id },
            data: {
              order: ex.order,
              sets: ex.sets,
              reps: ex.reps,
              restTime: ex.restTime ?? 90,
              rpe: ex.rpe,
              notes: ex.notes,
              exerciseId: ex.exerciseId,
            },
          });
        } else {
          await prisma.workoutRoutineExercise.create({
            data: {
              routineId: id,
              order: ex.order,
              sets: ex.sets,
              reps: ex.reps,
              restTime: ex.restTime ?? 90,
              rpe: ex.rpe,
              notes: ex.notes,
              exerciseId: ex.exerciseId,
            },
          });
        }
      }
    }

    return prisma.workoutRoutine.update({
      where: { id },
      data: routineData,
      include: {
        exercises: {
          include: { exercise: true },
          orderBy: { order: 'asc' },
        },
      },
    });
  },

  async delete(id: string) {
    return prisma.workoutRoutine.delete({ where: { id } });
  },

  async duplicate(id: string, profileId: string, newName: string) {
    const routine = await this.getById(id);
    if (!routine) throw new Error('Routine not found');

    return this.create(profileId, {
      profileId,
      name: newName,
      description: routine.description,
      type: routine.type,
      isTemplate: routine.isTemplate,
      exercises: routine.exercises.map((ex, index) => ({
        exerciseId: ex.exerciseId,
        order: ex.order,
        sets: ex.sets,
        reps: ex.reps,
        restTime: ex.restTime ?? 90,
        rpe: ex.rpe ?? undefined,
        notes: ex.notes ?? undefined,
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
      where: { profileId, ...options?.where },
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

  async getById(id: string) {
    return prisma.workoutSession.findUnique({
      where: { id },
      include: {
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
      },
    });
  },

  async getActive(profileId: string) {
    return prisma.workoutSession.findFirst({
      where: { profileId, status: 'active' },
      include: {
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
      },
    });
  },

  async create(profileId: string, data: Prisma.WorkoutSessionUncheckedCreateInput & {
    exercises?: Array<{
      exerciseId: string;
      order: number;
      notes?: string;
      sets?: Array<{
        setNumber: number;
        weight: number;
        reps: number;
        rir?: number;
        rpe?: number;
        isWarmup?: boolean;
        notes?: string;
      }>;
    }>;
  }) {
    const { exercises, ...sessionData } = data;
    return prisma.workoutSession.create({
      data: {
        ...sessionData,
        profileId,
        status: 'active',
        startTime: new Date(),
        exercises: {
          create: exercises?.map((ex, index) => ({
            order: ex.order,
            notes: ex.notes,
            exerciseId: ex.exerciseId,
            sets: {
              create: ex.sets?.map((s) => ({
                setNumber: s.setNumber,
                weight: s.weight,
                reps: s.reps,
                rir: s.rir,
                rpe: s.rpe,
                isWarmup: s.isWarmup ?? false,
                notes: s.notes,
              })) ?? [],
            },
          })) ?? [],
        },
      },
      include: {
        exercises: {
          include: {
            exercise: true,
            sets: { orderBy: { setNumber: 'asc' } },
          },
          orderBy: { order: 'asc' },
        },
      },
    });
  },

  async startFromRoutine(profileId: string, routineId: string) {
    const routine = await workoutRoutineService.getById(routineId);
    if (!routine) throw new Error('Routine not found');

    // Get previous session for this routine to show previous performance
    const previousSession = await prisma.workoutSession.findFirst({
      where: { profileId, routineId, completed: true },
      orderBy: { date: 'desc' },
      include: {
        exercises: {
          include: {
            exercise: true,
            sets: { orderBy: { setNumber: 'asc' } },
          },
          orderBy: { order: 'asc' },
        },
      },
    });

    const session = await this.create(profileId, {
      profileId,
      name: routine.name,
      description: routine.description,
      routineId,
      exercises: routine.exercises.map((ex, index) => ({
        exerciseId: ex.exerciseId,
        order: ex.order,
        notes: ex.notes ?? undefined,
        // Pre-populate with previous performance if available
        sets: previousSession?.exercises.find(pe => pe.exerciseId === ex.exerciseId)?.sets.map(s => ({
          setNumber: s.setNumber,
          weight: s.weight,
          reps: s.reps,
          rir: s.rir ?? undefined,
          rpe: s.rpe ?? undefined,
          isWarmup: s.isWarmup,
          notes: s.notes ?? undefined,
        })) ?? Array.from({ length: ex.sets }, (_, i) => ({
          setNumber: i + 1,
          weight: 0,
          reps: parseInt(ex.reps.split('-')[0]) || parseInt(ex.reps.split(',')[0]) || 8,
          rir: 2,
          rpe: ex.rpe ?? 8,
          isWarmup: false,
        })),
      })),
    });

    return { session, previousSession };
  },

  async update(id: string, data: Prisma.WorkoutSessionUpdateInput) {
    return prisma.workoutSession.update({
      where: { id },
      data,
      include: {
        exercises: {
          include: {
            exercise: true,
            sets: { orderBy: { setNumber: 'asc' } },
          },
          orderBy: { order: 'asc' },
        },
      },
    });
  },

  async complete(id: string) {
    const session = await prisma.workoutSession.findUnique({
      where: { id },
      include: {
        exercises: {
          include: { sets: true },
        },
      },
    });

    if (!session) throw new Error('Session not found');

    const completedExercises = session.exercises.filter(e => e.sets.some(s => s.completed));
    const totalVolume = session.exercises.reduce((sum, ex) =>
      sum + ex.sets.reduce((s, set) => s + (set.completed ? set.weight * set.reps : 0), 0), 0
    );
    const avgRPE = session.exercises.reduce((sum, ex) => {
      const completedSets = ex.sets.filter(s => s.completed && s.rpe);
      if (completedSets.length === 0) return sum;
      return sum + completedSets.reduce((s, set) => s + (set.rpe ?? 0), 0) / completedSets.length;
    }, 0) / (completedExercises.length || 1);

    const duration = session.startTime
      ? Math.round((new Date().getTime() - session.startTime.getTime()) / 60000)
      : session.duration;

    return prisma.workoutSession.update({
      where: { id },
      data: {
        completed: true,
        status: 'completed',
        endTime: new Date(),
        duration,
        volume: totalVolume,
        rpe: avgRPE,
      },
      include: {
        exercises: {
          include: {
            exercise: true,
            sets: { orderBy: { setNumber: 'asc' } },
          },
          orderBy: { order: 'asc' },
        },
      },
    });
  },

  async pause(id: string) {
    return prisma.workoutSession.update({
      where: { id },
      data: { status: 'paused' },
    });
  },

  async resume(id: string) {
    return prisma.workoutSession.update({
      where: { id },
      data: { status: 'active' },
    });
  },

  async recover(id: string) {
    // Find a paused/active session and mark as recovered
    return prisma.workoutSession.update({
      where: { id },
      data: { status: 'recovered' },
    });
  },

  async delete(id: string) {
    return prisma.workoutSession.delete({ where: { id } });
  },

  async addExercise(id: string, exerciseId: string, order: number, sets?: number) {
    const session = await this.getById(id);
    if (!session) throw new Error('Session not found');

    const newOrder = order ?? session.exercises.length + 1;

    // Shift existing exercises
    await prisma.workoutSessionExercise.updateMany({
      where: { sessionId: id, order: { gte: newOrder } },
      data: { order: { increment: 1 } },
    });

    const exerciseConfig = await prisma.exerciseConfig.findUnique({
      where: { profileId_exerciseId: { profileId: session.profileId, exerciseId } },
    });

    const defaultSets = sets ?? exerciseConfig?.defaultSets ?? 3;
    const defaultReps = exerciseConfig?.defaultReps ?? '8-12';
    const defaultRest = exerciseConfig?.defaultRest ?? 90;
    const defaultRPE = exerciseConfig?.defaultRPE ?? 8;

    return prisma.workoutSessionExercise.create({
      data: {
        sessionId: id,
        exerciseId,
        order: newOrder,
        notes: '',
        sets: {
          create: Array.from({ length: defaultSets }, (_, i) => ({
            setNumber: i + 1,
            weight: exerciseConfig?.defaultWeight ?? 0,
            reps: parseInt(defaultReps.split('-')[0]) || parseInt(defaultReps.split(',')[0]) || 8,
            rir: 2,
            rpe: defaultRPE,
            isWarmup: false,
          })),
        },
      },
      include: {
        exercise: true,
        sets: { orderBy: { setNumber: 'asc' } },
      },
    });
  },

  async removeExercise(sessionId: string, exerciseId: string) {
    const sessionExercise = await prisma.workoutSessionExercise.findFirst({
      where: { sessionId, exerciseId },
    });
    if (!sessionExercise) throw new Error('Exercise not found in session');

    // Delete the exercise and its sets
    await prisma.workoutSet.deleteMany({
      where: { sessionExerciseId: sessionExercise.id },
    });
    await prisma.workoutSessionExercise.delete({
      where: { id: sessionExercise.id },
    });

    // Reorder remaining exercises
    await prisma.workoutSessionExercise.updateMany({
      where: { sessionId, order: { gt: sessionExercise.order } },
      data: { order: { decrement: 1 } },
    });
  },

  async reorderExercises(sessionId: string, exerciseOrders: Array<{ id: string; order: number }>) {
    for (const { id, order } of exerciseOrders) {
      await prisma.workoutSessionExercise.update({
        where: { id },
        data: { order },
      });
    }
  },

  async updateSet(sessionExerciseId: string, setNumber: number, data: {
    weight?: number;
    reps?: number;
    rir?: number;
    rpe?: number;
    completed?: boolean;
    isWarmup?: boolean;
    notes?: string;
  }) {
    const updateData: any = { ...data };
    if (data.completed === true) {
      updateData.completedAt = new Date();
    } else if (data.completed === false) {
      updateData.completedAt = null;
    }

    return prisma.workoutSet.update({
      where: {
        sessionExerciseId_setNumber: {
          sessionExerciseId,
          setNumber,
        },
      },
      data: updateData,
    });
  },

  async addSet(sessionExerciseId: string) {
    const sets = await prisma.workoutSet.findMany({
      where: { sessionExerciseId },
      orderBy: { setNumber: 'asc' },
    });
    const nextSetNumber = sets.length + 1;
    const lastSet = sets[sets.length - 1];

    return prisma.workoutSet.create({
      data: {
        sessionExerciseId,
        setNumber: nextSetNumber,
        weight: lastSet?.weight ?? 0,
        reps: lastSet?.reps ?? 8,
        rir: lastSet?.rir ?? 2,
        rpe: lastSet?.rpe ?? 8,
        isWarmup: false,
        completed: false,
      },
    });
  },

  async removeSet(sessionExerciseId: string, setNumber: number) {
    await prisma.workoutSet.delete({
      where: {
        sessionExerciseId_setNumber: {
          sessionExerciseId,
          setNumber,
        },
      },
    });

    // Reorder remaining sets
    await prisma.workoutSet.updateMany({
      where: { sessionExerciseId, setNumber: { gt: setNumber } },
      data: { setNumber: { decrement: 1 } },
    });
  },

  async getPreviousPerformance(profileId: string, exerciseId: string, routineId?: string) {
    const where: Prisma.WorkoutSessionWhereInput = {
      profileId,
      completed: true,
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
