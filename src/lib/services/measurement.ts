import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';
import { parseDateKey, startOfLocalDay } from '@/lib/dates';

/** Numeric measurement columns with sane [min, max] ranges. */
export const MEASUREMENT_FIELDS = {
  weight: [20, 400],      // kg
  bodyFat: [2, 75],       // %
  muscleMass: [5, 200],   // kg
  chest: [30, 250],       // cm
  waist: [30, 250],
  hips: [30, 250],
  bicep: [10, 100],
  thigh: [20, 150],
  calf: [15, 100],
  neck: [15, 80],
  forearm: [10, 80],
  shoulder: [50, 250],
} as const;

export type MeasurementField = keyof typeof MEASUREMENT_FIELDS;
export const MEASUREMENT_FIELD_NAMES = Object.keys(MEASUREMENT_FIELDS) as MeasurementField[];

type MeasurementInput = Partial<Record<MeasurementField, number | null>> & {
  date?: Date;
  notes?: string | null;
};

/**
 * Whitelist + validate a measurement request body.
 * `partial` (PUT): only keys present are returned; null/'' clears a field.
 * Create: at least one numeric field is required; date defaults to today (local midnight).
 */
export function parseMeasurementInput(
  body: unknown,
  partial: boolean
): { data: MeasurementInput } | { error: string } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { error: 'Invalid request body' };
  const b = body as Record<string, unknown>;
  const data: MeasurementInput = {};

  for (const field of MEASUREMENT_FIELD_NAMES) {
    if (!(field in b)) continue;
    const raw = b[field];
    if (raw === null || raw === '' || raw === undefined) {
      if (partial) data[field] = null;
      continue;
    }
    const n = typeof raw === 'number' ? raw : typeof raw === 'string' ? Number(raw) : NaN;
    const [min, max] = MEASUREMENT_FIELDS[field];
    if (!Number.isFinite(n) || n < min || n > max) {
      return { error: `${field} must be a number between ${min} and ${max}` };
    }
    data[field] = Math.round(n * 100) / 100;
  }

  if ('date' in b && b.date !== undefined && b.date !== null && b.date !== '') {
    const d = parseDateKey(b.date);
    if (!d) return { error: 'date must be yyyy-mm-dd' };
    if (d.getTime() > Date.now() + 24 * 60 * 60 * 1000) return { error: 'date cannot be in the future' };
    data.date = d;
  } else if (!partial) {
    data.date = startOfLocalDay();
  }

  if ('notes' in b) {
    if (b.notes === null || b.notes === '') data.notes = null;
    else if (typeof b.notes === 'string') data.notes = b.notes.slice(0, 1000);
    else return { error: 'notes must be a string' };
  }

  if (!partial && !MEASUREMENT_FIELD_NAMES.some(f => typeof data[f] === 'number')) {
    return { error: 'Enter at least one measurement' };
  }
  if (partial && Object.keys(data).length === 0) return { error: 'No valid fields to update' };
  return { data };
}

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
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    });
  },

  async getLatest(profileId: string) {
    return prisma.measurement.findFirst({
      where: { profileId },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    });
  },

  async getById(id: string) {
    return prisma.measurement.findUnique({ where: { id } });
  },

  async create(profileId: string, data: MeasurementInput) {
    return prisma.measurement.create({ data: { ...data, profileId } });
  },

  async update(id: string, data: MeasurementInput) {
    return prisma.measurement.update({ where: { id }, data });
  },

  async delete(id: string) {
    return prisma.measurement.delete({ where: { id } });
  },

  async getWeightHistory(profileId: string, limit = 50) {
    return prisma.measurement.findMany({
      where: { profileId, weight: { not: null } },
      take: limit,
      orderBy: { date: 'desc' },
      select: { date: true, weight: true, bodyFat: true },
    }).then(rows => rows.reverse());
  },

  async getBodyFatHistory(profileId: string, limit = 50) {
    return prisma.measurement.findMany({
      where: { profileId, bodyFat: { not: null } },
      take: limit,
      orderBy: { date: 'desc' },
      select: { date: true, bodyFat: true, weight: true },
    }).then(rows => rows.reverse());
  },

  async getMeasurementsHistory(profileId: string, fields: string[], limit = 50) {
    const select: Record<string, boolean> = { date: true };
    for (const field of fields) select[field] = true;

    return prisma.measurement.findMany({
      where: { profileId },
      take: limit,
      orderBy: { date: 'desc' },
      select,
    }).then(rows => rows.reverse());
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