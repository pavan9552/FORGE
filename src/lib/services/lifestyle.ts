import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';
import { addDays, endOfLocalDay, isDateKey, parseDateKey, startOfLocalDay } from '@/lib/dates';

/* ------------------------------------------------------------------ */
/* Input validation helpers (shared by the lifestyle API routes)       */
/* ------------------------------------------------------------------ */

/** Thrown for invalid client input; routes map it to HTTP 400. */
export class LifestyleInputError extends Error {}

type Body = Record<string, unknown>;

export function asLifestyleBody(body: unknown): Body {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new LifestyleInputError('Request body must be a JSON object');
  }
  return body as Body;
}

/**
 * Calendar day from a `yyyy-mm-dd` key (local midnight). Missing -> today.
 * Full ISO timestamps are accepted and snapped to their LOCAL day.
 */
export function parseLifestyleDay(value: unknown, field = 'date'): Date {
  if (value === undefined || value === null || value === '') return startOfLocalDay();
  const d = parseDateKey(value);
  if (!d) throw new LifestyleInputError(`${field} must be a yyyy-mm-dd date`);
  return startOfLocalDay(d);
}

/** Optional query-string date bound (start or end of that local day). */
export function parseLifestyleRange(value: string | null, edge: 'start' | 'end'): Date | undefined {
  if (!value) return undefined;
  const d = parseDateKey(value);
  if (!d) throw new LifestyleInputError(`Invalid date: ${value}`);
  if (!isDateKey(value)) return d;
  return edge === 'start' ? startOfLocalDay(d) : endOfLocalDay(d);
}

export function parseLifestyleLimit(value: string | null, max = 366): number | undefined {
  if (!value) return undefined;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) throw new LifestyleInputError('limit must be a positive integer');
  return Math.min(n, max);
}

/**
 * Number in [min, max]. `undefined` -> undefined (field not sent);
 * `null`/'' -> null when nullable, else error.
 */
export function parseLifestyleNumber(
  input: Body,
  key: string,
  opts: { min: number; max: number; int?: boolean; nullable?: boolean; required?: boolean }
): number | null | undefined {
  const raw = input[key];
  if (raw === undefined) {
    if (opts.required) throw new LifestyleInputError(`${key} is required`);
    return undefined;
  }
  if (raw === null || raw === '') {
    if (opts.nullable && !opts.required) return null;
    throw new LifestyleInputError(`${key} is required`);
  }
  const n = typeof raw === 'number' ? raw : typeof raw === 'string' ? Number(raw) : NaN;
  if (!Number.isFinite(n)) throw new LifestyleInputError(`${key} must be a number`);
  if (opts.int && !Number.isInteger(n)) throw new LifestyleInputError(`${key} must be a whole number`);
  if (n < opts.min || n > opts.max) throw new LifestyleInputError(`${key} must be between ${opts.min} and ${opts.max}`);
  return n;
}
const num = parseLifestyleNumber;

function str(input: Body, key: string, maxLen: number): string | null | undefined {
  const raw = input[key];
  if (raw === undefined) return undefined;
  if (raw === null) return null;
  if (typeof raw !== 'string') throw new LifestyleInputError(`${key} must be a string`);
  const t = raw.trim();
  if (t.length > maxLen) throw new LifestyleInputError(`${key} must be at most ${maxLen} characters`);
  return t === '' ? null : t;
}

export function parseLifestyleBool(input: Body, key: string): boolean | undefined {
  const raw = input[key];
  if (raw === undefined) return undefined;
  if (typeof raw !== 'boolean') throw new LifestyleInputError(`${key} must be true or false`);
  return raw;
}

function instant(input: Body, key: string, required: boolean): Date | undefined {
  const raw = input[key];
  if (raw === undefined || raw === null || raw === '') {
    if (required) throw new LifestyleInputError(`${key} is required`);
    return undefined;
  }
  if (typeof raw !== 'string' || isDateKey(raw)) throw new LifestyleInputError(`${key} must be an ISO date-time`);
  const d = new Date(raw);
  if (isNaN(d.getTime())) throw new LifestyleInputError(`${key} must be an ISO date-time`);
  return d;
}

/** Drop undefined keys so Prisma leaves those columns unchanged. */
function compact<T extends Record<string, unknown>>(obj: T): { [K in keyof T]?: Exclude<T[K], undefined> } {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as {
    [K in keyof T]?: Exclude<T[K], undefined>;
  };
}

// ---- Sleep ----
export function parseSleepInput(body: unknown, partial: boolean) {
  const input = asLifestyleBody(body);
  const data = compact({
    bedTime: instant(input, 'bedTime', !partial),
    wakeTime: instant(input, 'wakeTime', !partial),
    quality: num(input, 'quality', { min: 1, max: 10, int: true, nullable: true }),
    deepSleep: num(input, 'deepSleep', { min: 0, max: 24, nullable: true }),
    remSleep: num(input, 'remSleep', { min: 0, max: 24, nullable: true }),
    lightSleep: num(input, 'lightSleep', { min: 0, max: 24, nullable: true }),
    awakeTime: num(input, 'awakeTime', { min: 0, max: 24, nullable: true }),
    hrv: num(input, 'hrv', { min: 1, max: 500, int: true, nullable: true }),
    rhr: num(input, 'rhr', { min: 20, max: 250, int: true, nullable: true }),
    notes: str(input, 'notes', 1000),
  });
  const date = input.date === undefined && partial ? undefined : parseLifestyleDay(input.date);
  return { data, date };
}

/** Duration in hours from bed/wake; validates ordering and range. */
export function sleepDurationHours(bedTime: Date, wakeTime: Date): number {
  const hours = (wakeTime.getTime() - bedTime.getTime()) / 3_600_000;
  if (!(hours > 0)) throw new LifestyleInputError('Wake time must be after bed time');
  if (hours > 24) throw new LifestyleInputError('Sleep longer than 24 hours is not allowed');
  return Math.round(hours * 100) / 100;
}

// ---- Check-ins ----
const CHECKIN_FIELDS = ['mood', 'energy', 'stress', 'soreness', 'motivation', 'appetite', 'digestion'] as const;
type CheckInField = (typeof CHECKIN_FIELDS)[number];
/** Higher stress/soreness means LESS ready. */
const INVERTED_CHECKIN_FIELDS: ReadonlySet<CheckInField> = new Set<CheckInField>(['stress', 'soreness']);

export function parseCheckInInput(body: unknown) {
  const input = asLifestyleBody(body);
  const data: Partial<Record<CheckInField, number | null>> & { notes?: string | null } = {};
  for (const f of CHECKIN_FIELDS) {
    const v = num(input, f, { min: 1, max: 10, int: true, nullable: true });
    if (v !== undefined) data[f] = v;
  }
  const notes = str(input, 'notes', 1000);
  if (notes !== undefined) data.notes = notes;
  return { data, date: input.date === undefined ? undefined : parseLifestyleDay(input.date) };
}

/** 0-100 readiness from 1-10 ratings; stress & soreness are inverted. */
export function calculateReadiness(values: Partial<Record<string, unknown>>): number | null {
  const scores: number[] = [];
  for (const f of CHECKIN_FIELDS) {
    const v = values[f];
    if (typeof v !== 'number') continue;
    const normalized = (v - 1) / 9; // 0..1
    scores.push(INVERTED_CHECKIN_FIELDS.has(f) ? 1 - normalized : normalized);
  }
  if (scores.length === 0) return null;
  return Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100);
}

// ---- Habits ----
const HABIT_FREQUENCIES = ['daily', 'weekly', 'custom'];

export function parseHabitInput(body: unknown, partial: boolean) {
  const input = asLifestyleBody(body);
  const name = str(input, 'name', 100);
  if (!partial && !name) throw new LifestyleInputError('name is required');
  if (partial && input.name !== undefined && !name) throw new LifestyleInputError('name cannot be empty');
  let frequency: string | undefined;
  if (input.frequency !== undefined) {
    if (typeof input.frequency !== 'string' || !HABIT_FREQUENCIES.includes(input.frequency)) {
      throw new LifestyleInputError(`frequency must be one of ${HABIT_FREQUENCIES.join(', ')}`);
    }
    frequency = input.frequency;
  } else if (!partial) {
    frequency = 'daily';
  }
  const reminderTime = str(input, 'reminderTime', 5);
  if (reminderTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(reminderTime)) {
    throw new LifestyleInputError('reminderTime must be HH:MM');
  }
  return compact({
    name: name ?? undefined,
    description: str(input, 'description', 300),
    frequency,
    targetCount: num(input, 'targetCount', { min: 1, max: 1_000_000, int: true }) ?? undefined,
    unit: str(input, 'unit', 30),
    color: str(input, 'color', 30),
    icon: str(input, 'icon', 50),
    isActive: parseLifestyleBool(input, 'isActive'),
    reminderTime,
  });
}

/** Window of completions returned with habits (enough for streaks + history). */
const HABIT_COMPLETION_DAYS = 90;
function habitCompletionInclude() {
  return {
    completions: {
      where: { date: { gte: addDays(startOfLocalDay(), -HABIT_COMPLETION_DAYS) } },
      orderBy: { date: 'desc' as const },
    },
  };
}

function rangeWhere(startDate?: Date, endDate?: Date) {
  if (!startDate && !endDate) return undefined;
  return {
    ...(startDate ? { gte: startDate } : {}),
    ...(endDate ? { lte: endDate } : {}),
  };
}

function isUniqueViolation(e: unknown) {
  return e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002';
}

async function profileTargets(profileId: string) {
  const p = await prisma.profile.findUnique({
    where: { id: profileId },
    select: { targetWater: true, targetSteps: true, targetSleep: true },
  });
  return {
    water: p?.targetWater ?? 3.0,
    steps: p?.targetSteps ?? 10000,
    sleep: p?.targetSleep ?? 8.0,
  };
}

type SleepData = ReturnType<typeof parseSleepInput>['data'];
type CheckInData = ReturnType<typeof parseCheckInInput>['data'];
type HabitData = ReturnType<typeof parseHabitInput>;

export const lifestyleService = {
  // Steps
  async getSteps(profileId: string, options?: { startDate?: Date; endDate?: Date; take?: number }) {
    return prisma.stepsEntry.findMany({
      where: { profileId, date: rangeWhere(options?.startDate, options?.endDate) },
      take: options?.take,
      orderBy: { date: 'desc' },
    });
  },

  async getTodaySteps(profileId: string, date = new Date()) {
    return prisma.stepsEntry.findFirst({
      where: { profileId, date: { gte: startOfLocalDay(date), lte: endOfLocalDay(date) } },
    });
  },

  /** Set the day's step count. Goal defaults to the profile's targetSteps. */
  async upsertSteps(profileId: string, date: Date, steps: number, goal?: number) {
    const day = startOfLocalDay(date);
    const resolvedGoal = goal ?? (await profileTargets(profileId)).steps;
    return prisma.stepsEntry.upsert({
      where: { profileId_date: { profileId, date: day } },
      update: { steps, ...(goal !== undefined ? { goal } : {}) },
      create: { profileId, date: day, steps, goal: resolvedGoal },
    });
  },

  async getStepsStats(profileId: string, startDate?: Date, endDate?: Date) {
    const entries = await prisma.stepsEntry.findMany({
      where: { profileId, date: rangeWhere(startDate, endDate) },
      orderBy: { date: 'asc' },
      select: { date: true, steps: true, goal: true },
    });

    if (entries.length === 0) {
      return {
        totalSteps: 0,
        avgSteps: 0,
        totalDays: 0,
        daysOverGoal: 0,
        bestDay: null,
        weeklyAvg: 0,
        trend: 'stable' as 'up' | 'down' | 'stable',
      };
    }

    const totalSteps = entries.reduce((a, e) => a + e.steps, 0);
    const avgSteps = Math.round(totalSteps / entries.length);
    const daysOverGoal = entries.filter(e => e.steps >= e.goal).length;
    const bestDay = entries.reduce((a, e) => (e.steps > a.steps ? e : a), entries[0]);

    const sevenDaysAgo = addDays(startOfLocalDay(), -6);
    const lastWeek = entries.filter(e => e.date >= sevenDaysAgo);
    const weeklyAvg = lastWeek.length > 0
      ? Math.round(lastWeek.reduce((a, e) => a + e.steps, 0) / lastWeek.length)
      : 0;

    const mid = Math.floor(entries.length / 2);
    const firstHalf = entries.slice(0, mid);
    const secondHalf = entries.slice(mid);
    const avg = (arr: typeof entries) => (arr.length ? arr.reduce((a, e) => a + e.steps, 0) / arr.length : 0);
    const firstAvg = avg(firstHalf);
    const secondAvg = avg(secondHalf);

    let trend: 'up' | 'down' | 'stable' = 'stable';
    if (firstHalf.length && secondAvg > firstAvg * 1.05) trend = 'up';
    else if (firstHalf.length && secondAvg < firstAvg * 0.95) trend = 'down';

    return {
      totalSteps,
      avgSteps,
      totalDays: entries.length,
      daysOverGoal,
      bestDay: { date: bestDay.date, steps: bestDay.steps },
      weeklyAvg,
      trend,
    };
  },

  /** Current Monday-Sunday week (local). */
  async getWeeklySteps(profileId: string) {
    const today = startOfLocalDay();
    const monday = addDays(today, -((today.getDay() + 6) % 7));
    return this.getStepsStats(profileId, monday);
  },

  async getMonthlySteps(profileId: string) {
    const now = new Date();
    return this.getStepsStats(profileId, new Date(now.getFullYear(), now.getMonth(), 1));
  },

  // Water (one row per local day; `amount` is the day's running total in liters)
  async getWater(profileId: string, options?: { startDate?: Date; endDate?: Date; take?: number }) {
    return prisma.waterEntry.findMany({
      where: { profileId, date: rangeWhere(options?.startDate, options?.endDate) },
      take: options?.take,
      orderBy: { date: 'desc' },
    });
  },

  async getTodayWater(profileId: string, date = new Date()) {
    return prisma.waterEntry.findFirst({
      where: { profileId, date: { gte: startOfLocalDay(date), lte: endOfLocalDay(date) } },
    });
  },

  /** Set the day's total and/or goal explicitly. Goal defaults to profile targetWater. */
  async upsertWater(profileId: string, date: Date, amount?: number, goal?: number) {
    const day = startOfLocalDay(date);
    const resolvedGoal = goal ?? (await profileTargets(profileId)).water;
    return prisma.waterEntry.upsert({
      where: { profileId_date: { profileId, date: day } },
      update: compact({ amount, goal }),
      create: { profileId, date: day, amount: amount ?? 0, goal: resolvedGoal },
    });
  },

  /**
   * Atomically add `delta` liters (negative to undo/remove) to the day's total.
   * The total never goes below 0.
   */
  async addWater(profileId: string, date: Date, delta: number) {
    const day = startOfLocalDay(date);
    const key = { profileId_date: { profileId, date: day } };
    const existing = await prisma.waterEntry.findUnique({ where: key });
    if (!existing) {
      const goal = (await profileTargets(profileId)).water;
      try {
        return await prisma.waterEntry.create({
          data: { profileId, date: day, amount: Math.max(0, delta), goal },
        });
      } catch (e) {
        if (!isUniqueViolation(e)) throw e; // concurrent create: fall through to increment
      }
    }
    const updated = await prisma.waterEntry.update({ where: key, data: { amount: { increment: delta } } });
    if (updated.amount < 0.0005) {
      return prisma.waterEntry.update({ where: key, data: { amount: 0 } });
    }
    return updated;
  },

  // Sleep
  async getSleep(profileId: string, options?: { startDate?: Date; endDate?: Date; take?: number }) {
    return prisma.sleepEntry.findMany({
      where: { profileId, date: rangeWhere(options?.startDate, options?.endDate) },
      take: options?.take,
      orderBy: { date: 'desc' },
    });
  },

  async getTodaySleep(profileId: string, date = new Date()) {
    return prisma.sleepEntry.findFirst({
      where: { profileId, date: { gte: startOfLocalDay(date), lte: endOfLocalDay(date) } },
    });
  },

  /** Upsert the sleep entry for `date` (local day) from validated input. */
  async upsertSleep(profileId: string, date: Date, data: SleepData & { bedTime: Date; wakeTime: Date }) {
    const day = startOfLocalDay(date);
    const duration = sleepDurationHours(data.bedTime, data.wakeTime);
    const fields = { ...data, duration };
    return prisma.sleepEntry.upsert({
      where: { profileId_date: { profileId, date: day } },
      update: fields,
      create: { profileId, date: day, ...fields },
    });
  },

  /** Partial update by id; duration recomputed from the merged bed/wake times. */
  async updateSleep(id: string, data: SleepData, date?: Date) {
    const existing = await prisma.sleepEntry.findUniqueOrThrow({ where: { id } });
    const bedTime = data.bedTime ?? existing.bedTime;
    const wakeTime = data.wakeTime ?? existing.wakeTime;
    const duration = sleepDurationHours(bedTime, wakeTime);
    return prisma.sleepEntry.update({
      where: { id },
      data: { ...data, duration, ...(date ? { date: startOfLocalDay(date) } : {}) },
    });
  },

  // Habits
  async getHabits(profileId: string, activeOnly = true) {
    return prisma.habit.findMany({
      where: { profileId, ...(activeOnly ? { isActive: true } : {}) },
      orderBy: { createdAt: 'asc' },
      include: habitCompletionInclude(),
    });
  },

  async getHabitById(id: string) {
    return prisma.habit.findUnique({
      where: { id },
      include: { completions: { orderBy: { date: 'desc' } } },
    });
  },

  async createHabit(profileId: string, data: HabitData) {
    return prisma.habit.create({
      data: { ...data, name: data.name ?? 'Habit', frequency: data.frequency ?? 'daily', profileId },
      include: habitCompletionInclude(),
    });
  },

  async updateHabit(id: string, data: HabitData) {
    return prisma.habit.update({ where: { id }, data, include: habitCompletionInclude() });
  },

  async deleteHabit(id: string) {
    return prisma.habit.delete({ where: { id } });
  },

  async completeHabit(habitId: string, date: Date, count = 1, notes?: string | null) {
    const day = startOfLocalDay(date);
    return prisma.habitCompletion.upsert({
      where: { habitId_date: { habitId, date: day } },
      update: { count, notes },
      create: { habitId, date: day, count, notes },
    });
  },

  /** Idempotent: removing a non-existent completion is not an error. Returns rows removed. */
  async uncompleteHabit(habitId: string, date: Date) {
    const { count } = await prisma.habitCompletion.deleteMany({
      where: { habitId, date: { gte: startOfLocalDay(date), lte: endOfLocalDay(date) } },
    });
    return count;
  },

  async getHabitStreak(habitId: string) {
    const completions = await prisma.habitCompletion.findMany({
      where: { habitId },
      orderBy: { date: 'desc' },
      select: { date: true },
    });

    let streak = 0;
    let cursor = startOfLocalDay();
    for (const completion of completions) {
      const day = startOfLocalDay(completion.date);
      if (day.getTime() === cursor.getTime()) {
        streak++;
        cursor = addDays(cursor, -1);
      } else if (streak === 0 && day.getTime() === addDays(cursor, -1).getTime()) {
        // Not done yet today: streak continues from yesterday.
        streak = 1;
        cursor = addDays(day, -1);
      } else if (day < cursor) {
        break;
      }
    }
    return streak;
  },

  // Creatine
  async getCreatine(profileId: string, options?: { startDate?: Date; endDate?: Date; take?: number }) {
    return prisma.creatineEntry.findMany({
      where: { profileId, date: rangeWhere(options?.startDate, options?.endDate) },
      take: options?.take,
      orderBy: { date: 'desc' },
    });
  },

  async getTodayCreatine(profileId: string, date = new Date()) {
    return prisma.creatineEntry.findFirst({
      where: { profileId, date: { gte: startOfLocalDay(date), lte: endOfLocalDay(date) } },
    });
  },

  async upsertCreatine(profileId: string, date: Date, amount = 5, taken = true) {
    const day = startOfLocalDay(date);
    return prisma.creatineEntry.upsert({
      where: { profileId_date: { profileId, date: day } },
      update: { amount, taken },
      create: { profileId, date: day, amount, taken },
    });
  },

  // Daily Check-in
  async getDailyCheckIns(profileId: string, options?: { startDate?: Date; endDate?: Date; take?: number }) {
    return prisma.dailyCheckIn.findMany({
      where: { profileId, date: rangeWhere(options?.startDate, options?.endDate) },
      take: options?.take,
      orderBy: { date: 'desc' },
    });
  },

  async getTodayCheckIn(profileId: string, date = new Date()) {
    return prisma.dailyCheckIn.findFirst({
      where: { profileId, date: { gte: startOfLocalDay(date), lte: endOfLocalDay(date) } },
    });
  },

  /** Upsert the check-in for `date`; readiness is recomputed from the merged values. */
  async upsertCheckIn(profileId: string, date: Date, data: CheckInData) {
    const day = startOfLocalDay(date);
    const key = { profileId_date: { profileId, date: day } };
    const existing = await prisma.dailyCheckIn.findUnique({ where: key });
    const readinessScore = calculateReadiness({ ...(existing ?? {}), ...data });
    return prisma.dailyCheckIn.upsert({
      where: key,
      update: { ...data, readinessScore },
      create: { profileId, date: day, ...data, readinessScore },
    });
  },

  /** Update an existing check-in by id (fields merged; readiness recomputed). */
  async updateCheckIn(id: string, data: CheckInData, date?: Date) {
    const existing = await prisma.dailyCheckIn.findUniqueOrThrow({ where: { id } });
    const readinessScore = calculateReadiness({ ...existing, ...data });
    return prisma.dailyCheckIn.update({
      where: { id },
      data: { ...data, readinessScore, ...(date ? { date: startOfLocalDay(date) } : {}) },
    });
  },

  // Social Meals
  async getSocialMeals(profileId: string, options?: {
    startDate?: Date;
    endDate?: Date;
    take?: number;
  }) {
    const where: Prisma.SocialMealWhereInput = { profileId };
    if (options?.startDate || options?.endDate) {
      where.date = {
        ...(options.startDate ? { gte: options.startDate } : {}),
        ...(options.endDate ? { lte: options.endDate } : {}),
      };
    }

    return prisma.socialMeal.findMany({
      where,
      take: options?.take,
      orderBy: { date: 'desc' },
    });
  },

  async createSocialMeal(profileId: string, data: Prisma.SocialMealUncheckedCreateInput) {
    const { date, ...rest } = data;
    return prisma.socialMeal.create({
      data: {
        ...rest,
        profileId,
        date: date ? new Date(date) : new Date()
      }
    });
  },

  async updateSocialMeal(id: string, data: Prisma.SocialMealUpdateInput) {
    return prisma.socialMeal.update({ where: { id }, data });
  },

  async deleteSocialMeal(id: string) {
    return prisma.socialMeal.delete({ where: { id } });
  },
};

/* ------------------------------------------------------------------ */
/* Route helpers                                                       */
/* ------------------------------------------------------------------ */

export async function readLifestyleJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new LifestyleInputError('Invalid JSON body');
  }
}

/** Runs `fn`, mapping LifestyleInputError to a 400 JSON response. Other errors propagate. */
export async function lifestyleGuard(fn: () => Promise<NextResponse>): Promise<NextResponse> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof LifestyleInputError) {
      return NextResponse.json({ error: e.message }, { status: 400 });
    }
    throw e;
  }
}
