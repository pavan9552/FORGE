import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';

export const recordService = {
  async getAll(profileId: string, exerciseId?: string) {
    return prisma.personalRecord.findMany({
      where: { profileId, ...(exerciseId ? { exerciseId } : {}) },
      orderBy: { date: 'desc' },
      include: { exercise: true, workout: true },
    });
  },

  async getByExercise(profileId: string, exerciseId: string) {
    return prisma.personalRecord.findMany({
      where: { profileId, exerciseId },
      orderBy: [{ type: 'asc' }, { value: 'desc' }],
      include: { exercise: true, workout: true },
    });
  },

  async getBestByType(profileId: string, exerciseId: string, type: string) {
    return prisma.personalRecord.findFirst({
      where: { profileId, exerciseId, type },
      orderBy: { value: 'desc' },
      include: { exercise: true, workout: true },
    });
  },

  async create(profileId: string, data: Prisma.PersonalRecordUncheckedCreateInput) {
    return prisma.personalRecord.create({
      data: { ...data, profileId },
      include: { exercise: true, workout: true },
    });
  },

  async update(id: string, data: Prisma.PersonalRecordUpdateInput) {
    return prisma.personalRecord.update({
      where: { id },
      data,
      include: { exercise: true, workout: true },
    });
  },

  async delete(id: string) {
    return prisma.personalRecord.delete({ where: { id } });
  },

  /**
   * Compare a set list against stored bests and create PersonalRecord rows for
   * any new max weight / max reps / max single-set volume. Zero values are
   * ignored (e.g. bodyweight sets do not create a 0 kg "max weight" record).
   * `workoutId` references the legacy Workout table; pass null for sessions.
   */
  async checkAndUpdatePR(profileId: string, workoutId: string | null, exerciseId: string, sets: Array<{
    weight: number;
    reps: number;
    rpe?: number;
  }>, options?: { date?: Date; notes?: string; excludeSessionId?: string }) {
    if (sets.length === 0) return [];
    const exercise = await prisma.exercise.findUnique({ where: { id: exerciseId } });
    if (!exercise) return [];

    // Bests already achieved in earlier completed sessions, so a first PR check
    // does not label a lighter lift as a record when no PR rows exist yet.
    const history = await prisma.workoutSet.findMany({
      where: {
        completed: true,
        isWarmup: false,
        sessionExercise: {
          exerciseId,
          session: {
            profileId,
            OR: [{ completed: true }, { status: 'completed' }],
            ...(options?.excludeSessionId ? { id: { not: options.excludeSessionId } } : {}),
          },
        },
      },
      select: { weight: true, reps: true },
    });
    const historical: Record<string, number> = {
      max_weight: history.reduce((m, h) => Math.max(m, h.weight), 0),
      max_reps: history.reduce((m, h) => Math.max(m, h.reps), 0),
      max_volume: history.reduce((m, h) => Math.max(m, h.weight * h.reps), 0),
    };

    const newRecords: Array<{ type: string; value: number; unit: string }> = [];
    const candidates: Array<{ type: string; value: number; unit: string }> = [
      { type: 'max_weight', value: Math.max(...sets.map(s => s.weight)), unit: 'kg' },
      { type: 'max_reps', value: Math.max(...sets.map(s => s.reps)), unit: 'reps' },
      { type: 'max_volume', value: Math.max(...sets.map(s => s.weight * s.reps)), unit: 'kg_total' },
    ];

    for (const candidate of candidates) {
      if (!Number.isFinite(candidate.value) || candidate.value <= 0) continue;
      const current = await this.getBestByType(profileId, exerciseId, candidate.type);
      const baseline = Math.max(current?.value ?? 0, historical[candidate.type] ?? 0);
      if (candidate.value > baseline) {
        await prisma.personalRecord.create({
          data: {
            profileId,
            exerciseId,
            type: candidate.type,
            value: candidate.value,
            unit: candidate.unit,
            workoutId,
            ...(options?.date ? { date: options.date } : {}),
            notes: options?.notes ?? null,
          },
        });
        newRecords.push(candidate);
      }
    }

    return newRecords;
  },
};
