import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';

const MET_VALUES: Record<string, number> = {
  walking: 3.5,
  running: 8.0,
  treadmill: 7.0,
  incline_walking: 5.5,
  cycling: 7.5,
  stationary_cycling: 6.0,
  stair_climber: 9.0,
  elliptical: 5.5,
  rowing: 7.0,
  swimming: 8.0,
  hiit: 10.0,
  custom: 5.0,
};

function estimateCalories(
  type: string,
  durationMinutes: number,
  weightKg: number,
  speedKmh?: number,
  incline?: number,
  resistance?: number
): number {
  let met = MET_VALUES[type] || MET_VALUES.custom;

  // Adjust MET based on speed for running/cycling
  if (speedKmh && (type === 'running' || type === 'cycling' || type === 'stationary_cycling')) {
    if (type === 'running') {
      met = Math.max(6.0, speedKmh * 1.2);
    } else if (type === 'cycling' || type === 'stationary_cycling') {
      met = Math.max(4.0, speedKmh * 0.8);
    }
  }

  // Adjust for incline (treadmill)
  if (incline && type === 'incline_walking') {
    met += incline * 0.5;
  }

  // Adjust for resistance
  if (resistance && (type === 'stationary_cycling' || type === 'elliptical' || type === 'stair_climber' || type === 'rowing')) {
    met += resistance * 0.3;
  }

  // Calories = MET × weight(kg) × time(hours)
  return Math.round(met * weightKg * (durationMinutes / 60));
}

function estimatePace(speedKmh?: number, durationSec?: number, distanceKm?: number): number | undefined {
  if (speedKmh && speedKmh > 0) {
    return 60 / speedKmh; // min/km
  }
  if (durationSec && distanceKm && distanceKm > 0) {
    return (durationSec / 60) / distanceKm; // min/km
  }
  return undefined;
}

export const cardioService = {
  async getAll(profileId: string, options?: {
    type?: string;
    startDate?: Date;
    endDate?: Date;
    take?: number;
    skip?: number;
  }) {
    const where: Prisma.CardioSessionWhereInput = { profileId };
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

  async create(profileId: string, data: Prisma.CardioSessionUncheckedCreateInput & { userWeight?: number }) {
    const { userWeight, ...sessionData } = data;
    const durationMin = (sessionData.duration ?? 0) / 60;
    const estimatedCalories = userWeight && sessionData.type
      ? estimateCalories(
          sessionData.type as string,
          durationMin,
          userWeight,
          sessionData.speed as number,
          sessionData.incline as number,
          sessionData.resistance as number
        )
      : sessionData.estimatedCalories ?? sessionData.calories;

    const pace = estimatePace(
      sessionData.speed as number,
      sessionData.duration as number,
      sessionData.distance as number
    );

    return prisma.cardioSession.create({
      data: {
        ...sessionData,
        profileId,
        estimatedCalories: estimatedCalories ?? null,
        pace: pace ?? null,
      },
    });
  },

  async update(id: string, data: Prisma.CardioSessionUpdateInput & { userWeight?: number }) {
    const { userWeight, ...updateData } = data;
    const existing = await prisma.cardioSession.findUnique({ where: { id } });
    if (!existing) throw new Error('Cardio session not found');

    const type = (updateData.type as string) ?? existing.type;
    const duration = (updateData.duration as number) ?? existing.duration;
    const durationMin = duration / 60;
    const speed = (updateData.speed as number) ?? existing.speed;
    const incline = (updateData.incline as number) ?? existing.incline;
    const resistance = (updateData.resistance as number) ?? existing.resistance;

    let estimatedCalories = existing.estimatedCalories;
    if (userWeight && type) {
      estimatedCalories = estimateCalories(type, durationMin, userWeight, speed, incline, resistance);
    }

    const pace = estimatePace(speed, duration, (updateData.distance as number) ?? existing.distance);

    return prisma.cardioSession.update({
      where: { id },
      data: {
        ...updateData,
        estimatedCalories,
        pace,
      },
    });
  },

  async delete(id: string) {
    return prisma.cardioSession.delete({ where: { id } });
  },

  async getStats(profileId: string, startDate?: Date, endDate?: Date) {
    const where: Prisma.CardioSessionWhereInput = { profileId, completed: true };
    if (startDate || endDate) {
      where.date = {
        ...(startDate ? { gte: startDate } : {}),
        ...(endDate ? { lte: endDate } : {}),
      };
    }

    const sessions = await prisma.cardioSession.findMany({
      where,
      select: { duration: true, distance: true, calories: true, avgHeartRate: true, estimatedCalories: true },
    });

    const totalDuration = sessions.reduce((a, s) => a + s.duration, 0);
    const totalDistance = sessions.reduce((a, s) => a + (s.distance ?? 0), 0);
    const totalCalories = sessions.reduce((a, s) => a + (s.estimatedCalories ?? s.calories ?? 0), 0);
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

  async getWeeklyStats(profileId: string) {
    const startOfWeek = new Date();
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
    startOfWeek.setHours(0, 0, 0, 0);

    return this.getStats(profileId, startOfWeek);
  },

  async getMonthlyStats(profileId: string) {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    return this.getStats(profileId, startOfMonth);
  },

  async getTypeBreakdown(profileId: string, startDate?: Date, endDate?: Date) {
    const where: Prisma.CardioSessionWhereInput = { profileId, completed: true };
    if (startDate || endDate) {
      where.date = {
        ...(startDate ? { gte: startDate } : {}),
        ...(endDate ? { lte: endDate } : {}),
      };
    }

    const sessions = await prisma.cardioSession.findMany({ where });

    const breakdown: Record<string, { count: number; totalDuration: number; totalDistance: number; totalCalories: number }> = {};

    for (const s of sessions) {
      if (!breakdown[s.type]) {
        breakdown[s.type] = { count: 0, totalDuration: 0, totalDistance: 0, totalCalories: 0 };
      }
      breakdown[s.type].count++;
      breakdown[s.type].totalDuration += s.duration;
      breakdown[s.type].totalDistance += s.distance ?? 0;
      breakdown[s.type].totalCalories += s.estimatedCalories ?? s.calories ?? 0;
    }

    return breakdown;
  },

  estimateCalories,
  estimatePace,
};