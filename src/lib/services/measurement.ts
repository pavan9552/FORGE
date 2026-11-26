import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';

export const measurementService = {
  async getAll(userId: string, options?: {
    startDate?: Date;
    endDate?: Date;
    take?: number;
    skip?: number;
  }) {
    const where: Prisma.MeasurementWhereInput = { userId };
    if (options?.startDate || options?.endDate) {
      where.date = {
        ...(options.startDate ? { gte: options.startDate } : {}),
        ...(options.endDate ? { lte: options.endDate } : {}),
      };
    }

    return prisma.measurement.findMany({
      where,
      take: options?.take,
      skip: options?.skip,
      orderBy: { date: 'desc' },
    });
  },

  async getLatest(userId: string) {
    return prisma.measurement.findFirst({
      where: { userId },
      orderBy: { date: 'desc' },
    });
  },

  async getById(id: string) {
    return prisma.measurement.findUnique({ where: { id } });
  },

  async create(userId: string, data: Prisma.MeasurementUncheckedCreateInput) {
    return prisma.measurement.create({ data: { ...data, userId } });
  },

  async update(id: string, data: Prisma.MeasurementUpdateInput) {
    return prisma.measurement.update({ where: { id }, data });
  },

  async delete(id: string) {
    return prisma.measurement.delete({ where: { id } });
  },

  async getWeightHistory(userId: string, limit = 50) {
    return prisma.measurement.findMany({
      where: { userId, weight: { not: null } },
      take: limit,
      orderBy: { date: 'asc' },
      select: { date: true, weight: true, bodyFat: true },
    });
  },

  async getBodyFatHistory(userId: string, limit = 50) {
    return prisma.measurement.findMany({
      where: { userId, bodyFat: { not: null } },
      take: limit,
      orderBy: { date: 'asc' },
      select: { date: true, bodyFat: true, weight: true },
    });
  },

  async getMeasurementsHistory(userId: string, fields: string[], limit = 50) {
    const select: Record<string, boolean> = { date: true };
    for (const field of fields) select[field] = true;

    return prisma.measurement.findMany({
      where: { userId },
      take: limit,
      orderBy: { date: 'asc' },
      select,
    });
  },
};