import { prisma } from '@/lib/prisma';
import { measurementService } from './measurement';
import { toDateKey, startOfLocalDay, endOfLocalDay, addDays } from '@/lib/dates';

/**
 * Fat-loss analytics derived from the user's own logged data.
 *
 * Conventions:
 *  - Day grouping uses LOCAL day keys (toDateKey).
 *  - Where data is missing, values are `null` (UI shows "Not enough data"); nothing is invented.
 *  - Targets come from the profile (targetCalories / targetProtein / targetSteps). There is no
 *    target-weight column in the schema, so no goal projection is produced.
 */

/** kcal burned per step per kg of body weight (≈0.04 kcal/step for an 80 kg person). */
const KCAL_PER_STEP_PER_KG = 0.0005;
/** Multiplier on BMR for a sedentary baseline (steps and cardio are added separately). */
const SEDENTARY_FACTOR = 1.2;
/** Minimum days of logged nutrition before an intake/deficit estimate is shown. */
const MIN_NUTRITION_DAYS = 3;

type Trend = 'up' | 'down' | 'stable';

interface DayNutrition {
  date: string; // yyyy-mm-dd
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

interface ProfileTargets {
  weight: number | null;
  height: number | null;
  age: number | null;
  gender: string | null;
  targetCalories: number | null;
  targetProtein: number | null;
  targetSteps: number | null;
}

const round = (n: number, dp = 0) => {
  const f = Math.pow(10, dp);
  return Math.round(n * f) / f;
};

async function getProfileTargets(profileId: string): Promise<ProfileTargets> {
  const p = await prisma.profile.findUnique({
    where: { id: profileId },
    select: {
      weight: true, height: true, age: true, gender: true,
      targetCalories: true, targetProtein: true, targetSteps: true,
    },
  });
  return {
    weight: p?.weight ?? null,
    height: p?.height ?? null,
    age: p?.age ?? null,
    gender: p?.gender ?? null,
    targetCalories: p?.targetCalories ?? null,
    targetProtein: p?.targetProtein ?? null,
    targetSteps: p?.targetSteps ?? null,
  };
}

/** Mifflin-St Jeor BMR. Returns null without weight/height/age. Unknown gender uses the male/female midpoint. */
function calculateBmr(weightKg: number | null, heightCm: number | null, age: number | null, gender: string | null) {
  if (!weightKg || !heightCm || !age) return { bmr: null as number | null, note: 'Needs weight, height and age in your profile' };
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  const g = (gender || '').toLowerCase();
  if (g === 'male' || g === 'm') return { bmr: round(base + 5), note: null as string | null };
  if (g === 'female' || g === 'f') return { bmr: round(base - 161), note: null as string | null };
  return { bmr: round(base - 78), note: 'Gender not set in profile; using an average of male/female formulas' };
}

/** Aggregate per-meal rows into one row per local day. */
async function getDailyNutrition(profileId: string, start: Date, end: Date): Promise<DayNutrition[]> {
  const meals = await prisma.meal.findMany({
    where: { profileId, date: { gte: start, lte: end } },
    select: { date: true, calories: true, protein: true, carbs: true, fat: true },
  });
  const byDay = new Map<string, DayNutrition>();
  for (const m of meals) {
    const key = toDateKey(m.date);
    const d = byDay.get(key) ?? { date: key, calories: 0, protein: 0, carbs: 0, fat: 0 };
    d.calories += m.calories || 0;
    d.protein += m.protein || 0;
    d.carbs += m.carbs || 0;
    d.fat += m.fat || 0;
    byDay.set(key, d);
  }
  return [...byDay.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/** One steps value per local day (latest entry wins if duplicates exist). */
async function getDailySteps(profileId: string, start: Date, end: Date) {
  const entries = await prisma.stepsEntry.findMany({
    where: { profileId, date: { gte: start, lte: end } },
    orderBy: { date: 'asc' },
    select: { date: true, steps: true },
  });
  const byDay = new Map<string, number>();
  for (const e of entries) byDay.set(toDateKey(e.date), e.steps);
  return [...byDay.entries()].map(([date, steps]) => ({ date, steps })).sort((a, b) => a.date.localeCompare(b.date));
}

async function getCardio(profileId: string, start: Date, end: Date) {
  const sessions = await prisma.cardioSession.findMany({
    where: { profileId, date: { gte: start, lte: end } },
    orderBy: { date: 'asc' },
    select: { date: true, duration: true, distance: true, calories: true, estimatedCalories: true },
  });
  // Prefer the user-entered calories over the formula estimate.
  const kcal = (s: { calories: number | null; estimatedCalories: number | null }) => s.calories ?? s.estimatedCalories ?? 0;
  return {
    sessions,
    totalSessions: sessions.length,
    totalDuration: sessions.reduce((a, s) => a + s.duration, 0), // seconds
    totalDistance: round(sessions.reduce((a, s) => a + (s.distance ?? 0), 0), 2),
    totalCalories: sessions.reduce((a, s) => a + kcal(s), 0),
    byDay: sessions.reduce((m, s) => m.set(toDateKey(s.date), (m.get(toDateKey(s.date)) ?? 0) + kcal(s)), new Map<string, number>()),
  };
}

function calculateTrend(values: number[]): Trend {
  if (values.length < 2) return 'stable';
  const mid = Math.floor(values.length / 2);
  const firstAvg = values.slice(0, mid).reduce((a, v) => a + v, 0) / Math.max(1, mid);
  const secondAvg = values.slice(mid).reduce((a, v) => a + v, 0) / Math.max(1, values.length - mid);
  if (secondAvg > firstAvg * 1.05) return 'up';
  if (secondAvg < firstAvg * 0.95) return 'down';
  return 'stable';
}

/** Pearson correlation over paired values; null with fewer than 3 pairs or zero variance. */
function pearson(pairs: [number, number][]): number | null {
  if (pairs.length < 3) return null;
  const n = pairs.length;
  const xMean = pairs.reduce((a, p) => a + p[0], 0) / n;
  const yMean = pairs.reduce((a, p) => a + p[1], 0) / n;
  let num = 0, xVar = 0, yVar = 0;
  for (const [x, y] of pairs) {
    num += (x - xMean) * (y - yMean);
    xVar += (x - xMean) ** 2;
    yVar += (y - yMean) ** 2;
  }
  if (xVar === 0 || yVar === 0) return null;
  return round(num / Math.sqrt(xVar * yVar), 2);
}

/** Estimate energy balance for a window. Returns nulls when there isn't enough data. */
function estimateEnergy(
  targets: ProfileTargets,
  weightKg: number | null,
  days: number,
  steps: { steps: number }[],
  cardioCalories: number,
  nutrition: DayNutrition[]
) {
  const { bmr, note } = calculateBmr(weightKg, targets.height, targets.age, targets.gender);
  const avgSteps = steps.length > 0 ? round(steps.reduce((a, s) => a + s.steps, 0) / steps.length) : null;
  const avgStepsKcal = avgSteps !== null && weightKg ? round(avgSteps * KCAL_PER_STEP_PER_KG * weightKg) : null;
  const avgCardioKcal = round(cardioCalories / days);
  const estimatedDailyExpenditure = bmr !== null
    ? round(bmr * SEDENTARY_FACTOR + (avgStepsKcal ?? 0) + avgCardioKcal)
    : null;

  const enoughNutrition = nutrition.length >= MIN_NUTRITION_DAYS;
  const avgDailyIntake = enoughNutrition ? round(nutrition.reduce((a, d) => a + d.calories, 0) / nutrition.length) : null;
  const avgDailyProtein = enoughNutrition ? round(nutrition.reduce((a, d) => a + d.protein, 0) / nutrition.length) : null;
  const avgDailyDeficit = estimatedDailyExpenditure !== null && avgDailyIntake !== null
    ? estimatedDailyExpenditure - avgDailyIntake
    : null;

  return {
    bmr,
    bmrNote: note,
    avgSteps,
    avgStepsKcal,
    avgCardioKcal,
    estimatedDailyExpenditure,
    avgDailyIntake,
    avgDailyProtein,
    avgDailyDeficit,
    nutritionDaysLogged: nutrition.length,
  };
}

/** 0-100 adherence vs profile targets, averaged over the components that have both a target and data. */
function calculateAdherenceScore(
  targets: ProfileTargets,
  avgSteps: number | null,
  avgDailyIntake: number | null,
  avgDailyProtein: number | null
): number | null {
  const parts: number[] = [];
  if (targets.targetSteps && avgSteps !== null) parts.push(Math.min(1, avgSteps / targets.targetSteps));
  if (targets.targetCalories && avgDailyIntake !== null) {
    const diff = Math.abs(avgDailyIntake - targets.targetCalories) / targets.targetCalories;
    parts.push(Math.max(0, 1 - diff / 0.2)); // 0% off = 1, ≥20% off = 0
  }
  if (targets.targetProtein && avgDailyProtein !== null) parts.push(Math.min(1, avgDailyProtein / targets.targetProtein));
  // Cardio has no profile target; it is reported separately rather than scored.
  if (parts.length === 0) return null;
  return Math.round((parts.reduce((a, v) => a + v, 0) / parts.length) * 100);
}

function getCompositionTrend(weightTrend: string, bodyFatTrend: string, hasBodyFat: boolean): string | null {
  if (!hasBodyFat) return null;
  if (weightTrend === 'down' && bodyFatTrend === 'down') return 'fat_loss';
  if (weightTrend === 'down' && bodyFatTrend === 'up') return 'muscle_loss';
  if (weightTrend === 'up' && bodyFatTrend === 'down') return 'recomposition';
  if (weightTrend === 'up' && bodyFatTrend === 'up') return 'fat_gain';
  return 'maintenance';
}

export const fatlossService = {
  /** Dashboard: current body composition + last 7 local days of activity/nutrition. */
  async getDashboard(profileId: string) {
    const end = endOfLocalDay();
    const start = startOfLocalDay(addDays(new Date(), -6));

    const [targets, weightStats, bodyFatStats, latest, steps, cardio, nutrition] = await Promise.all([
      getProfileTargets(profileId),
      measurementService.getWeightStats(profileId),
      measurementService.getBodyFatStats(profileId),
      measurementService.getLatest(profileId),
      getDailySteps(profileId, start, end),
      getCardio(profileId, start, end),
      getDailyNutrition(profileId, start, end),
    ]);

    const currentWeight = weightStats.currentWeight;
    const currentBodyFat = bodyFatStats.currentBodyFat;
    const weightForCalc = currentWeight ?? targets.weight;

    let leanMass: number | null = null;
    let fatMass: number | null = null;
    if (currentWeight && currentBodyFat) {
      fatMass = round(currentWeight * currentBodyFat / 100, 1);
      leanMass = round(currentWeight - fatMass, 1);
    }

    const hasWeightTrend = weightStats.entries.length >= 2;
    const energy = estimateEnergy(targets, weightForCalc, 7, steps, cardio.totalCalories, nutrition);

    return {
      period: { startDate: toDateKey(start), endDate: toDateKey(end), days: 7 },

      currentWeight,
      currentBodyFat,
      leanMass,
      fatMass,
      rollingAvg7: weightStats.rollingAvg7,

      weightTrend: hasWeightTrend ? weightStats.trend : null,
      bodyFatTrend: bodyFatStats.entries.length >= 2 ? bodyFatStats.trend : null,
      compositionTrend: hasWeightTrend
        ? getCompositionTrend(weightStats.trend, bodyFatStats.trend, bodyFatStats.entries.length >= 2)
        : null,

      weeklyRate: hasWeightTrend ? weightStats.weeklyRate : null, // kg/week (negative = losing)

      // No target-weight field exists in the schema, so no goal projection.
      targetWeight: null,
      weeksToGoal: null,
      projectedGoalDate: null,

      weeklySteps: energy.avgSteps, // avg per logged day, last 7 days
      stepsDaysLogged: steps.length,
      weeklyStepsTrend: steps.length >= 2 ? calculateTrend(steps.map(s => s.steps)) : null,
      weeklyCardioCalories: cardio.totalCalories,
      weeklyCardioSessions: cardio.totalSessions,
      weeklyCardioDuration: cardio.totalDuration,

      weeklyCaloriesIn: nutrition.reduce((a, d) => a + d.calories, 0),
      weeklyProteinIn: round(nutrition.reduce((a, d) => a + d.protein, 0)),
      ...energy,
      weeklyCalorieDeficit: energy.avgDailyDeficit !== null ? energy.avgDailyDeficit * 7 : null,

      targets: {
        calories: targets.targetCalories,
        protein: targets.targetProtein,
        steps: targets.targetSteps,
      },

      latestMeasurements: latest,
      adherenceScore: calculateAdherenceScore(targets, energy.avgSteps, energy.avgDailyIntake, energy.avgDailyProtein),
    };
  },

  /** Trend analysis over the last `days` local days. */
  async getTrendAnalysis(profileId: string, days = 90) {
    const safeDays = Math.min(730, Math.max(7, Number.isFinite(days) ? Math.round(days) : 90));
    const end = endOfLocalDay();
    const start = startOfLocalDay(addDays(new Date(), -(safeDays - 1)));

    const [weightStats, bodyFatStats, steps, cardio, nutrition] = await Promise.all([
      measurementService.getWeightStats(profileId, start, end),
      measurementService.getBodyFatStats(profileId, start, end),
      getDailySteps(profileId, start, end),
      getCardio(profileId, start, end),
      getDailyNutrition(profileId, start, end),
    ]);

    // Correlations only over days where both values were actually logged.
    const weightByDay = new Map<string, number>();
    for (const e of weightStats.entries) if (e.weight != null) weightByDay.set(toDateKey(e.date), e.weight);
    const stepsByDay = new Map(steps.map(s => [s.date, s.steps]));
    const nutritionByDay = new Map(nutrition.map(n => [n.date, n]));
    const pair = (get: (key: string) => number | undefined) => {
      const pairs: [number, number][] = [];
      for (const [key, w] of weightByDay) {
        const v = get(key);
        if (v !== undefined) pairs.push([v, w]);
      }
      return pairs;
    };

    return {
      period: { startDate: toDateKey(start), endDate: toDateKey(end), days: safeDays },
      weight: {
        trend: weightStats.entries.length >= 2 ? weightStats.trend : null,
        rate: weightStats.entries.length >= 2 ? weightStats.weeklyRate : null,
        totalChange: weightStats.entries.length >= 2 ? weightStats.totalChange : null,
        dataPoints: weightStats.entries.length,
      },
      bodyFat: {
        trend: bodyFatStats.entries.length >= 2 ? bodyFatStats.trend : null,
        totalChange: bodyFatStats.entries.length >= 2 ? bodyFatStats.totalChange : null,
        dataPoints: bodyFatStats.entries.length,
      },
      steps: {
        avg: steps.length > 0 ? round(steps.reduce((a, s) => a + s.steps, 0) / steps.length) : null,
        trend: steps.length >= 2 ? calculateTrend(steps.map(s => s.steps)) : null,
        daysLogged: steps.length,
        consistency: round(steps.length / safeDays, 2),
      },
      cardio: {
        sessions: cardio.totalSessions,
        totalCalories: cardio.totalCalories,
        totalDuration: cardio.totalDuration,
        avgPerWeek: round(cardio.totalSessions / (safeDays / 7), 1),
      },
      nutrition: {
        avgCalories: nutrition.length > 0 ? round(nutrition.reduce((a, d) => a + d.calories, 0) / nutrition.length) : null,
        avgProtein: nutrition.length > 0 ? round(nutrition.reduce((a, d) => a + d.protein, 0) / nutrition.length) : null,
        daysLogged: nutrition.length,
        consistency: round(nutrition.length / safeDays, 2),
      },
      correlations: {
        stepsVsWeight: pearson(pair(k => stepsByDay.get(k))),
        cardioVsWeight: pearson(pair(k => cardio.byDay.get(k))),
        caloriesVsWeight: pearson(pair(k => nutritionByDay.get(k)?.calories)),
        proteinVsWeight: pearson(pair(k => nutritionByDay.get(k)?.protein)),
      },
    };
  },

  /**
   * Weekly report for a Monday–Sunday local week.
   * weekOffset: 0 = current week, -1 = previous week, etc. (positive values are treated as weeks back too).
   */
  async getWeeklyReport(profileId: string, weekOffset = 0) {
    const weeksBack = Math.min(520, Math.abs(Number.isFinite(weekOffset) ? Math.trunc(weekOffset) : 0));
    const today = startOfLocalDay();
    const mondayThisWeek = addDays(today, -((today.getDay() + 6) % 7));
    const start = addDays(mondayThisWeek, -7 * weeksBack);
    const end = endOfLocalDay(addDays(start, 6));
    // Days elapsed in the window (current week is partial).
    const daysInWindow = Math.min(7, Math.floor((startOfLocalDay(end < new Date() ? end : new Date()).getTime() - start.getTime()) / 86400000) + 1);

    const [targets, weightStats, bodyFatStats, steps, cardio, nutrition] = await Promise.all([
      getProfileTargets(profileId),
      measurementService.getWeightStats(profileId, start, end),
      measurementService.getBodyFatStats(profileId, start, end),
      getDailySteps(profileId, start, end),
      getCardio(profileId, start, end),
      getDailyNutrition(profileId, start, end),
    ]);

    const weightChange = weightStats.entries.length >= 2 ? weightStats.totalChange : null;
    const bodyFatChange = bodyFatStats.entries.length >= 2 ? bodyFatStats.totalChange : null;
    const weightForCalc = weightStats.currentWeight ?? targets.weight;
    const energy = estimateEnergy(targets, weightForCalc, Math.max(1, daysInWindow), steps, cardio.totalCalories, nutrition);

    const totalSteps = steps.reduce((a, s) => a + s.steps, 0);
    const bestDay = steps.reduce<{ date: string; steps: number } | null>((best, s) => (!best || s.steps > best.steps ? s : best), null);

    return {
      week: { startDate: toDateKey(start), endDate: toDateKey(end), weekOffset: -weeksBack },
      weight: {
        change: weightChange,
        trend: weightStats.entries.length >= 2 ? weightStats.trend : null,
        start: weightStats.startWeight,
        end: weightStats.currentWeight,
        avg: weightStats.entries.length > 0 ? weightStats.avgWeight : null,
      },
      bodyFat: {
        change: bodyFatChange,
        trend: bodyFatStats.entries.length >= 2 ? bodyFatStats.trend : null,
        start: bodyFatStats.startBodyFat,
        end: bodyFatStats.currentBodyFat,
      },
      steps: {
        total: totalSteps,
        avg: energy.avgSteps,
        daysLogged: steps.length,
        daysOverGoal: targets.targetSteps ? steps.filter(s => s.steps >= targets.targetSteps!).length : null,
        bestDay,
      },
      cardio: {
        sessions: cardio.totalSessions,
        duration: cardio.totalDuration,
        distance: cardio.totalDistance,
        calories: cardio.totalCalories,
      },
      nutrition: {
        daysLogged: nutrition.length,
        calories: nutrition.reduce((a, d) => a + d.calories, 0),
        protein: round(nutrition.reduce((a, d) => a + d.protein, 0)),
        carbs: round(nutrition.reduce((a, d) => a + d.carbs, 0)),
        fat: round(nutrition.reduce((a, d) => a + d.fat, 0)),
        avgDailyCalories: energy.avgDailyIntake,
        avgDailyProtein: energy.avgDailyProtein,
      },
      energy,
      insights: this.generateWeeklyInsights(targets, weightChange, bodyFatChange, energy.avgSteps, cardio, energy.avgDailyProtein),
    };
  },

  generateWeeklyInsights(
    targets: ProfileTargets,
    weightChange: number | null,
    bodyFatChange: number | null,
    avgSteps: number | null,
    cardio: { totalSessions: number; totalDuration: number },
    avgDailyProtein: number | null
  ): string[] {
    const insights: string[] = [];

    if (weightChange === null) {
      insights.push('Not enough weigh-ins this week to measure a weight change (need at least 2).');
    } else if (weightChange < -0.1) {
      insights.push(`Weight down ${Math.abs(weightChange).toFixed(1)} kg this week.`);
    } else if (weightChange > 0.1) {
      insights.push(`Weight up ${weightChange.toFixed(1)} kg this week.`);
    } else {
      insights.push('Weight stable this week.');
    }

    if (bodyFatChange !== null && Math.abs(bodyFatChange) >= 0.2) {
      insights.push(`Body fat ${bodyFatChange < 0 ? 'down' : 'up'} ${Math.abs(bodyFatChange).toFixed(1)}%.`);
    }

    if (avgSteps !== null) {
      const goal = targets.targetSteps;
      insights.push(goal
        ? `Average ${avgSteps.toLocaleString()} steps/day vs goal ${goal.toLocaleString()}.`
        : `Average ${avgSteps.toLocaleString()} steps/day.`);
    }

    if (cardio.totalSessions > 0) {
      insights.push(`${cardio.totalSessions} cardio session${cardio.totalSessions > 1 ? 's' : ''}, ${Math.round(cardio.totalDuration / 60)} min total.`);
    }

    if (avgDailyProtein !== null && targets.targetProtein) {
      insights.push(avgDailyProtein >= targets.targetProtein
        ? `Protein on target: ${avgDailyProtein} g/day (goal ${targets.targetProtein} g).`
        : `Protein below target: ${avgDailyProtein} g/day vs ${targets.targetProtein} g.`);
    }

    return insights;
  },
};
