/**
 * Controlled tools for the FORGE assistant.
 *
 * - Every tool is scoped to a single profileId and validates its arguments.
 * - READ tools run immediately and only read the active profile's data.
 * - WRITE tools are never run directly from a chat message: the assistant first
 *   stores a proposal, the user confirms it, and only then `executeWriteTool`
 *   runs — once — with re-validated arguments.
 * - There is no generic/raw database access.
 */
import { prisma } from '@/lib/prisma';
import { addDays, endOfLocalDay, startOfLocalDay, toDateKey } from '@/lib/dates';
import { getExerciseAnimation } from '@/lib/animations/exerciseAnimations';

// ---------------------------------------------------------------------------
// Validation helpers
// ---------------------------------------------------------------------------

export class ToolValidationError extends Error {}

function finite(value: unknown, name: string, min: number, max: number): number {
  const n = typeof value === 'string' ? Number(value) : value;
  if (typeof n !== 'number' || !Number.isFinite(n) || n < min || n > max) {
    throw new ToolValidationError(`${name} must be a number between ${min} and ${max}.`);
  }
  return n;
}

function int(value: unknown, name: string, min: number, max: number): number {
  const n = finite(value, name, min, max);
  if (!Number.isInteger(n)) throw new ToolValidationError(`${name} must be a whole number.`);
  return n;
}

function str(value: unknown, name: string, maxLen = 200): string {
  if (typeof value !== 'string' || !value.trim() || value.length > maxLen) throw new ToolValidationError(`${name} is required.`);
  return value.trim();
}

const round1 = (n: number) => Math.round(n * 10) / 10;

// ---------------------------------------------------------------------------
// Shared queries
// ---------------------------------------------------------------------------

export interface HistoryEntry {
  id: string;
  source: 'session' | 'legacy';
  name: string;
  date: string;
  durationMin: number | null;
  volumeKg: number;
  exercises: { name: string; category: string; sets: { weight: number; reps: number }[] }[];
}

/** Completed workouts (sessions + legacy log) for one profile, newest first. */
export async function workoutHistory(profileId: string, since: Date, limit = 50): Promise<HistoryEntry[]> {
  const [sessions, legacy] = await Promise.all([
    prisma.workoutSession.findMany({
      where: { profileId, completed: true, date: { gte: since } },
      orderBy: { date: 'desc' },
      take: limit,
      include: { exercises: { orderBy: { order: 'asc' }, include: { exercise: true, sets: { orderBy: { setNumber: 'asc' } } } } },
    }),
    prisma.workout.findMany({
      where: { profileId, completed: true, date: { gte: since } },
      orderBy: { date: 'desc' },
      take: limit,
      include: { exercises: { orderBy: { order: 'asc' }, include: { exercise: true } } },
    }),
  ]);
  const entries: HistoryEntry[] = [
    ...sessions.map((s) => {
      const exercises = s.exercises.map((e) => ({
        name: e.exercise.name,
        category: e.exercise.category,
        sets: e.sets.filter((x) => !x.isWarmup && (x.completed || x.reps > 0)).map((x) => ({ weight: x.weight, reps: x.reps })),
      }));
      const computed = exercises.reduce((sum, e) => sum + e.sets.reduce((a, x) => a + x.weight * x.reps, 0), 0);
      return {
        id: s.id,
        source: 'session' as const,
        name: s.name,
        date: s.date.toISOString(),
        durationMin: s.duration,
        volumeKg: Math.round(s.volume ?? computed),
        exercises,
      };
    }),
    ...legacy.map((w) => {
      const exercises = w.exercises.map((e) => ({
        name: e.exercise.name,
        category: e.exercise.category,
        sets: Array.from({ length: e.sets }, () => ({ weight: e.weight, reps: e.reps })),
      }));
      const computed = exercises.reduce((sum, e) => sum + e.sets.reduce((a, x) => a + x.weight * x.reps, 0), 0);
      return {
        id: w.id,
        source: 'legacy' as const,
        name: w.name,
        date: w.date.toISOString(),
        durationMin: w.duration,
        volumeKg: Math.round(w.volume ?? computed),
        exercises,
      };
    }),
  ];
  return entries.sort((a, b) => b.date.localeCompare(a.date)).slice(0, limit);
}

/** Epley estimated 1RM. */
export const e1rm = (weight: number, reps: number) => (reps <= 0 ? 0 : weight * (1 + Math.min(reps, 12) / 30));

// ---------------------------------------------------------------------------
// READ tools
// ---------------------------------------------------------------------------

export async function getTodaySummary(profileId: string) {
  const start = startOfLocalDay();
  const end = endOfLocalDay();
  const [profile, meals, water, steps, sleep, cardio, history] = await Promise.all([
    prisma.profile.findUnique({ where: { id: profileId } }),
    prisma.meal.findMany({ where: { profileId, date: { gte: start, lte: end } } }),
    prisma.waterEntry.findFirst({ where: { profileId, date: { gte: start, lte: end } } }),
    prisma.stepsEntry.findFirst({ where: { profileId, date: { gte: start, lte: end } } }),
    prisma.sleepEntry.findFirst({ where: { profileId, date: { gte: start, lte: end } } }),
    prisma.cardioSession.findMany({ where: { profileId, date: { gte: start, lte: end } } }),
    workoutHistory(profileId, start, 10),
  ]);
  const sum = (k: 'calories' | 'protein' | 'carbs' | 'fat') => round1(meals.reduce((a, m) => a + (m[k] ?? 0), 0));
  return {
    date: toDateKey(start),
    nutrition: {
      meals: meals.length,
      calories: sum('calories'),
      protein: sum('protein'),
      carbs: sum('carbs'),
      fat: sum('fat'),
      targetCalories: profile?.targetCalories ?? null,
      targetProtein: profile?.targetProtein ?? null,
    },
    waterLiters: water ? round1(water.amount) : 0,
    waterGoal: profile?.targetWater ?? null,
    steps: steps?.steps ?? null,
    stepGoal: profile?.targetSteps ?? null,
    sleepHours: sleep ? round1(sleep.duration) : null,
    workouts: history.map((h) => ({ name: h.name, volumeKg: h.volumeKg, exercises: h.exercises.length })),
    cardio: cardio.map((c) => ({ type: c.type, minutes: Math.round(c.duration / 60), distanceKm: c.distance })),
  };
}

export async function getNutritionHistory(profileId: string, days = 7) {
  const start = startOfLocalDay(addDays(new Date(), -(days - 1)));
  const meals = await prisma.meal.findMany({ where: { profileId, date: { gte: start } }, orderBy: { date: 'asc' } });
  const byDay = new Map<string, { calories: number; protein: number; carbs: number; fat: number }>();
  for (let i = 0; i < days; i++) byDay.set(toDateKey(addDays(start, i)), { calories: 0, protein: 0, carbs: 0, fat: 0 });
  for (const m of meals) {
    const d = byDay.get(toDateKey(m.date));
    if (!d) continue;
    d.calories += m.calories;
    d.protein += m.protein;
    d.carbs += m.carbs;
    d.fat += m.fat;
  }
  return [...byDay.entries()].map(([date, v]) => ({ date, calories: Math.round(v.calories), protein: round1(v.protein), carbs: round1(v.carbs), fat: round1(v.fat) }));
}

export async function getProgress(profileId: string) {
  const now = new Date();
  const recentStart = startOfLocalDay(addDays(now, -27));
  const prevStart = startOfLocalDay(addDays(now, -55));
  const [history, measurements] = await Promise.all([
    workoutHistory(profileId, prevStart, 200),
    prisma.measurement.findMany({ where: { profileId, weight: { not: null } }, orderBy: { date: 'desc' }, take: 60 }),
  ]);
  const recent = history.filter((h) => new Date(h.date) >= recentStart);
  const previous = history.filter((h) => new Date(h.date) < recentStart);
  const vol = (hs: HistoryEntry[]) => hs.reduce((a, h) => a + h.volumeKg, 0);

  const bestBy = (hs: HistoryEntry[]) => {
    const map = new Map<string, number>();
    hs.forEach((h) => h.exercises.forEach((e) => e.sets.forEach((s) => map.set(e.name, Math.max(map.get(e.name) ?? 0, e1rm(s.weight, s.reps))))));
    return map;
  };
  const bestRecent = bestBy(recent);
  const bestPrev = bestBy(previous);
  const lifts = [...bestRecent.entries()]
    .filter(([name, v]) => v > 0 && (bestPrev.get(name) ?? 0) > 0)
    .map(([name, v]) => ({ name, recentE1rm: round1(v), previousE1rm: round1(bestPrev.get(name)!), changePct: round1(((v - bestPrev.get(name)!) / bestPrev.get(name)!) * 100) }))
    .sort((a, b) => b.changePct - a.changePct);

  const latest = measurements[0];
  const monthAgo = measurements.find((m) => m.date <= addDays(now, -25));
  return {
    window: { recentDays: 28 },
    sessions: { recent: recent.length, previous: previous.length },
    volumeKg: { recent: Math.round(vol(recent)), previous: Math.round(vol(previous)) },
    lifts,
    bodyWeight: latest
      ? { latestKg: latest.weight, latestDate: toDateKey(latest.date), monthAgoKg: monthAgo?.weight ?? null }
      : null,
  };
}

const TRAINING_CATEGORIES = ['chest', 'back', 'legs', 'shoulders', 'arms'] as const;

export async function recommendExercise(profileId: string, category?: string) {
  const since = startOfLocalDay(addDays(new Date(), -13));
  const history = await workoutHistory(profileId, since, 100);
  const lastTrained = new Map<string, string>();
  history.forEach((h) => h.exercises.forEach((e) => {
    const c = e.category.toLowerCase();
    if (!lastTrained.has(c)) lastTrained.set(c, h.date);
  }));
  const target =
    category && TRAINING_CATEGORIES.includes(category as (typeof TRAINING_CATEGORIES)[number])
      ? category
      : [...TRAINING_CATEGORIES].sort((a, b) => (lastTrained.get(a) ?? '').localeCompare(lastTrained.get(b) ?? ''))[0];
  const exercises = await prisma.exercise.findMany({
    where: { category: target, OR: [{ profileId: null }, { profileId }] },
    orderBy: { name: 'asc' },
  });
  // Prefer exercises the user has actually done before.
  const done = new Set(history.flatMap((h) => h.exercises.map((e) => e.name)));
  const ranked = [...exercises].sort((a, b) => Number(done.has(b.name)) - Number(done.has(a.name)));
  return {
    category: target,
    lastTrained: Object.fromEntries(TRAINING_CATEGORIES.map((c) => [c, lastTrained.get(c) ? toDateKey(new Date(lastTrained.get(c)!)) : null])),
    exercises: ranked.slice(0, 5).map((e) => ({ id: e.id, name: e.name, equipment: e.equipment })),
  };
}

export async function recommendWeight(profileId: string, exerciseId: string) {
  const exercise = await prisma.exercise.findFirst({ where: { id: exerciseId, OR: [{ profileId: null }, { profileId }] } });
  if (!exercise) throw new ToolValidationError('Exercise not found.');
  const last = await prisma.workoutSessionExercise.findFirst({
    where: { exerciseId, session: { profileId, completed: true } },
    orderBy: { session: { date: 'desc' } },
    include: { sets: { where: { isWarmup: false }, orderBy: { setNumber: 'asc' } }, session: true },
  });
  if (!last || last.sets.length === 0) return { exercise: exercise.name, last: null, suggestion: null };
  const top = Math.max(...last.sets.map((s) => s.weight));
  const topSets = last.sets.filter((s) => s.weight === top);
  const minReps = Math.min(...topSets.map((s) => s.reps));
  const increment = exercise.equipment === 'dumbbell' ? 1 : exercise.equipment === 'machine' || exercise.equipment === 'cable' ? 2.5 : 2.5;
  const hitTarget = minReps >= 8 && topSets.every((s) => s.rir === null || s.rir >= 1);
  return {
    exercise: exercise.name,
    last: { date: toDateKey(last.session.date), sets: last.sets.map((s) => ({ weight: s.weight, reps: s.reps, rir: s.rir })) },
    suggestion: hitTarget
      ? { weight: top + increment, reason: `All top sets reached ${minReps}+ reps — add ${increment} kg.` }
      : { weight: top, reason: `Stay at ${top} kg until every top set reaches 8+ reps.` },
  };
}

export async function getAvailableEquipment(profileId: string) {
  const [library, used] = await Promise.all([
    prisma.exercise.findMany({ where: { OR: [{ profileId: null }, { profileId }] }, select: { equipment: true }, distinct: ['equipment'] }),
    prisma.workoutSessionExercise.findMany({ where: { session: { profileId } }, select: { exercise: { select: { equipment: true } } } }),
  ]);
  return {
    inLibrary: library.map((e) => e.equipment).filter(Boolean),
    usedInYourWorkouts: [...new Set(used.map((u) => u.exercise.equipment).filter(Boolean))],
    note: 'FORGE does not store a gym equipment inventory; this is derived from your exercise library and history.',
  };
}

export function generateExerciseDemo(name: string) {
  const animation = getExerciseAnimation(name);
  return animation
    ? { available: true, id: animation.id, name: animation.name, url: `/exercises/video?exercise=${encodeURIComponent(animation.id)}` }
    : { available: false, id: null, name, url: '/exercises/video' };
}

// ---------------------------------------------------------------------------
// WRITE tools (executed only after confirmation)
// ---------------------------------------------------------------------------

export type WriteTool =
  | 'log_workout'
  | 'update_set'
  | 'delete_set'
  | 'log_food'
  | 'log_water'
  | 'log_weight'
  | 'log_cardio'
  | 'log_sleep'
  | 'log_steps'
  | 'create_workout_plan';

export interface ToolResult {
  ok: true;
  message: string;
  /** Ids of created/updated records, used for follow-up corrections. */
  refs: Record<string, string | string[]>;
  link?: string;
}

const MET: Record<string, number> = { running: 9.8, cycling: 7.5, rowing: 7, swimming: 7, elliptical: 5, hiit: 8, walking: 3.5 };

export async function executeWriteTool(profileId: string, tool: WriteTool, rawArgs: Record<string, unknown>): Promise<ToolResult> {
  switch (tool) {
    case 'log_workout': {
      const exerciseId = str(rawArgs.exerciseId, 'exerciseId');
      const exercise = await prisma.exercise.findFirst({ where: { id: exerciseId, OR: [{ profileId: null }, { profileId }] } });
      if (!exercise) throw new ToolValidationError('Exercise not found in your library.');
      const sets = Array.isArray(rawArgs.sets) ? rawArgs.sets : [];
      if (sets.length === 0 || sets.length > 20) throw new ToolValidationError('Between 1 and 20 sets are required.');
      const clean = sets.map((s, i) => {
        const o = s as Record<string, unknown>;
        return { setNumber: i + 1, weight: finite(o.weight, 'Weight', 0, 1000), reps: int(o.reps, 'Reps', 1, 1000) };
      });
      const perDumbbell = rawArgs.perDumbbell === true;
      const now = new Date();
      const volume = clean.reduce((a, s) => a + s.weight * s.reps, 0);
      const session = await prisma.$transaction(async (tx) => {
        const created = await tx.workoutSession.create({
          data: {
            profileId,
            name: `${exercise.name} (logged via chat)`,
            date: now,
            startTime: now,
            endTime: now,
            completed: true,
            status: 'completed',
            volume,
            notes: perDumbbell ? 'Logged via FORGE chat. Weights are per dumbbell.' : 'Logged via FORGE chat.',
          },
        });
        const se = await tx.workoutSessionExercise.create({
          data: { sessionId: created.id, exerciseId: exercise.id, order: 1, completed: true },
        });
        for (const s of clean) {
          await tx.workoutSet.create({
            data: { sessionExerciseId: se.id, setNumber: s.setNumber, weight: s.weight, reps: s.reps, completed: true, completedAt: now },
          });
        }
        const setRows = await tx.workoutSet.findMany({ where: { sessionExerciseId: se.id }, select: { id: true } });
        return { id: created.id, sessionExerciseId: se.id, setIds: setRows.map((r) => r.id) };
      });
      return {
        ok: true,
        message: `Logged **${exercise.name}** — ${clean.length} × ${clean[0].reps} reps at ${clean[0].weight} kg${perDumbbell ? ' per dumbbell' : ''}. It's in your workout history.`,
        refs: { sessionId: session.id, sessionExerciseId: session.sessionExerciseId, setIds: session.setIds, exerciseId: exercise.id },
        link: `/workouts/session/${session.id}`,
      };
    }

    case 'update_set': {
      const setIds = (Array.isArray(rawArgs.setIds) ? rawArgs.setIds : [rawArgs.setId]).filter((x): x is string => typeof x === 'string');
      if (setIds.length === 0 || setIds.length > 20) throw new ToolValidationError('No sets to update.');
      const data: { weight?: number; reps?: number } = {};
      if (rawArgs.weight !== undefined) data.weight = finite(rawArgs.weight, 'Weight', 0, 1000);
      if (rawArgs.reps !== undefined) data.reps = int(rawArgs.reps, 'Reps', 1, 1000);
      if (Object.keys(data).length === 0) throw new ToolValidationError('Nothing to change.');
      const owned = await prisma.workoutSet.findMany({
        where: { id: { in: setIds }, sessionExercise: { session: { profileId } } },
        include: { sessionExercise: { include: { exercise: true } } },
      });
      if (owned.length !== setIds.length) throw new ToolValidationError('Those sets no longer exist in your history.');
      await prisma.$transaction(owned.map((s) => prisma.workoutSet.update({ where: { id: s.id }, data })));
      // Keep the session volume in sync.
      const sessionIds = [...new Set(owned.map((s) => s.sessionExercise.sessionId))];
      for (const sid of sessionIds) {
        const all = await prisma.workoutSet.findMany({ where: { sessionExercise: { sessionId: sid }, isWarmup: false } });
        await prisma.workoutSession.update({ where: { id: sid }, data: { volume: all.reduce((a, s) => a + s.weight * s.reps, 0) } });
      }
      const changes = [data.weight !== undefined && `weight → ${data.weight} kg`, data.reps !== undefined && `reps → ${data.reps}`].filter(Boolean).join(', ');
      return {
        ok: true,
        message: `Updated ${owned.length} set${owned.length === 1 ? '' : 's'} of **${owned[0].sessionExercise.exercise.name}** (${changes}).`,
        refs: { setIds, sessionId: sessionIds[0] },
        link: `/workouts/session/${sessionIds[0]}`,
      };
    }

    case 'delete_set': {
      const setId = str(rawArgs.setId, 'setId');
      const owned = await prisma.workoutSet.findFirst({ where: { id: setId, sessionExercise: { session: { profileId } } } });
      if (!owned) throw new ToolValidationError('That set no longer exists.');
      await prisma.workoutSet.delete({ where: { id: setId } });
      return { ok: true, message: 'Set deleted.', refs: { setId } };
    }

    case 'log_food': {
      const mealType = ['breakfast', 'lunch', 'dinner', 'snack'].includes(String(rawArgs.mealType)) ? String(rawArgs.mealType) : 'snack';
      const items = Array.isArray(rawArgs.items) ? rawArgs.items : [];
      if (items.length === 0 || items.length > 30) throw new ToolValidationError('No food items to log.');
      // Re-derive macros from the database (never trust client-side numbers).
      const resolved = await Promise.all(
        items.map(async (raw) => {
          const o = raw as Record<string, unknown>;
          const food = await prisma.food.findFirst({ where: { id: str(o.foodId, 'foodId'), OR: [{ profileId: null }, { profileId }] } });
          if (!food) throw new ToolValidationError('A food item was not found in your database.');
          const grams = finite(o.grams, 'Amount', 1, 5000);
          const f = grams / 100;
          return {
            foodId: food.id,
            name: food.name,
            amount: grams,
            unit: o.unit === 'ml' ? 'ml' : 'g',
            calories: Math.round(food.calories * f),
            protein: round1(food.protein * f),
            carbs: round1(food.carbs * f),
            fat: round1(food.fat * f),
            fiber: round1((food.fiber ?? 0) * f),
          };
        }),
      );
      const total = (k: 'calories' | 'protein' | 'carbs' | 'fat' | 'fiber') => resolved.reduce((a, r) => a + r[k], 0);
      const meal = await prisma.meal.create({
        data: {
          profileId,
          name: `${mealType[0].toUpperCase()}${mealType.slice(1)} (logged via chat)`,
          type: mealType,
          date: new Date(),
          calories: Math.round(total('calories')),
          protein: round1(total('protein')),
          carbs: round1(total('carbs')),
          fat: round1(total('fat')),
          fiber: round1(total('fiber')),
          foods: { create: resolved },
        },
      });
      return {
        ok: true,
        message: `Logged ${resolved.length} item${resolved.length === 1 ? '' : 's'} as ${mealType}: **${meal.calories} kcal**, ${meal.protein} g protein, ${meal.carbs} g carbs, ${meal.fat} g fat.`,
        refs: { mealId: meal.id },
        link: '/nutrition',
      };
    }

    case 'log_water': {
      const liters = finite(rawArgs.liters, 'Water', 0.01, 10);
      const day = startOfLocalDay();
      const profile = await prisma.profile.findUnique({ where: { id: profileId } });
      const existing = await prisma.waterEntry.findFirst({ where: { profileId, date: { gte: day, lte: endOfLocalDay() } } });
      const entry = existing
        ? await prisma.waterEntry.update({ where: { id: existing.id }, data: { amount: { increment: liters } } })
        : await prisma.waterEntry.create({ data: { profileId, date: day, amount: liters, goal: profile?.targetWater ?? 3 } });
      return {
        ok: true,
        message: `Added ${Math.round(liters * 1000)} ml of water. Today's total: **${round1(entry.amount)} L**${entry.goal ? ` of ${entry.goal} L` : ''}.`,
        refs: { waterEntryId: entry.id },
        link: '/lifestyle',
      };
    }

    case 'log_weight': {
      const kg = finite(rawArgs.kg, 'Body weight', 25, 350);
      const m = await prisma.measurement.create({ data: { profileId, date: new Date(), weight: kg } });
      await prisma.profile.update({ where: { id: profileId }, data: { weight: kg } });
      return { ok: true, message: `Logged body weight **${kg} kg** for ${toDateKey(m.date)}.`, refs: { measurementId: m.id }, link: '/progress' };
    }

    case 'log_cardio': {
      const type = Object.keys(MET).includes(String(rawArgs.type)) ? String(rawArgs.type) : 'custom';
      const durationMin = finite(rawArgs.durationMin, 'Duration (minutes)', 1, 1440);
      const distanceKm = rawArgs.distanceKm == null ? null : finite(rawArgs.distanceKm, 'Distance', 0.01, 500);
      const profile = await prisma.profile.findUnique({ where: { id: profileId } });
      const est = profile?.weight ? Math.round((MET[type] ?? 6) * profile.weight * (durationMin / 60)) : null;
      const session = await prisma.cardioSession.create({
        data: {
          profileId,
          type,
          name: `${type[0].toUpperCase()}${type.slice(1)} (logged via chat)`,
          date: new Date(),
          duration: Math.round(durationMin * 60),
          distance: distanceKm,
          pace: distanceKm ? round1(durationMin / distanceKm) : null,
          avgPace: distanceKm ? round1(durationMin / distanceKm) : null,
          speed: distanceKm ? round1(distanceKm / (durationMin / 60)) : null,
          estimatedCalories: est,
          completed: true,
        },
      });
      return {
        ok: true,
        message: `Logged ${type}: ${durationMin} min${distanceKm ? `, ${distanceKm} km (${round1(durationMin / distanceKm)} min/km)` : ''}${est ? `, ≈${est} kcal estimated` : ''}.`,
        refs: { cardioSessionId: session.id },
        link: '/cardio',
      };
    }

    case 'log_sleep': {
      const hours = finite(rawArgs.hours, 'Sleep', 0.5, 16);
      const day = startOfLocalDay();
      const wake = new Date();
      const bed = new Date(wake.getTime() - hours * 3600_000);
      const entry = await prisma.sleepEntry.upsert({
        where: { profileId_date: { profileId, date: day } },
        update: { duration: hours, bedTime: bed, wakeTime: wake },
        create: { profileId, date: day, duration: hours, bedTime: bed, wakeTime: wake },
      });
      return { ok: true, message: `Logged **${hours} h** of sleep for ${toDateKey(day)}.`, refs: { sleepEntryId: entry.id }, link: '/lifestyle' };
    }

    case 'log_steps': {
      const steps = int(rawArgs.steps, 'Steps', 1, 200_000);
      const day = startOfLocalDay();
      const profile = await prisma.profile.findUnique({ where: { id: profileId } });
      const entry = await prisma.stepsEntry.upsert({
        where: { profileId_date: { profileId, date: day } },
        update: { steps },
        create: { profileId, date: day, steps, goal: profile?.targetSteps ?? 10000 },
      });
      return { ok: true, message: `Set today's steps to **${steps.toLocaleString()}**.`, refs: { stepsEntryId: entry.id }, link: '/lifestyle' };
    }

    case 'create_workout_plan': {
      const name = str(rawArgs.name, 'Plan name', 80);
      const exercises = Array.isArray(rawArgs.exercises) ? rawArgs.exercises : [];
      if (exercises.length === 0 || exercises.length > 15) throw new ToolValidationError('A plan needs 1–15 exercises.');
      const ids = exercises.map((e) => str((e as Record<string, unknown>).exerciseId, 'exerciseId'));
      const found = await prisma.exercise.findMany({ where: { id: { in: ids }, OR: [{ profileId: null }, { profileId }] } });
      if (found.length !== new Set(ids).size) throw new ToolValidationError('Some exercises were not found.');
      const routine = await prisma.workoutRoutine.create({
        data: {
          profileId,
          name,
          description: 'Created by the FORGE assistant',
          type: 'custom',
          exercises: {
            create: exercises.map((e, i) => {
              const o = e as Record<string, unknown>;
              return {
                order: i + 1,
                exerciseId: String(o.exerciseId),
                sets: int(o.sets ?? 3, 'Sets', 1, 10),
                reps: typeof o.reps === 'string' && /^[\d,\- ]{1,20}$/.test(o.reps) ? o.reps : '8-12',
                restTime: int(o.restTime ?? 90, 'Rest', 15, 600),
              };
            }),
          },
        },
      });
      return { ok: true, message: `Created routine **${routine.name}** with ${exercises.length} exercises.`, refs: { routineId: routine.id }, link: '/workouts/routines' };
    }
  }
}
