import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';

export const recordService = {
  async getAll(userId: string, exerciseId?: string) {
    return prisma.personalRecord.findMany({
      where: { userId, ...(exerciseId ? { exerciseId } : {}) },
      orderBy: { date: 'desc' },
      include: { exercise: true, workout: true },
    });
  },

  async getByExercise(userId: string, exerciseId: string) {
    return prisma.personalRecord.findMany({
      where: { userId, exerciseId },
      orderBy: [{ type: 'asc' }, { value: 'desc' }],
      include: { exercise: true, workout: true },
    });
  },

  async getBestByType(userId: string, exerciseId: string, type: string) {
    return prisma.personalRecord.findFirst({
      where: { userId, exerciseId, type },
      orderBy: { value: 'desc' },
      include: { exercise: true, workout: true },
    });
  },

  async create(userId: string, data: Prisma.PersonalRecordUncheckedCreateInput) {
    return prisma.personalRecord.create({
      data: { ...data, userId },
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

  async checkAndUpdatePR(userId: string, workoutId: string, exerciseId: string, sets: Array<{
    weight: number;
    reps: number;
    rpe?: number;
  }>) {
    const exercise = await prisma.exercise.findUnique({ where: { id: exerciseId } });
    if (!exercise) return [];

    const newRecords: Array<{ type: string; value: number; unit: string }> = [];

    // Max weight
    const maxWeight = Math.max(...sets.map(s => s.weight));
    const currentMaxWeight = await this.getBestByType(userId, exerciseId, 'max_weight');
    if (!currentMaxWeight || maxWeight > currentMaxWeight.value) {
      await this.create(userId, {
        userId,
        exerciseId,
        type: 'max_weight',
        value: maxWeight,
        unit: 'kg',
        workoutId,
      });
      newRecords.push({ type: 'max_weight', value: maxWeight, unit: 'kg' });
    }

    // Max reps (at any weight)
    const maxReps = Math.max(...sets.map(s => s.reps));
    const currentMaxReps = await this.getBestByType(userId, exerciseId, 'max_reps');
    if (!currentMaxReps || maxReps > currentMaxReps.value) {
      await this.create(userId, {
        userId,
        exerciseId,
        type: 'max_reps',
        value: maxReps,
        unit: 'reps',
        workoutId,
      });
      newRecords.push({ type: 'max_reps', value: maxReps, unit: 'reps' });
    }

    // Max volume (single set)
    const maxVolume = Math.max(...sets.map(s => s.weight * s.reps));
    const currentMaxVolume = await this.getBestByType(userId, exerciseId, 'max_volume');
    if (!currentMaxVolume || maxVolume > currentMaxVolume.value) {
      await this.create(userId, {
        userId,
        exerciseId,
        type: 'max_volume',
        value: maxVolume,
        unit: 'kg_total',
        workoutId,
      });
      newRecords.push({ type: 'max_volume', value: maxVolume, unit: 'kg_total' });
    }

    return newRecords;
  },
};