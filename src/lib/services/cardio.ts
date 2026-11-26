import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';

export const cardioService = {
  async getAll(userId: string, options?: {
    type?: string;
    startDate?: Date;
    endDate?: Date;
    take?: number;
    skip?: number;
  }) {
    const where: Prisma.CardioSessionWhereInput = { userId };
    if (options?.type) where.type = options.type;
    if (options?.startDate || options?.endDate) {
      where.date = {
        ...(options.startDate ? { gte: options.startDate } : {}),
        ...(options.endDate ? { lte: options.endDate } : {}),
      };
    }

    return prisma.cardioSession.findMany({
      where,
      take: options?.take,
      skip: options?.skip,
      orderBy: { date: 'desc' },
    });
  },

  async getById(id: string) {
    return prisma.cardioSession.findUnique({ where: { id } });
  },

  async create(userId: string, data: Prisma.CardioSessionUncheckedCreateInput) {
    return prisma.cardioSession.create({ data: { ...data, userId } });
  },

  async update(id: string, data: Prisma.CardioSessionUpdateInput) {
    return prisma.cardioSession.update({ where: { id }, data });
  },

  async delete(id: string) {
    return prisma.cardioSession.delete({ where: { id } });
  },

  async getStats(userId: string, startDate?: Date, endDate?: Date) {
    const where: Prisma.CardioSessionWhereInput = { userId, completed: true };
    if (startDate || endDate) {
      where.date = {
        ...(startDate ? { gte: startDate } : {}),
        ...(endDate ? { lte: endDate } : {}),
      };
    }

    const sessions = await prisma.cardioSession.findMany({
      where,
      select: { duration: true, distance: true, calories: true, avgHeartRate: true },
    });

    const totalDuration = sessions.reduce((a, s) => a + s.duration, 0);
    const totalDistance = sessions.reduce((a, s) => a + (s.distance ?? 0), 0);
    const totalCalories = sessions.reduce((a, s) => a + (s.calories ?? 0), 0);
    const avgHR = sessions.filter(s => s.avgHeartRate).reduce((a, s) => a + (s.avgHeartRate ?? 0), 0) /
      Math.max(1, sessions.filter(s => s.avgHeartRate).length);

    return {
      totalSessions: sessions.length,
      totalDuration,
      totalDistance: Number(totalDistance.toFixed(1)),
      totalCalories,
      avgHeartRate: Math.round(avgHR),
    };
  },

  async getWeeklyStats(userId: string) {
    const startOfWeek = new Date();
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
    startOfWeek.setHours(0, 0, 0, 0);

    return this.getStats(userId, startOfWeek);
  },
};