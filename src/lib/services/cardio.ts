import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';
import { parseDateKey, startOfLocalDay, addDays } from '@/lib/dates';

export const CARDIO_TYPES = [
  'walking', 'running', 'treadmill', 'incline_walking', 'cycling', 'stationary_cycling',
  'stair_climber', 'elliptical', 'rowing', 'swimming', 'hiit', 'custom',
] as const;

import { MET_VALUES, getMet, estimateCalories } from '@/app/(dashboard)/cardio/met';

export { MET_VALUES, getMet, estimateCalories };

/** Pace in min/km. Prefers actual duration/distance; falls back to speed. */
export function estimatePace(speedKmh?: number | null, durationSec?: number | null, distanceKm?: number | null): number | null {
  if (durationSec && durationSec > 0 && distanceKm && distanceKm > 0) {
    return Math.round(((durationSec / 60) / distanceKm) * 100) / 100;
  }
  if (speedKmh && speedKmh > 0) {
    return Math.round((60 / speedKmh) * 100) / 100;
  }
  return null;
}

export class CardioValidationError extends Error {}

const NUM_FIELDS: Record<string, { range: [number, number]; int?: boolean }> = {
  duration: { range: [1, 24 * 3600], int: true },
  distance: { range: [0, 1000] },
  speed: { range: [0, 100] },
  incline: { range: [-10, 40] },
  resistance: { range: [0, 50], int: true },
  calories: { range: [0, 10000], int: true },
  avgHeartRate: { range: [30, 250], int: true },
  maxHeartRate: { range: [30, 250], int: true },
  minHeartRate: { range: [30, 250], int: true },
};

export interface CardioInput {
  type?: string;
  name?: string | null;
  date?: Date;
  duration?: number;
  distance?: number | null;
  speed?: number | null;
  incline?: number | null;
  resistance?: number | null;
  calories?: number | null;
  avgHeartRate?: number | null;
  maxHeartRate?: number | null;
  minHeartRate?: number | null;
  notes?: string | null;
  completed?: boolean;
}

/** Whitelist + validate a request body. `partial` allows omitted fields (for updates). */
export function parseCardioInput(body: unknown, partial: boolean): CardioInput {
  if (!body || typeof body !== 'object') throw new CardioValidationError('Invalid request body');
  const b = body as Record<string, unknown>;
  const out: CardioInput = {};

  if (b.type !== undefined) {
    if (typeof b.type !== 'string' || !(CARDIO_TYPES as readonly string[]).includes(b.type)) {
      throw new CardioValidationError(`type must be one of: ${CARDIO_TYPES.join(', ')}`);
    }
    out.type = b.type;
  } else if (!partial) {
    throw new CardioValidationError('type is required');
  }

  for (const key of ['name', 'notes'] as const) {
    if (b[key] === undefined) continue;
    if (b[key] === null || b[key] === '') { out[key] = null; continue; }
    if (typeof b[key] !== 'string') throw new CardioValidationError(`${key} must be a string`);
    out[key] = (b[key] as string).trim().slice(0, key === 'name' ? 100 : 2000);
  }

  if (b.date !== undefined) {
    const d = parseDateKey(b.date);
    if (!d) throw new CardioValidationError('date is invalid');
    out.date = d;
  }

  const nums = out as Record<string, unknown>;
  for (const [key, spec] of Object.entries(NUM_FIELDS)) {
    const raw = b[key];
    if (raw === undefined) continue;
    if (raw === null || raw === '') {
      if (key === 'duration') throw new CardioValidationError('duration is required');
      nums[key] = null;
      continue;
    }
    const n = typeof raw === 'number' ? raw : typeof raw === 'string' ? Number(raw) : NaN;
    if (!Number.isFinite(n) || n < spec.range[0] || n > spec.range[1]) {
      throw new CardioValidationError(`${key} must be a number between ${spec.range[0]} and ${spec.range[1]}`);
    }
    nums[key] = spec.int ? Math.round(n) : n;
  }
  if (!partial && out.duration === undefined) throw new CardioValidationError('duration (seconds) is required');

  if (b.completed !== undefined) {
    if (typeof b.completed !== 'boolean') throw new CardioValidationError('completed must be a boolean');
    out.completed = b.completed;
  }

  return out;
}

/** Pace and calorie estimate derived from the (merged) session values. */
function derive(
  s: { type: string; duration: number; distance?: number | null; speed?: number | null; incline?: number | null; resistance?: number | null },
  userWeight?: number | null
) {
  // Average speed for MET adjustment: user speed, else distance / time.
  const avgSpeed = s.speed && s.speed > 0
    ? s.speed
    : s.distance && s.distance > 0 && s.duration > 0
      ? s.distance / (s.duration / 3600)
      : null;
  const pace = estimatePace(s.speed, s.duration, s.distance);
  const estimatedCalories = userWeight && userWeight > 0
    ? estimateCalories(s.type, s.duration / 60, userWeight, avgSpeed, s.incline, s.resistance)
    : null;
  return { pace, avgPace: pace, estimatedCalories };
}

/** Calories to report: the user-entered value wins over the estimate. */
export function sessionCalories(s: { calories: number | null; estimatedCalories: number | null }): number {
  return s.calories ?? s.estimatedCalories ?? 0;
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

  async create(profileId: string, input: CardioInput, userWeight?: number | null) {
    if (!input.type || input.duration === undefined) throw new CardioValidationError('type and duration are required');
    const d = derive({ ...input, type: input.type, duration: input.duration }, userWeight);
    return prisma.cardioSession.create({
      data: {
        type: input.type,
        name: input.name ?? null,
        date: input.date ?? new Date(),
        duration: input.duration,
        distance: input.distance ?? null,
        speed: input.speed ?? null,
        incline: input.incline ?? null,
        resistance: input.resistance ?? null,
        calories: input.calories ?? null,
        avgHeartRate: input.avgHeartRate ?? null,
        maxHeartRate: input.maxHeartRate ?? null,
        minHeartRate: input.minHeartRate ?? null,
        notes: input.notes ?? null,
        completed: input.completed ?? true,
        profileId,
        ...d,
      },
    });
  },

  async update(id: string, input: CardioInput, userWeight?: number | null) {
    const existing = await prisma.cardioSession.findUnique({ where: { id } });
    if (!existing) throw new Error('Cardio session not found');

    const d = derive({
      type: input.type ?? existing.type,
      duration: input.duration ?? existing.duration,
      distance: input.distance !== undefined ? input.distance : existing.distance,
      speed: input.speed !== undefined ? input.speed : existing.speed,
      incline: input.incline !== undefined ? input.incline : existing.incline,
      resistance: input.resistance !== undefined ? input.resistance : existing.resistance,
    }, userWeight);

    return prisma.cardioSession.update({
      where: { id },
      data: {
        ...input,
        ...d,
        estimatedCalories: d.estimatedCalories ?? existing.estimatedCalories,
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
      select: { duration: true, distance: true, calories: true, avgHeartRate: true, maxHeartRate: true, estimatedCalories: true },
    });

    const totalDuration = sessions.reduce((a, s) => a + s.duration, 0);
    const totalDistance = sessions.reduce((a, s) => a + (s.distance ?? 0), 0);
    const totalCalories = sessions.reduce((a, s) => a + sessionCalories(s), 0);
    const withHr = sessions.filter(s => s.avgHeartRate);
    const avgHR = withHr.length ? withHr.reduce((a, s) => a + (s.avgHeartRate ?? 0), 0) / withHr.length : 0;
    const peakHR = sessions.reduce((a, s) => Math.max(a, s.maxHeartRate ?? 0), 0);

    return {
      totalSessions: sessions.length,
      totalDuration,
      totalDistance: Number(totalDistance.toFixed(1)),
      totalCalories,
      avgHeartRate: Math.round(avgHR),
      peakHeartRate: peakHR,
    };
  },

  /** Current week, Monday-start, local time. */
  async getWeeklyStats(profileId: string) {
    const today = startOfLocalDay();
    const startOfWeek = addDays(today, -((today.getDay() + 6) % 7));
    return this.getStats(profileId, startOfWeek);
  },

  async getMonthlyStats(profileId: string) {
    const now = new Date();
    return this.getStats(profileId, new Date(now.getFullYear(), now.getMonth(), 1));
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
      breakdown[s.type].totalCalories += sessionCalories(s);
    }

    return breakdown;
  },

  estimateCalories,
  estimatePace,
};
