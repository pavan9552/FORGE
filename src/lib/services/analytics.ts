import { prisma } from '@/lib/prisma';
import { toDateKey, startOfLocalDay, endOfLocalDay, addDays } from '@/lib/dates';
import { getWorkoutHistory } from '@/lib/services/workout-history';

/**
 * Analytics over real logged data.
 *
 * Conventions:
 *  - All day bucketing uses LOCAL calendar days; chart x values are `yyyy-mm-dd` keys.
 *  - Measurements can have several rows per day: we aggregate per day (last value of the day).
 *  - Nutrition uses the stored Meal totals (calories/protein/carbs/fat), which are already
 *    computed for the eaten amount. (Food macros are per 100 g; MealFood stores totals.)
 *  - Workouts come from getWorkoutHistory (WorkoutSession + legacy Workout).
 *  - Targets come from the Profile. Missing targets are reported as null — never defaulted.
 *  - A metric with no logged data is reported as null ("No data yet"), never as 0.
 */

export type TimeRange = '7d' | '30d' | '90d' | '6m' | '1y' | 'custom';
export const TIME_RANGES: TimeRange[] = ['7d', '30d', '90d', '6m', '1y', 'custom'];

export interface DateRange {
  start: Date;
  end: Date;
}

export interface Fact {
  type: 'fact';
  label: string;
  value: string | number | null;
  unit?: string;
  context?: string;
}

export interface Trend {
  type: 'trend';
  label: string;
  current: number;
  previous: number;
  change: number;
  changePercent: number;
  direction: 'up' | 'down' | 'stable';
  period: string;
  unit?: string;
}

export interface Estimate {
  type: 'estimate';
  label: string;
  value: number;
  unit: string;
  confidence: 'low' | 'medium' | 'high';
  methodology: string;
  assumptions: string[];
}

export interface Recommendation {
  type: 'recommendation';
  label: string;
  priority: 'high' | 'medium' | 'low';
  action: string;
  rationale: string;
  expectedImpact?: string;
}

export type Insight = Fact | Trend | Estimate | Recommendation;

export interface ChartDataPoint {
  /** yyyy-mm-dd local day key */
  date: string;
  value: number;
}

export interface ChartSeries {
  label: string;
  data: ChartDataPoint[];
  color?: string;
  unit?: string;
}

export interface ProfileTargets {
  calories: number | null;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
  fiber: number | null;
  steps: number | null;
  water: number | null;
  sleep: number | null;
}

export interface PeriodInfo {
  start: string; // yyyy-mm-dd
  end: string; // yyyy-mm-dd
  days: number;
  comparison: string; // e.g. "vs previous 7 days"
}

export interface WeeklyReport {
  period: PeriodInfo;
  targets: ProfileTargets;
  workouts: {
    completed: Fact;
    frequency: Fact;
    totalVolume: Fact;
    exerciseProgression: Trend[];
    personalRecords: Fact[];
  };
  cardio: {
    totalDuration: Fact;
    sessions: Fact;
    types: Fact[];
  };
  steps: {
    average: Fact;
    total: Fact;
    daysOverGoal: Fact;
  };
  nutrition: {
    avgCalories: Fact;
    avgProtein: Fact;
    avgCarbs: Fact;
    avgFat: Fact;
    adherenceScore: Fact;
  };
  weight: {
    trend: Trend | null;
    current: Fact | null;
  };
  sleep: {
    avgDuration: Fact;
    avgQuality: Fact;
  };
  hydration: {
    avgLiters: Fact;
    daysOverGoal: Fact;
  };
  habits: {
    completionRate: Fact;
    activeHabits: Fact;
  };
  /** Daily series over the period (only days with data). */
  series: {
    volume: ChartDataPoint[];
    calories: ChartDataPoint[];
    protein: ChartDataPoint[];
    steps: ChartDataPoint[];
    sleep: ChartDataPoint[];
  };
  insights: Insight[];
  generatedAt: Date;
}

export interface MonthlyReport {
  period: PeriodInfo;
  targets: ProfileTargets;
  weight: {
    trend: Trend | null;
    bodyFatTrend: Trend | null;
    measurements: Record<string, Trend | null>;
  };
  workouts: {
    consistency: Trend | null;
    perWeek: number;
    strengthProgression: Trend[];
  };
  nutrition: {
    consistency: Trend | null;
    proteinTrend: Trend | null;
  };
  cardio: {
    progression: Trend | null;
    totalMinutes: number;
  };
  habits: {
    completionRate: number | null;
    activeHabits: number;
  };
  photos: {
    timeline: Array<{ date: string; types: string[]; weight?: number; bodyFat?: number }>;
  };
  series: {
    weight: ChartDataPoint[];
    calorieAdherence: ChartDataPoint[];
    protein: ChartDataPoint[];
  };
  insights: Insight[];
  generatedAt: Date;
}

// ---------------------------------------------------------------------------
// Date helpers
// ---------------------------------------------------------------------------

function subMonthsLocal(date: Date, months: number): Date {
  const d = new Date(date);
  d.setMonth(d.getMonth() - months);
  return d;
}

function daysBetweenInclusive(start: Date, end: Date): number {
  // Use local-midnight dates; round to absorb DST shifts.
  const a = startOfLocalDay(start).getTime();
  const b = startOfLocalDay(end).getTime();
  return Math.round((b - a) / 86400000) + 1;
}

/**
 * Presets are relative to `end` (today by default). Only `custom` uses `customStart`.
 */
function getDateRange(range: TimeRange, customStart?: Date, customEnd?: Date): DateRange {
  const end = endOfLocalDay(customEnd ?? new Date());
  let start: Date;
  switch (range) {
    case '7d':
      start = startOfLocalDay(addDays(end, -6));
      break;
    case '30d':
      start = startOfLocalDay(addDays(end, -29));
      break;
    case '90d':
      start = startOfLocalDay(addDays(end, -89));
      break;
    case '6m':
      start = startOfLocalDay(addDays(subMonthsLocal(end, 6), 1));
      break;
    case '1y':
      start = startOfLocalDay(addDays(subMonthsLocal(end, 12), 1));
      break;
    case 'custom':
      start = startOfLocalDay(customStart ?? addDays(end, -29));
      break;
    default:
      start = startOfLocalDay(addDays(end, -29));
  }
  if (start > end) start = startOfLocalDay(end);
  return { start, end };
}

/** The equally long period immediately before `period`. */
function previousPeriodOf(period: DateRange): DateRange {
  const days = daysBetweenInclusive(period.start, period.end);
  const end = endOfLocalDay(addDays(period.start, -1));
  const start = startOfLocalDay(addDays(period.start, -days));
  return { start, end };
}

function periodInfo(period: DateRange): PeriodInfo {
  const days = daysBetweenInclusive(period.start, period.end);
  return {
    start: toDateKey(period.start),
    end: toDateKey(period.end),
    days,
    comparison: `vs previous ${days} day${days === 1 ? '' : 's'}`,
  };
}

// ---------------------------------------------------------------------------
// Math helpers
// ---------------------------------------------------------------------------

const round = (n: number, dp = 1) => Math.round(n * 10 ** dp) / 10 ** dp;
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

function calculateTrend(
  currentValues: number[],
  previousValues: number[],
  label: string,
  unit: string,
  period: string
): Trend | null {
  const currentAvg = avg(currentValues);
  const previousAvg = avg(previousValues);
  if (currentAvg === null || previousAvg === null) return null;
  return trendFromValues(currentAvg, previousAvg, label, unit, period);
}

function trendFromValues(current: number, previous: number, label: string, unit: string, period: string): Trend {
  const change = current - previous;
  const changePercent = previous !== 0 ? (change / previous) * 100 : 0;
  let direction: Trend['direction'] = 'stable';
  if (previous === 0 ? change !== 0 : Math.abs(changePercent) > 5) direction = change > 0 ? 'up' : 'down';
  return {
    type: 'trend',
    label,
    current: round(current, 2),
    previous: round(previous, 2),
    change: round(change, 2),
    changePercent: round(changePercent, 2),
    direction,
    period,
    unit,
  };
}

// ---------------------------------------------------------------------------
// Data loaders (all bucketed per local day)
// ---------------------------------------------------------------------------

export async function getProfileTargets(profileId: string): Promise<ProfileTargets> {
  const p = await prisma.profile.findUnique({
    where: { id: profileId },
    select: {
      targetCalories: true, targetProtein: true, targetCarbs: true, targetFat: true,
      targetFiber: true, targetSteps: true, targetWater: true, targetSleep: true,
    },
  });
  return {
    calories: p?.targetCalories ?? null,
    protein: p?.targetProtein ?? null,
    carbs: p?.targetCarbs ?? null,
    fat: p?.targetFat ?? null,
    fiber: p?.targetFiber ?? null,
    steps: p?.targetSteps ?? null,
    water: p?.targetWater ?? null,
    sleep: p?.targetSleep ?? null,
  };
}

interface DayNutrition { calories: number; protein: number; carbs: number; fat: number; fiber: number }

/** Per-day nutrition totals from stored Meal totals (falls back to summing MealFood rows). */
export async function getNutritionByDay(profileId: string, range: DateRange): Promise<Map<string, DayNutrition>> {
  const meals = await prisma.meal.findMany({
    where: { profileId, date: { gte: range.start, lte: range.end } },
    orderBy: { date: 'asc' },
    include: { foods: { select: { calories: true, protein: true, carbs: true, fat: true, fiber: true } } },
  });
  const byDay = new Map<string, DayNutrition>();
  for (const meal of meals) {
    const key = toDateKey(meal.date);
    const day = byDay.get(key) ?? { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };
    const mealHasTotals = (meal.calories ?? 0) > 0 || (meal.protein ?? 0) > 0 || (meal.carbs ?? 0) > 0 || (meal.fat ?? 0) > 0;
    if (mealHasTotals || meal.foods.length === 0) {
      day.calories += meal.calories ?? 0;
      day.protein += meal.protein ?? 0;
      day.carbs += meal.carbs ?? 0;
      day.fat += meal.fat ?? 0;
      day.fiber += meal.fiber ?? 0;
    } else {
      for (const f of meal.foods) {
        day.calories += f.calories ?? 0;
        day.protein += f.protein ?? 0;
        day.carbs += f.carbs ?? 0;
        day.fat += f.fat ?? 0;
        day.fiber += f.fiber ?? 0;
      }
    }
    byDay.set(key, day);
  }
  return byDay;
}

type MeasurementField = 'weight' | 'bodyFat' | 'muscleMass' | 'chest' | 'waist' | 'hips' | 'bicep' | 'thigh' | 'calf' | 'neck' | 'forearm' | 'shoulder';
const BODY_FIELDS: MeasurementField[] = ['chest', 'waist', 'hips', 'bicep', 'thigh', 'calf', 'neck', 'forearm', 'shoulder'];

/**
 * Per-day measurement values for a field: the LAST non-null value logged that day.
 * (The DB may contain duplicate rows per day; they are aggregated, not deleted.)
 */
async function getMeasurementByDay(profileId: string, range: DateRange, fields: MeasurementField[]) {
  const rows = await prisma.measurement.findMany({
    where: { profileId, date: { gte: range.start, lte: range.end } },
    orderBy: [{ date: 'asc' }, { createdAt: 'asc' }],
  });
  const out = {} as Record<MeasurementField, ChartDataPoint[]>;
  for (const field of fields) {
    const byDay = new Map<string, number>();
    for (const r of rows) {
      const v = r[field];
      if (v !== null && v !== undefined) byDay.set(toDateKey(r.date), v);
    }
    out[field] = Array.from(byDay.entries()).map(([date, value]) => ({ date, value }));
  }
  return out;
}

async function getDailyEntries(
  model: 'steps' | 'water' | 'sleep',
  profileId: string,
  range: DateRange
): Promise<Map<string, { value: number; quality?: number | null; goal?: number | null }>> {
  const where = { profileId, date: { gte: range.start, lte: range.end } };
  const byDay = new Map<string, { value: number; quality?: number | null; goal?: number | null }>();
  if (model === 'steps') {
    const rows = await prisma.stepsEntry.findMany({ where, orderBy: { date: 'asc' } });
    for (const r of rows) {
      const key = toDateKey(r.date);
      const prev = byDay.get(key);
      byDay.set(key, { value: (prev?.value ?? 0) + r.steps, goal: r.goal });
    }
  } else if (model === 'water') {
    const rows = await prisma.waterEntry.findMany({ where, orderBy: { date: 'asc' } });
    for (const r of rows) {
      const key = toDateKey(r.date);
      const prev = byDay.get(key);
      byDay.set(key, { value: (prev?.value ?? 0) + r.amount, goal: r.goal });
    }
  } else {
    const rows = await prisma.sleepEntry.findMany({ where, orderBy: { date: 'asc' } });
    for (const r of rows) {
      const key = toDateKey(r.date);
      const prev = byDay.get(key);
      byDay.set(key, { value: (prev?.value ?? 0) + (r.duration ?? 0), quality: r.quality ?? prev?.quality ?? null });
    }
  }
  return byDay;
}

/** Per-exercise volume per workout (sessions: completed non-warmup sets; legacy: sets*reps*weight). */
async function getExerciseVolumes(profileId: string, range: DateRange): Promise<Map<string, number[]>> {
  const [sessions, legacy] = await Promise.all([
    prisma.workoutSession.findMany({
      where: { profileId, date: { gte: range.start, lte: range.end }, OR: [{ completed: true }, { status: 'completed' }] },
      include: {
        exercises: {
          include: {
            exercise: { select: { name: true } },
            sets: { select: { weight: true, reps: true, completed: true, isWarmup: true } },
          },
        },
      },
    }),
    prisma.workout.findMany({
      where: { profileId, date: { gte: range.start, lte: range.end }, completed: true },
      include: { exercises: { include: { exercise: { select: { name: true } } } } },
    }),
  ]);
  const map = new Map<string, number[]>();
  const push = (name: string, vol: number) => {
    if (!map.has(name)) map.set(name, []);
    map.get(name)!.push(vol);
  };
  for (const s of sessions) {
    for (const ex of s.exercises) {
      const sets = ex.sets.filter((x) => x.completed && !x.isWarmup);
      if (!sets.length) continue;
      push(ex.exercise.name, sets.reduce((sum, x) => sum + x.weight * x.reps, 0));
    }
  }
  for (const w of legacy) {
    for (const ex of w.exercises) push(ex.exercise.name, ex.sets * ex.reps * ex.weight);
  }
  return map;
}

function exerciseTrends(current: Map<string, number[]>, previous: Map<string, number[]>, period: string, minPoints = 1): Trend[] {
  const trends: Trend[] = [];
  for (const [name, vols] of current) {
    const prev = previous.get(name);
    if (!prev || vols.length < minPoints || prev.length < minPoints) continue;
    const t = calculateTrend(vols, prev, name, 'kg', period);
    if (t) trends.push(t);
  }
  return trends.sort((a, b) => Math.abs(b.changePercent) - Math.abs(a.changePercent));
}

/** Habit completion rate within the period for ACTIVE habits only. */
async function getHabitCompletion(profileId: string, range: DateRange) {
  const habits = await prisma.habit.findMany({
    where: { profileId, isActive: true },
    include: { completions: { where: { date: { gte: range.start, lte: range.end } } } },
  });
  let expected = 0;
  let done = 0;
  for (const h of habits) {
    const from = h.startDate > range.start ? h.startDate : range.start;
    const to = h.endDate && h.endDate < range.end ? h.endDate : range.end;
    if (from > to) continue;
    const days = daysBetweenInclusive(from, to);
    const periods = h.frequency === 'weekly' ? days / 7 : days;
    expected += periods * h.targetCount;
    done += h.completions.reduce((a, c) => a + c.count, 0);
  }
  return {
    activeHabits: habits.length,
    rate: expected > 0 ? Math.min(100, Math.round((done / expected) * 100)) : null,
  };
}

function nullFact(label: string, unit?: string, context = 'No data yet'): Fact {
  return { type: 'fact', label, value: null, unit, context };
}

function mapToSeries<T>(map: Map<string, T>, pick: (v: T) => number, dp = 1): ChartDataPoint[] {
  return Array.from(map.entries())
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([date, v]) => ({ date, value: round(pick(v), dp) }));
}

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------

export const analyticsService = {
  getDateRange,

  /** Period report (default: last 7 days ending today) compared with the preceding period. */
  async generateWeeklyReport(profileId: string, range: TimeRange = '7d', customStart?: Date, customEnd?: Date): Promise<WeeklyReport> {
    const period = getDateRange(range, customStart, customEnd);
    const prev = previousPeriodOf(period);
    const info = periodInfo(period);
    const cmp = info.comparison;
    const weeks = info.days / 7;

    const [
      targets, workouts, prevWorkouts, nutrition, prevNutrition, cardio, steps, prevSteps,
      sleep, water, habits, weight, prevWeight, records, exVol, prevExVol,
    ] = await Promise.all([
      getProfileTargets(profileId),
      getWorkoutHistory(profileId, period),
      getWorkoutHistory(profileId, prev),
      getNutritionByDay(profileId, period),
      getNutritionByDay(profileId, prev),
      prisma.cardioSession.findMany({ where: { profileId, date: { gte: period.start, lte: period.end } } }),
      getDailyEntries('steps', profileId, period),
      getDailyEntries('steps', profileId, prev),
      getDailyEntries('sleep', profileId, period),
      getDailyEntries('water', profileId, period),
      getHabitCompletion(profileId, period),
      getMeasurementByDay(profileId, period, ['weight']),
      getMeasurementByDay(profileId, prev, ['weight']),
      prisma.personalRecord.findMany({
        where: { profileId, date: { gte: period.start, lte: period.end } },
        include: { exercise: { select: { name: true } } },
        orderBy: { date: 'desc' },
      }),
      getExerciseVolumes(profileId, period),
      getExerciseVolumes(profileId, prev),
    ]);

    // Workouts
    const completedWorkouts = workouts.length;
    const volumes = workouts.map((w) => w.volumeKg).filter((v): v is number => v !== null);
    const prevVolumes = prevWorkouts.map((w) => w.volumeKg).filter((v): v is number => v !== null);
    const totalVolume = round(volumes.reduce((a, b) => a + b, 0), 0);
    const volumeTrend = volumes.length && prevVolumes.length
      ? trendFromValues(totalVolume, prevVolumes.reduce((a, b) => a + b, 0), 'Total Training Volume', 'kg', cmp)
      : null;
    const perWeek = round(completedWorkouts / weeks, 1);
    const exerciseProgression = exerciseTrends(exVol, prevExVol, cmp);

    const volumeByDay = new Map<string, number>();
    for (const w of workouts) {
      if (w.volumeKg === null) continue;
      const key = toDateKey(new Date(w.date));
      volumeByDay.set(key, (volumeByDay.get(key) ?? 0) + w.volumeKg);
    }

    const personalRecords: Fact[] = records.map((r) => ({
      type: 'fact',
      label: r.exercise?.name || r.type.replace(/_/g, ' '),
      value: r.value,
      unit: r.unit,
      context: `${r.type.replace(/_/g, ' ')} on ${toDateKey(r.date)}`,
    }));

    // Cardio (duration stored in seconds)
    const cardioMinutes = Math.round(cardio.reduce((s, c) => s + (c.duration || 0), 0) / 60);
    const cardioTypes = cardio.reduce((acc, c) => { acc[c.type] = (acc[c.type] || 0) + 1; return acc; }, {} as Record<string, number>);
    const cardioTypeFacts: Fact[] = Object.entries(cardioTypes).map(([type, count]) => ({ type: 'fact', label: type, value: count, unit: 'sessions' }));

    // Steps
    const stepVals = Array.from(steps.values()).map((s) => s.value);
    const avgSteps = avg(stepVals);
    const stepGoal = targets.steps;
    const stepsOverGoal = stepGoal ? stepVals.filter((v) => v >= stepGoal).length : null;
    const stepsTrend = calculateTrend(stepVals, Array.from(prevSteps.values()).map((s) => s.value), 'Daily Steps', 'steps', cmp);

    // Nutrition
    const nDays = Array.from(nutrition.values());
    const avgCalories = avg(nDays.map((d) => d.calories));
    const avgProtein = avg(nDays.map((d) => d.protein));
    const avgCarbs = avg(nDays.map((d) => d.carbs));
    const avgFat = avg(nDays.map((d) => d.fat));
    let adherenceScore: number | null = null;
    if (nDays.length && (targets.calories || targets.protein)) {
      const parts: number[] = [];
      if (targets.calories) parts.push(avg(nDays.map((d) => Math.max(0, 1 - Math.abs(d.calories - targets.calories!) / targets.calories!)))!);
      if (targets.protein) parts.push(avg(nDays.map((d) => Math.min(1, d.protein / targets.protein!)))!);
      adherenceScore = Math.round((parts.reduce((a, b) => a + b, 0) / parts.length) * 100);
    }
    const caloriesTrend = calculateTrend(nDays.map((d) => d.calories), Array.from(prevNutrition.values()).map((d) => d.calories), 'Daily Calories', 'kcal', cmp);

    // Weight (per-day aggregated)
    const weightVals = weight.weight.map((p) => p.value);
    const prevWeightVals = prevWeight.weight.map((p) => p.value);
    const weightTrend = calculateTrend(weightVals, prevWeightVals, 'Weight', 'kg', cmp);

    // Sleep
    const sleepVals = Array.from(sleep.values());
    const avgSleep = avg(sleepVals.map((s) => s.value));
    const qualityVals = sleepVals.map((s) => s.quality).filter((q): q is number => q !== null && q !== undefined);
    const avgQuality = avg(qualityVals);

    // Hydration
    const waterVals = Array.from(water.values()).map((w) => w.value);
    const avgWater = avg(waterVals);
    const waterOverGoal = targets.water ? waterVals.filter((v) => v >= targets.water!).length : null;

    // Insights
    const insights: Insight[] = [];
    insights.push({ type: 'fact', label: 'Workouts Completed', value: completedWorkouts, unit: 'sessions', context: `${perWeek}/week over ${info.days} days` });
    if (volumes.length) insights.push({ type: 'fact', label: 'Total Training Volume', value: totalVolume, unit: 'kg', context: volumeTrend ? `${volumeTrend.changePercent >= 0 ? '+' : ''}${volumeTrend.changePercent}% ${cmp}` : 'No previous-period data' });
    if (avgCalories !== null) insights.push({ type: 'fact', label: 'Average Daily Calories', value: Math.round(avgCalories), unit: 'kcal', context: `${targets.calories ? `Target: ${targets.calories}` : 'No target set'} · ${nDays.length} day(s) logged` });
    if (avgProtein !== null) insights.push({ type: 'fact', label: 'Average Daily Protein', value: round(avgProtein), unit: 'g', context: targets.protein ? `Target: ${targets.protein}g` : 'No target set' });
    if (avgSteps !== null) insights.push({ type: 'fact', label: 'Average Daily Steps', value: Math.round(avgSteps), unit: 'steps', context: stepGoal ? `Target: ${stepGoal.toLocaleString()} · ${stepsOverGoal}/${stepVals.length} days at goal` : 'No target set' });
    if (avgSleep !== null) insights.push({ type: 'fact', label: 'Average Sleep', value: round(avgSleep), unit: 'hours', context: `${avgQuality !== null ? `Quality: ${round(avgQuality)}/10 · ` : ''}${targets.sleep ? `Target: ${targets.sleep}h` : 'No target set'}` });
    if (avgWater !== null) insights.push({ type: 'fact', label: 'Average Hydration', value: round(avgWater), unit: 'L', context: targets.water ? `Target: ${targets.water}L · ${waterOverGoal}/${waterVals.length} days at goal` : 'No target set' });
    if (habits.rate !== null) insights.push({ type: 'fact', label: 'Habit Completion', value: habits.rate, unit: '%', context: `${habits.activeHabits} active habit(s)` });

    for (const t of [volumeTrend, stepsTrend, caloriesTrend, weightTrend]) if (t) insights.push(t);

    if (avgProtein !== null && targets.protein && targets.protein - avgProtein > 0) {
      insights.push({
        type: 'estimate',
        label: 'Protein Gap',
        value: Math.round(targets.protein - avgProtein),
        unit: 'g/day',
        confidence: nDays.length >= 5 ? 'high' : nDays.length >= 3 ? 'medium' : 'low',
        methodology: `Profile protein target (${targets.protein}g) minus average logged intake over ${nDays.length} day(s)`,
        assumptions: ['All meals were logged', 'Current intake pattern continues'],
      });
    }

    if (perWeek < 3) {
      const missing = Math.max(1, Math.ceil(3 - perWeek));
      insights.push({
        type: 'recommendation',
        label: 'Increase Workout Frequency',
        priority: completedWorkouts === 0 ? 'high' : 'medium',
        action: `Aim for ${missing} more workout${missing > 1 ? 's' : ''} per week`,
        rationale: `You averaged ${perWeek} workouts/week; ~3 sessions/week is a common minimum for steady progress`,
        expectedImpact: 'Improved strength, muscle retention, metabolic health',
      });
    }
    if (avgProtein !== null && targets.protein && avgProtein < targets.protein * 0.8) {
      insights.push({
        type: 'recommendation',
        label: 'Increase Protein Intake',
        priority: 'high',
        action: `Add ~${Math.round(targets.protein - avgProtein)}g protein daily (shake, Greek yogurt, lean meat)`,
        rationale: `Logged average ${round(avgProtein)}g vs ${targets.protein}g target`,
        expectedImpact: 'Better recovery and muscle retention',
      });
    }
    if (avgSteps !== null && stepGoal && avgSteps < stepGoal * 0.7) {
      insights.push({
        type: 'recommendation',
        label: 'Increase Daily Activity',
        priority: avgSteps < stepGoal * 0.5 ? 'high' : 'medium',
        action: 'Add a 15-20 min walk after meals',
        rationale: `Average ${Math.round(avgSteps).toLocaleString()} steps/day vs ${stepGoal.toLocaleString()} target`,
        expectedImpact: 'Higher daily energy expenditure, better recovery',
      });
    }
    if (avgSleep !== null && avgSleep < (targets.sleep ?? 7) - 0.5) {
      insights.push({
        type: 'recommendation',
        label: 'Prioritize Sleep',
        priority: avgSleep < 6 ? 'high' : 'medium',
        action: 'Keep consistent bed/wake times and extend your sleep window',
        rationale: `Average ${round(avgSleep)}h vs ${targets.sleep ?? 7}h target`,
        expectedImpact: 'Better recovery and performance',
      });
    }
    if (habits.rate !== null && habits.rate < 60) {
      insights.push({
        type: 'recommendation',
        label: 'Focus on Keystone Habits',
        priority: 'medium',
        action: 'Pick 2-3 highest-impact habits; archive the rest',
        rationale: `Completion rate ${habits.rate}% across ${habits.activeHabits} active habit(s)`,
        expectedImpact: 'Higher consistency on key behaviors',
      });
    }

    return {
      period: info,
      targets,
      workouts: {
        completed: { type: 'fact', label: 'Completed', value: completedWorkouts, unit: 'sessions' },
        frequency: { type: 'fact', label: 'Frequency', value: perWeek, unit: '/week', context: `${completedWorkouts} in ${info.days} days` },
        totalVolume: volumes.length ? { type: 'fact', label: 'Total Volume', value: totalVolume, unit: 'kg', context: volumeTrend ? `${volumeTrend.changePercent >= 0 ? '+' : ''}${volumeTrend.changePercent}% ${cmp}` : undefined } : nullFact('Total Volume', 'kg'),
        exerciseProgression,
        personalRecords,
      },
      cardio: {
        totalDuration: { type: 'fact', label: 'Total Duration', value: cardioMinutes, unit: 'min' },
        sessions: { type: 'fact', label: 'Sessions', value: cardio.length, unit: '' },
        types: cardioTypeFacts,
      },
      steps: {
        average: avgSteps !== null ? { type: 'fact', label: 'Average', value: Math.round(avgSteps), unit: 'steps' } : nullFact('Average', 'steps'),
        total: { type: 'fact', label: 'Total', value: stepVals.reduce((a, b) => a + b, 0), unit: 'steps' },
        daysOverGoal: stepsOverGoal !== null ? { type: 'fact', label: 'Days Over Goal', value: stepsOverGoal, unit: `/${stepVals.length}` } : nullFact('Days Over Goal', undefined, 'No step target set'),
      },
      nutrition: {
        avgCalories: avgCalories !== null ? { type: 'fact', label: 'Avg Calories', value: Math.round(avgCalories), unit: 'kcal' } : nullFact('Avg Calories', 'kcal'),
        avgProtein: avgProtein !== null ? { type: 'fact', label: 'Avg Protein', value: round(avgProtein), unit: 'g' } : nullFact('Avg Protein', 'g'),
        avgCarbs: avgCarbs !== null ? { type: 'fact', label: 'Avg Carbs', value: round(avgCarbs), unit: 'g' } : nullFact('Avg Carbs', 'g'),
        avgFat: avgFat !== null ? { type: 'fact', label: 'Avg Fat', value: round(avgFat), unit: 'g' } : nullFact('Avg Fat', 'g'),
        adherenceScore: adherenceScore !== null
          ? { type: 'fact', label: 'Adherence', value: adherenceScore, unit: '%', context: 'Average of calorie closeness to target and protein % of target, per logged day' }
          : nullFact('Adherence', '%', nDays.length ? 'No nutrition target set' : 'No data yet'),
      },
      weight: {
        trend: weightTrend,
        current: weight.weight.length ? { type: 'fact', label: 'Current Weight', value: weight.weight[weight.weight.length - 1].value, unit: 'kg' } : null,
      },
      sleep: {
        avgDuration: avgSleep !== null ? { type: 'fact', label: 'Avg Duration', value: round(avgSleep), unit: 'h' } : nullFact('Avg Duration', 'h'),
        avgQuality: avgQuality !== null ? { type: 'fact', label: 'Avg Quality', value: round(avgQuality), unit: '/10' } : nullFact('Avg Quality', '/10'),
      },
      hydration: {
        avgLiters: avgWater !== null ? { type: 'fact', label: 'Avg Liters', value: round(avgWater), unit: 'L' } : nullFact('Avg Liters', 'L'),
        daysOverGoal: waterOverGoal !== null ? { type: 'fact', label: 'Days Over Goal', value: waterOverGoal, unit: `/${waterVals.length}` } : nullFact('Days Over Goal', undefined, 'No water target set'),
      },
      habits: {
        completionRate: habits.rate !== null ? { type: 'fact', label: 'Completion Rate', value: habits.rate, unit: '%' } : nullFact('Completion Rate', '%'),
        activeHabits: { type: 'fact', label: 'Active Habits', value: habits.activeHabits, unit: '' },
      },
      series: {
        volume: mapToSeries(volumeByDay, (v) => v, 0),
        calories: mapToSeries(nutrition, (d) => d.calories, 0),
        protein: mapToSeries(nutrition, (d) => d.protein),
        steps: mapToSeries(steps, (s) => s.value, 0),
        sleep: mapToSeries(sleep, (s) => s.value),
      },
      insights,
      generatedAt: new Date(),
    };
  },

  /** Longer-horizon report (default: last 30 days) compared with the preceding period. */
  async generateMonthlyReport(profileId: string, range: TimeRange = '30d', customStart?: Date, customEnd?: Date): Promise<MonthlyReport> {
    const period = getDateRange(range, customStart, customEnd);
    const prev = previousPeriodOf(period);
    const info = periodInfo(period);
    const cmp = info.comparison;
    const weeks = info.days / 7;
    const allFields: MeasurementField[] = ['weight', 'bodyFat', ...BODY_FIELDS];

    const [targets, meas, prevMeas, workouts, prevWorkouts, nutrition, prevNutrition, cardio, prevCardio, habits, photos, exVol, prevExVol] = await Promise.all([
      getProfileTargets(profileId),
      getMeasurementByDay(profileId, period, allFields),
      getMeasurementByDay(profileId, prev, allFields),
      getWorkoutHistory(profileId, period),
      getWorkoutHistory(profileId, prev),
      getNutritionByDay(profileId, period),
      getNutritionByDay(profileId, prev),
      prisma.cardioSession.findMany({ where: { profileId, date: { gte: period.start, lte: period.end } }, select: { duration: true } }),
      prisma.cardioSession.findMany({ where: { profileId, date: { gte: prev.start, lte: prev.end } }, select: { duration: true } }),
      getHabitCompletion(profileId, period),
      prisma.progressPhoto.findMany({ where: { profileId, date: { gte: period.start, lte: period.end } }, orderBy: { date: 'asc' } }),
      getExerciseVolumes(profileId, period),
      getExerciseVolumes(profileId, prev),
    ]);

    const vals = (m: typeof meas, f: MeasurementField) => m[f].map((p) => p.value);
    const weightTrend = calculateTrend(vals(meas, 'weight'), vals(prevMeas, 'weight'), 'Weight', 'kg', cmp);
    const bodyFatTrend = calculateTrend(vals(meas, 'bodyFat'), vals(prevMeas, 'bodyFat'), 'Body Fat', '%', cmp);
    const measurementsTrends: Record<string, Trend | null> = {};
    for (const f of BODY_FIELDS) measurementsTrends[f] = calculateTrend(vals(meas, f), vals(prevMeas, f), f, 'cm', cmp);

    const perWeek = round(workouts.length / weeks, 2);
    const prevPerWeek = round(prevWorkouts.length / weeks, 2);
    const consistency = workouts.length || prevWorkouts.length
      ? trendFromValues(perWeek, prevPerWeek, 'Weekly Workout Frequency', 'sessions/week', cmp)
      : null;

    const strengthProgression = exerciseTrends(exVol, prevExVol, cmp);

    const nDays = Array.from(nutrition.entries());
    const pDays = Array.from(prevNutrition.values());
    const nutritionConsistency = targets.calories
      ? calculateTrend(
          nDays.map(([, d]) => Math.min(100, (d.calories / targets.calories!) * 100)),
          pDays.map((d) => Math.min(100, (d.calories / targets.calories!) * 100)),
          'Calorie Adherence', '% of target', cmp)
      : null;
    const proteinTrend = calculateTrend(nDays.map(([, d]) => d.protein), pDays.map((d) => d.protein), 'Protein Intake', 'g/day', cmp);

    const cardioMin = cardio.reduce((s, c) => s + (c.duration || 0), 0) / 60;
    const prevCardioMin = prevCardio.reduce((s, c) => s + (c.duration || 0), 0) / 60;
    const cardioProgression = cardio.length || prevCardio.length
      ? trendFromValues(round(cardioMin, 0), round(prevCardioMin, 0), 'Total Cardio Duration', 'min', cmp)
      : null;

    const insights: Insight[] = [];
    for (const t of [weightTrend, bodyFatTrend, consistency, nutritionConsistency, proteinTrend, cardioProgression]) if (t) insights.push(t);
    for (const sp of strengthProgression.slice(0, 5)) insights.push(sp);

    if (weightTrend && weightTrend.direction === 'up' && weightTrend.changePercent > 2) {
      insights.push({
        type: 'recommendation',
        label: 'Weight Trending Up',
        priority: 'medium',
        action: 'Review calorie intake against your goal',
        rationale: `Average weight up ${weightTrend.changePercent.toFixed(1)}% ${cmp}`,
        expectedImpact: 'Keep weight change aligned with your goal',
      });
    }
    if (consistency && consistency.direction === 'down') {
      insights.push({
        type: 'recommendation',
        label: 'Declining Workout Consistency',
        priority: 'high',
        action: 'Schedule fixed workout days each week',
        rationale: `Frequency dropped from ${consistency.previous.toFixed(1)} to ${consistency.current.toFixed(1)} sessions/week`,
        expectedImpact: 'Restore training stimulus',
      });
    }

    return {
      period: info,
      targets,
      weight: { trend: weightTrend, bodyFatTrend, measurements: measurementsTrends },
      workouts: { consistency, perWeek, strengthProgression },
      nutrition: { consistency: nutritionConsistency, proteinTrend },
      cardio: { progression: cardioProgression, totalMinutes: Math.round(cardioMin) },
      habits: { completionRate: habits.rate, activeHabits: habits.activeHabits },
      photos: {
        timeline: photos.map((p) => ({
          date: toDateKey(p.date),
          types: [p.type],
          weight: p.weight ?? undefined,
          bodyFat: p.bodyFat ?? undefined,
        })),
      },
      series: {
        weight: meas.weight,
        calorieAdherence: targets.calories
          ? nDays.map(([date, d]) => ({ date, value: round((d.calories / targets.calories!) * 100, 0) })).sort((a, b) => (a.date < b.date ? -1 : 1))
          : [],
        protein: mapToSeries(nutrition, (d) => d.protein),
      },
      insights,
      generatedAt: new Date(),
    };
  },

  async getChartData(profileId: string, metric: string, range: TimeRange = '30d', customStart?: Date, customEnd?: Date): Promise<ChartSeries[]> {
    const period = getDateRange(range, customStart, customEnd);

    switch (metric) {
      case 'weight':
      case 'bodyFat': {
        const m = await getMeasurementByDay(profileId, period, [metric]);
        return [metric === 'weight'
          ? { label: 'Weight', data: m.weight, color: '#22c55e', unit: 'kg' }
          : { label: 'Body Fat %', data: m.bodyFat, color: '#f97316', unit: '%' }];
      }
      case 'workouts':
      case 'volume': {
        const history = await getWorkoutHistory(profileId, period);
        const byDay = new Map<string, number>();
        for (const w of history) {
          const key = toDateKey(new Date(w.date));
          if (metric === 'workouts') byDay.set(key, (byDay.get(key) ?? 0) + 1);
          else if (w.volumeKg !== null) byDay.set(key, (byDay.get(key) ?? 0) + w.volumeKg);
        }
        return [metric === 'workouts'
          ? { label: 'Workouts', data: mapToSeries(byDay, (v) => v, 0), color: '#3b82f6', unit: 'sessions' }
          : { label: 'Training Volume', data: mapToSeries(byDay, (v) => v, 0), color: '#3b82f6', unit: 'kg' }];
      }
      case 'calories':
      case 'protein': {
        const n = await getNutritionByDay(profileId, period);
        return [metric === 'calories'
          ? { label: 'Daily Calories', data: mapToSeries(n, (d) => d.calories, 0), color: '#eab308', unit: 'kcal' }
          : { label: 'Daily Protein', data: mapToSeries(n, (d) => d.protein), color: '#ef4444', unit: 'g' }];
      }
      case 'steps': {
        const s = await getDailyEntries('steps', profileId, period);
        return [{ label: 'Daily Steps', data: mapToSeries(s, (v) => v.value, 0), color: '#06b6d4', unit: 'steps' }];
      }
      case 'sleep': {
        const s = await getDailyEntries('sleep', profileId, period);
        const quality = new Map(Array.from(s.entries()).filter(([, v]) => v.quality !== null && v.quality !== undefined));
        return [
          { label: 'Sleep Duration', data: mapToSeries(s, (v) => v.value), color: '#8b5cf6', unit: 'h' },
          { label: 'Sleep Quality', data: mapToSeries(quality, (v) => v.quality as number), color: '#a855f7', unit: '/10' },
        ];
      }
      case 'water': {
        const w = await getDailyEntries('water', profileId, period);
        return [{ label: 'Water Intake', data: mapToSeries(w, (v) => v.value), color: '#0ea5e9', unit: 'L' }];
      }
      default:
        return [];
    }
  },

  /**
   * Dashboard snapshot for one local day: today's real values, yesterday for comparison,
   * profile targets, recent workouts and a 7-day series (null where nothing was logged).
   */
  async getDashboard(profileId: string, day: Date) {
    const today = { start: startOfLocalDay(day), end: endOfLocalDay(day) };
    const yesterday = { start: startOfLocalDay(addDays(day, -1)), end: endOfLocalDay(addDays(day, -1)) };
    const week = { start: startOfLocalDay(addDays(day, -6)), end: endOfLocalDay(day) };
    const todayKey = toDateKey(day);
    const yesterdayKey = toDateKey(addDays(day, -1));

    const [profile, targets, nutrition, steps, water, sleep, cardioToday, weekWorkouts, recentWorkouts, latestMeasurement] = await Promise.all([
      prisma.profile.findUnique({ where: { id: profileId }, select: { id: true, name: true, avatar: true, weight: true, fitnessGoal: true } }),
      getProfileTargets(profileId),
      getNutritionByDay(profileId, { start: yesterday.start, end: today.end }),
      getDailyEntries('steps', profileId, week),
      getDailyEntries('water', profileId, week),
      getDailyEntries('sleep', profileId, week),
      prisma.cardioSession.findMany({
        where: { profileId, date: { gte: today.start, lte: today.end } },
        select: { calories: true, estimatedCalories: true, duration: true },
      }),
      getWorkoutHistory(profileId, week),
      getWorkoutHistory(profileId, { limit: 5 }),
      prisma.measurement.findFirst({
        where: { profileId, OR: [{ weight: { not: null } }, { bodyFat: { not: null } }] },
        orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
        select: { date: true, weight: true, bodyFat: true },
      }),
    ]);

    const n = (key: string) => {
      const d = nutrition.get(key);
      return d ? { calories: Math.round(d.calories), protein: round(d.protein), carbs: round(d.carbs), fat: round(d.fat), fiber: round(d.fiber) } : null;
    };

    const cardioWithCalories = cardioToday.filter((c) => c.calories != null || c.estimatedCalories != null);

    const weekKeys = Array.from({ length: 7 }, (_, i) => toDateKey(addDays(week.start, i)));
    const workoutsByDay = new Map<string, { count: number; volume: number | null; minutes: number | null }>();
    for (const w of weekWorkouts) {
      const key = toDateKey(new Date(w.date));
      const cur = workoutsByDay.get(key) ?? { count: 0, volume: null, minutes: null };
      cur.count += 1;
      if (w.volumeKg !== null) cur.volume = (cur.volume ?? 0) + w.volumeKg;
      if (w.durationMin !== null) cur.minutes = (cur.minutes ?? 0) + w.durationMin;
      workoutsByDay.set(key, cur);
    }

    return {
      date: todayKey,
      profile,
      targets,
      today: {
        nutrition: n(todayKey),
        steps: steps.get(todayKey)?.value ?? null,
        water: water.has(todayKey) ? round(water.get(todayKey)!.value, 2) : null,
        sleep: sleep.has(todayKey) ? round(sleep.get(todayKey)!.value, 1) : null,
        cardioCalories: cardioWithCalories.length
          ? cardioWithCalories.reduce((s, c) => s + (c.calories ?? c.estimatedCalories ?? 0), 0)
          : null,
        cardioMinutes: cardioToday.length ? Math.round(cardioToday.reduce((s, c) => s + c.duration, 0) / 60) : null,
        workouts: workoutsByDay.get(todayKey)?.count ?? 0,
      },
      yesterday: {
        nutrition: n(yesterdayKey),
        steps: steps.get(yesterdayKey)?.value ?? null,
        water: water.has(yesterdayKey) ? round(water.get(yesterdayKey)!.value, 2) : null,
        sleep: sleep.has(yesterdayKey) ? round(sleep.get(yesterdayKey)!.value, 1) : null,
      },
      latestMeasurement: latestMeasurement
        ? { date: toDateKey(latestMeasurement.date), weight: latestMeasurement.weight, bodyFat: latestMeasurement.bodyFat }
        : null,
      recentWorkouts,
      week: weekKeys.map((date) => ({
        date,
        workouts: workoutsByDay.get(date)?.count ?? 0,
        volume: workoutsByDay.get(date)?.volume ?? null,
        workoutMinutes: workoutsByDay.get(date)?.minutes ?? null,
        steps: steps.get(date)?.value ?? null,
        water: water.has(date) ? round(water.get(date)!.value, 2) : null,
        sleep: sleep.has(date) ? round(sleep.get(date)!.value, 1) : null,
      })),
      workoutsThisWeek: weekWorkouts.length,
    };
  },
};

export type DashboardData = Awaited<ReturnType<typeof analyticsService.getDashboard>>;

/** Parse `range` query param; unknown values fall back to the given default. */
export function parseTimeRange(value: string | null, fallback: TimeRange): TimeRange {
  return value && (TIME_RANGES as string[]).includes(value) ? (value as TimeRange) : fallback;
}
