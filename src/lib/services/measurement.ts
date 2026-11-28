import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';

export const measurementService = {
  async getAll(profileId: string, options?: {
    startDate?: Date;
    endDate?: Date;
    take?: number;
    skip?: number;
  }) {
    const where: Prisma.MeasurementWhereInput = { profileId };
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

  async getLatest(profileId: string) {
    return prisma.measurement.findFirst({
      where: { profileId },
      orderBy: { date: 'desc' },
    });
  },

  async getById(id: string) {
    return prisma.measurement.findUnique({ where: { id } });
  },

  async create(profileId: string, data: Prisma.MeasurementUncheckedCreateInput) {
    return prisma.measurement.create({ data: { ...data, profileId } });
  },

  async update(id: string, data: Prisma.MeasurementUpdateInput) {
    return prisma.measurement.update({ where: { id }, data });
  },

  async delete(id: string) {
    return prisma.measurement.delete({ where: { id } });
  },

  async getWeightHistory(profileId: string, limit = 50) {
    return prisma.measurement.findMany({
      where: { profileId, weight: { not: null } },
      take: limit,
      orderBy: { date: 'asc' },
      select: { date: true, weight: true, bodyFat: true },
    });
  },

  async getBodyFatHistory(profileId: string, limit = 50) {
    return prisma.measurement.findMany({
      where: { profileId, bodyFat: { not: null } },
      take: limit,
      orderBy: { date: 'asc' },
      select: { date: true, bodyFat: true, weight: true },
    });
  },

  async getMeasurementsHistory(profileId: string, fields: string[], limit = 50) {
    const select: Record<string, boolean> = { date: true };
    for (const field of fields) select[field] = true;

    return prisma.measurement.findMany({
      where: { profileId },
      take: limit,
      orderBy: { date: 'asc' },
      select,
    });
  },

  // Weight Tracking with 7-day rolling average
  async getWeightStats(profileId: string, startDate?: Date, endDate?: Date) {
    const where: Prisma.MeasurementWhereInput = { profileId, weight: { not: null } };
    if (startDate || endDate) {
      where.date = {
        ...(startDate ? { gte: startDate } : {}),
        ...(endDate ? { lte: endDate } : {}),
      };
    }

    const entries = await prisma.measurement.findMany({
      where,
      orderBy: { date: 'asc' },
      select: { date: true, weight: true, bodyFat: true },
    });

    if (entries.length === 0) {
      return {
        currentWeight: null,
        startWeight: null,
        totalChange: 0,
        avgWeight: 0,
        rollingAvg7: null,
        trend: 'stable' as 'up' | 'down' | 'stable',
        weeklyRate: 0,
        entries: [],
      };
    }

    const currentWeight = entries[entries.length - 1].weight!;
    const startWeight = entries[0].weight!;
    const totalChange = Number((currentWeight - startWeight).toFixed(1));
    const avgWeight = Number((entries.reduce((a, e) => a + (e.weight ?? 0), 0) / entries.length).toFixed(1));

    // 7-day rolling average
    const last7Days = entries.slice(-7);
    const rollingAvg7 = last7Days.length > 0
      ? Number((last7Days.reduce((a, e) => a + (e.weight ?? 0), 0) / last7Days.length).toFixed(1))
      : null;

    // Weekly rate (kg/week)
    const daysSpan = (entries[entries.length - 1].date.getTime() - entries[0].date.getTime()) / (1000 * 60 * 60 * 24);
    const weeksSpan = Math.max(1, daysSpan / 7);
    const weeklyRate = Number((totalChange / weeksSpan).toFixed(2));

    // Trend analysis
    const mid = Math.floor(entries.length / 2);
    const firstHalf = entries.slice(0, mid);
    const secondHalf = entries.slice(mid);
    const firstAvg = firstHalf.length > 0
      ? firstHalf.reduce((a, e) => a + (e.weight ?? 0), 0) / firstHalf.length
      : 0;
    const secondAvg = secondHalf.length > 0
      ? secondHalf.reduce((a, e) => a + (e.weight ?? 0), 0) / secondHalf.length
      : 0;

    let trend: 'up' | 'down' | 'stable' = 'stable';
    if (secondAvg > firstAvg * 1.01) trend = 'up';
    else if (secondAvg < firstAvg * 0.99) trend = 'down';

    return {
      currentWeight,
      startWeight,
      totalChange,
      avgWeight,
      rollingAvg7,
      trend,
      weeklyRate,
      entries: entries.map(e => ({ date: e.date, weight: e.weight, bodyFat: e.bodyFat })),
    };
  },

  async getWeightRollingAverage(profileId: string, days = 7) {
    const entries = await prisma.measurement.findMany({
      where: { profileId, weight: { not: null } },
      orderBy: { date: 'desc' },
      take: days,
      select: { date: true, weight: true },
    });

    if (entries.length === 0) return null;

    return Number((entries.reduce((a, e) => a + (e.weight ?? 0), 0) / entries.length).toFixed(1));
  },

  // Body Fat Tracking
  async getBodyFatStats(profileId: string, startDate?: Date, endDate?: Date) {
    const where: Prisma.MeasurementWhereInput = { profileId, bodyFat: { not: null } };
    if (startDate || endDate) {
      where.date = {
        ...(startDate ? { gte: startDate } : {}),
        ...(endDate ? { lte: endDate } : {}),
      };
    }

    const entries = await prisma.measurement.findMany({
      where,
      orderBy: { date: 'asc' },
      select: { date: true, bodyFat: true, weight: true },
    });

    if (entries.length === 0) {
      return {
        currentBodyFat: null,
        startBodyFat: null,
        totalChange: 0,
        avgBodyFat: 0,
        trend: 'stable' as 'up' | 'down' | 'stable',
        entries: [],
      };
    }

    const currentBodyFat = entries[entries.length - 1].bodyFat!;
    const startBodyFat = entries[0].bodyFat!;
    const totalChange = Number((currentBodyFat - startBodyFat).toFixed(1));
    const avgBodyFat = Number((entries.reduce((a, e) => a + (e.bodyFat ?? 0), 0) / entries.length).toFixed(1));

    const mid = Math.floor(entries.length / 2);
    const firstHalf = entries.slice(0, mid);
    const secondHalf = entries.slice(mid);
    const firstAvg = firstHalf.length > 0
      ? firstHalf.reduce((a, e) => a + (e.bodyFat ?? 0), 0) / firstHalf.length
      : 0;
    const secondAvg = secondHalf.length > 0
      ? secondHalf.reduce((a, e) => a + (e.bodyFat ?? 0), 0) / secondHalf.length
      : 0;

    let trend: 'up' | 'down' | 'stable' = 'stable';
    if (secondAvg > firstAvg * 1.01) trend = 'up';
    else if (secondAvg < firstAvg * 0.99) trend = 'down';

    return {
      currentBodyFat,
      startBodyFat,
      totalChange,
      avgBodyFat,
      trend,
      entries: entries.map(e => ({ date: e.date, bodyFat: e.bodyFat, weight: e.weight })),
    };
  },
};