import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';

export const workoutService = {
  async getAll(profileId: string, options?: {
    take?: number;
    skip?: number;
    orderBy?: Prisma.WorkoutOrderByWithRelationInput;
    where?: Prisma.WorkoutWhereInput;
  }) {
    return prisma.workout.findMany({
      where: { profileId, ...options?.where },
      take: options?.take,
      skip: options?.skip,
      orderBy: options?.orderBy ?? { date: 'desc' },
      include: {
        exercises: {
          include: { exercise: true },
          orderBy: { order: 'asc' },
        },
      },
    });
  },

  async getById(id: string) {
    return prisma.workout.findUnique({
      where: { id },
      include: {
        exercises: {
          include: { exercise: true },
          orderBy: { order: 'asc' },
        },
      },
    });
  },

  async getRecent(profileId: string, limit = 5) {
    return prisma.workout.findMany({
      where: { profileId },
      take: limit,
      orderBy: { date: 'desc' },
      include: {
        exercises: {
          include: { exercise: true },
          orderBy: { order: 'asc' },
        },
      },
    });
  },

  async create(profileId: string, data: Prisma.WorkoutUncheckedCreateInput) {
    return prisma.workout.create({
      data: { ...data, profileId },
      include: {
        exercises: {
          include: { exercise: true },
          orderBy: { order: 'asc' },
        },
      },
    });
  },

  async update(id: string, data: Prisma.WorkoutUpdateInput) {
    return prisma.workout.update({
      where: { id },
      data,
      include: {
        exercises: {
          include: { exercise: true },
          orderBy: { order: 'asc' },
        },
      },
    });
  },

  async delete(id: string) {
    return prisma.workout.delete({ where: { id } });
  },

  async getStats(profileId: string) {
    const [total, completed, totalVolume, avgDuration, avgRPE] = await Promise.all([
      prisma.workout.count({ where: { profileId } }),
      prisma.workout.count({ where: { profileId, completed: true } }),
      prisma.workout.aggregate({
        where: { profileId, completed: true },
        _sum: { volume: true },
      }),
      prisma.workout.aggregate({
        where: { profileId, completed: true },
        _avg: { duration: true },
      }),
      prisma.workout.aggregate({
        where: { profileId, completed: true },
        _avg: { rpe: true },
      }),
    ]);

    return {
      totalWorkouts: total,
      completedWorkouts: completed,
      totalVolume: totalVolume._sum.volume ?? 0,
      avgDuration: Math.round(avgDuration._avg.duration ?? 0),
      avgRPE: Number(avgRPE._avg.rpe?.toFixed(1) ?? 0),
    };
  },

  async getThisWeek(profileId: string) {
    const startOfWeek = new Date();
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
    startOfWeek.setHours(0, 0, 0, 0);

    return prisma.workout.findMany({
      where: {
        profileId,
        date: { gte: startOfWeek },
      },
      orderBy: { date: 'asc' },
      include: {
        exercises: { include: { exercise: true } },
      },
    });
  },
};