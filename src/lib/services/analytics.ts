import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';
import { subDays, subMonths, startOfDay, endOfDay, startOfWeek, endOfWeek, format, differenceInDays, isWithinInterval } from 'date-fns';

export type TimeRange = '7d' | '30d' | '90d' | '6m' | '1y' | 'custom';

export interface DateRange {
  start: Date;
  end: Date;
}

export interface Fact {
  type: 'fact';
  label: string;
  value: string | number;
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

export interface WeeklyReport {
  period: DateRange;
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
  insights: Insight[];
  generatedAt: Date;
}

export interface MonthlyReport {
  period: DateRange;
  weight: {
    trend: Trend | null;
    bodyFatTrend: Trend | null;
    measurements: Record<string, Trend | null>;
  };
  workouts: {
    consistency: Trend;
    strengthProgression: Trend[];
  };
  nutrition: {
    consistency: Trend;
    proteinTrend: Trend;
  };
  cardio: {
    progression: Trend;
  };
  habits: {
    progression: Trend;
  };
  photos: {
    timeline: Array<{ date: Date; types: string[]; weight?: number; bodyFat?: number }>;
  };
  insights: Insight[];
  generatedAt: Date;
}

export interface ChartDataPoint {
  date: string;
  value: number;
  label?: string;
}

export interface ChartSeries {
  label: string;
  data: ChartDataPoint[];
  color?: string;
}

function getDateRange(range: TimeRange, customStart?: Date, customEnd?: Date): DateRange {
  const end = customEnd ? endOfDay(customEnd) : endOfDay(new Date());
  let start: Date;

  switch (range) {
    case '7d':
      start = startOfDay(subDays(end, 6));
      break;
    case '30d':
      start = startOfDay(subDays(end, 29));
      break;
    case '90d':
      start = startOfDay(subDays(end, 89));
      break;
    case '6m':
      start = startOfDay(subMonths(end, 6));
      break;
    case '1y':
      start = startOfDay(subMonths(end, 12));
      break;
    case 'custom':
      start = customStart ? startOfDay(customStart) : startOfDay(subDays(end, 29));
      break;
    default:
      start = startOfDay(subDays(end, 29));
  }

  return { start, end };
}

function calculateTrend(
  currentValues: number[],
  previousValues: number[],
  label: string,
  unit: string = '',
  period: string
): Trend | null {
  if (currentValues.length === 0 || previousValues.length === 0) return null;

  const currentAvg = currentValues.reduce((a, b) => a + b, 0) / currentValues.length;
  const previousAvg = previousValues.reduce((a, b) => a + b, 0) / previousValues.length;
  const change = currentAvg - previousAvg;
  const changePercent = previousAvg !== 0 ? (change / previousAvg) * 100 : 0;

  let direction: 'up' | 'down' | 'stable' = 'stable';
  if (Math.abs(changePercent) > 5) {
    direction = change > 0 ? 'up' : 'down';
  }

  return {
    type: 'trend',
    label,
    current: Math.round(currentAvg * 100) / 100,
    previous: Math.round(previousAvg * 100) / 100,
    change: Math.round(change * 100) / 100,
    changePercent: Math.round(changePercent * 100) / 100,
    direction,
    period,
    unit,
  };
}

export const analyticsService = {
  getDateRange,

  async generateWeeklyReport(profileId: string, range: TimeRange = '7d', customStart?: Date, customEnd?: Date): Promise<WeeklyReport> {
    const period = getDateRange(range, customStart, customEnd);
    const previousPeriod = getDateRange(range, subDays(period.start, differenceInDays(period.end, period.start) + 1), subDays(period.start, 1));

    const [
      workouts,
      prevWorkouts,
      meals,
      prevMeals,
      cardio,
      prevCardio,
      steps,
      prevSteps,
      sleep,
      prevSleep,
      water,
      prevWater,
      habits,
      measurements,
      records,
    ] = await Promise.all([
      prisma.workout.findMany({ where: { profileId, date: { gte: period.start, lte: period.end }, completed: true }, include: { exercises: { include: { exercise: true } } } }),
      prisma.workout.findMany({ where: { profileId, date: { gte: previousPeriod.start, lte: previousPeriod.end }, completed: true }, include: { exercises: { include: { exercise: true } } } }),
      prisma.meal.findMany({ where: { profileId, date: { gte: period.start, lte: period.end } }, include: { foods: { include: { food: true } } } }),
      prisma.meal.findMany({ where: { profileId, date: { gte: previousPeriod.start, lte: previousPeriod.end } }, include: { foods: { include: { food: true } } } }),
      prisma.cardioSession.findMany({ where: { profileId, date: { gte: period.start, lte: period.end } } }),
      prisma.cardioSession.findMany({ where: { profileId, date: { gte: previousPeriod.start, lte: previousPeriod.end } } }),
      prisma.stepsEntry.findMany({ where: { profileId, date: { gte: period.start, lte: period.end } }, orderBy: { date: 'asc' } }),
      prisma.stepsEntry.findMany({ where: { profileId, date: { gte: previousPeriod.start, lte: previousPeriod.end } }, orderBy: { date: 'asc' } }),
      prisma.sleepEntry.findMany({ where: { profileId, date: { gte: period.start, lte: period.end } }, orderBy: { date: 'asc' } }),
      prisma.sleepEntry.findMany({ where: { profileId, date: { gte: previousPeriod.start, lte: previousPeriod.end } }, orderBy: { date: 'asc' } }),
      prisma.waterEntry.findMany({ where: { profileId, date: { gte: period.start, lte: period.end } }, orderBy: { date: 'asc' } }),
      prisma.waterEntry.findMany({ where: { profileId, date: { gte: previousPeriod.start, lte: previousPeriod.end } }, orderBy: { date: 'asc' } }),
      prisma.habit.findMany({ where: { profileId }, include: { completions: true } }),
      prisma.measurement.findMany({ where: { profileId, date: { gte: period.start, lte: period.end }, weight: { not: null } }, orderBy: { date: 'asc' } }),
      prisma.personalRecord.findMany({ where: { profileId, date: { gte: period.start, lte: period.end } }, include: { exercise: true } }),
    ]);

    const profile = await prisma.settings.findUnique({ where: { profileId } });
    const targetCalories = profile?.targetCalories || 2500;
    const targetProtein = profile?.targetProtein || 180;

    // Workouts
    const completedWorkouts = workouts.length;
    const totalVolume = workouts.reduce((sum, w) => sum + (w.volume || 0), 0);
    const workoutVolumeCurrent = workouts.map(w => w.volume || 0);
    const workoutVolumePrev = prevWorkouts.map(w => w.volume || 0);
    const volumeTrend = calculateTrend(workoutVolumeCurrent, workoutVolumePrev, 'Workout Volume', 'kg', 'week over week');

    // Exercise progression trends - use WorkoutExercise fields (sets, reps, weight)
    const exerciseProgression: Trend[] = [];
    const exerciseVolumes = new Map<string, { current: number[]; previous: number[] }>();

    for (const w of workouts) {
      for (const ex of w.exercises) {
        const vol = ex.sets * ex.reps * ex.weight;
        if (!exerciseVolumes.has(ex.exerciseId)) exerciseVolumes.set(ex.exerciseId, { current: [], previous: [] });
        exerciseVolumes.get(ex.exerciseId)!.current.push(vol);
      }
    }
    for (const w of prevWorkouts) {
      for (const ex of w.exercises) {
        const vol = ex.sets * ex.reps * ex.weight;
        if (!exerciseVolumes.has(ex.exerciseId)) exerciseVolumes.set(ex.exerciseId, { current: [], previous: [] });
        exerciseVolumes.get(ex.exerciseId)!.previous.push(vol);
      }
    }

    for (const [exerciseId, vols] of exerciseVolumes) {
      const exercise = await prisma.exercise.findUnique({ where: { id: exerciseId }, select: { name: true } });
      if (exercise && vols.current.length > 0 && vols.previous.length > 0) {
        const trend = calculateTrend(vols.current, vols.previous, exercise.name, 'kg', 'week over week');
        if (trend) exerciseProgression.push(trend);
      }
    }

    // Personal Records
    const personalRecords = records.map(r => ({
      type: 'fact' as const,
      label: r.exercise?.name || r.type.replace('_', ' '),
      value: r.value,
      unit: r.unit,
      context: `${r.exercise?.name || r.type} on ${format(new Date(r.date), 'MMM d')}`,
    }));

    // Cardio
    const cardioDuration = cardio.reduce((s, c) => s + (c.duration || 0), 0);
    const cardioTypes = cardio.reduce((acc, c) => { acc[c.type] = (acc[c.type] || 0) + 1; return acc; }, {} as Record<string, number>);
    const cardioTypeFacts = Object.entries(cardioTypes).map(([type, count]) => ({
      type: 'fact' as const,
      label: type,
      value: count,
      unit: 'sessions',
    }));

    // Steps
    const avgSteps = steps.length > 0 ? Math.round(steps.reduce((s, e) => s + e.steps, 0) / steps.length) : 0;
    const totalSteps = steps.reduce((s, e) => s + e.steps, 0);
    const daysOverGoal = steps.filter(e => e.steps >= (e.goal || 10000)).length;
    const stepsCurrent = steps.map(e => e.steps);
    const stepsPrev = prevSteps.map(e => e.steps);
    const stepsTrend = calculateTrend(stepsCurrent, stepsPrev, 'Daily Steps', 'steps', 'week over week');

    // Nutrition
    const nutritionByDay = new Map<string, { calories: number; protein: number; carbs: number; fat: number }>();
    for (const meal of meals) {
      const dayKey = format(new Date(meal.date), 'yyyy-MM-dd');
      const existing = nutritionByDay.get(dayKey) || { calories: 0, protein: 0, carbs: 0, fat: 0 };
      for (const mf of meal.foods) {
        if (!mf.food) continue;
        const qty = mf.amount / (mf.food.servingSize || 100);
        existing.calories += (mf.food.calories || 0) * qty;
        existing.protein += (mf.food.protein || 0) * qty;
        existing.carbs += (mf.food.carbs || 0) * qty;
        existing.fat += (mf.food.fat || 0) * qty;
      }
      nutritionByDay.set(dayKey, existing);
    }

    const nutritionDays = Array.from(nutritionByDay.values());
    const avgCalories = nutritionDays.length > 0 ? Math.round(nutritionDays.reduce((a, b) => a + b.calories, 0) / nutritionDays.length) : 0;
    const avgProtein = nutritionDays.length > 0 ? Math.round(nutritionDays.reduce((a, b) => a + b.protein, 0) / nutritionDays.length * 10) / 10 : 0;
    const avgCarbs = nutritionDays.length > 0 ? Math.round(nutritionDays.reduce((a, b) => a + b.carbs, 0) / nutritionDays.length * 10) / 10 : 0;
    const avgFat = nutritionDays.length > 0 ? Math.round(nutritionDays.reduce((a, b) => a + b.fat, 0) / nutritionDays.length * 10) / 10 : 0;

    const calorieAdherence = nutritionDays.length > 0 ? nutritionDays.map(d => Math.min(1, d.calories / targetCalories)).reduce((a, b) => a + b, 0) / nutritionDays.length : 0;
    const proteinAdherence = nutritionDays.length > 0 ? nutritionDays.map(d => Math.min(1, d.protein / targetProtein)).reduce((a, b) => a + b, 0) / nutritionDays.length : 0;
    const adherenceScore = Math.round(((calorieAdherence + proteinAdherence) / 2) * 100);

    const caloriesCurrent = nutritionDays.map(d => d.calories);
    const caloriesPrevMap = new Map<string, { calories: number }>();
    for (const meal of prevMeals) {
      const dayKey = format(new Date(meal.date), 'yyyy-MM-dd');
      const existing = caloriesPrevMap.get(dayKey) || { calories: 0 };
      for (const mf of meal.foods) {
        if (!mf.food) continue;
        const qty = mf.amount / (mf.food.servingSize || 100);
        existing.calories += (mf.food.calories || 0) * qty;
      }
      caloriesPrevMap.set(dayKey, existing);
    }
    const caloriesPrev = Array.from(caloriesPrevMap.values()).map(d => d.calories);
    const caloriesTrend = calculateTrend(caloriesCurrent, caloriesPrev, 'Daily Calories', 'kcal', 'week over week');

    // Weight
    const weightData = measurements.map(m => m.weight!);
    const prevMeasurements = await prisma.measurement.findMany({ where: { profileId, date: { gte: previousPeriod.start, lte: previousPeriod.end }, weight: { not: null } } });
    const prevWeightData = prevMeasurements.map(m => m.weight!);
    const weightTrend = weightData.length >= 2 && prevWeightData.length >= 2 ? calculateTrend(weightData, prevWeightData, 'Weight', 'kg', 'week over week') : null;

    // Sleep
    const avgSleepDuration = sleep.length > 0 ? Math.round(sleep.reduce((s, e) => s + (e.duration || 0), 0) / sleep.length * 10) / 10 : 0;
    const avgSleepQuality = sleep.length > 0 ? Math.round(sleep.reduce((s, e) => s + (e.quality || 0), 0) / sleep.length * 10) / 10 : 0;

    // Hydration
    const avgWater = water.length > 0 ? Math.round(water.reduce((s, e) => s + (e.amount || 0), 0) / water.length * 10) / 10 : 0;
    const waterGoal = water[0]?.goal || 3.5;
    const waterDaysOverGoal = water.filter(w => w.amount >= waterGoal).length;

    // Habits
    let habitCompletionRate = 0;
    if (habits.length > 0) {
      let totalCompletions = 0;
      let totalExpected = 0;
      const now = new Date();
      for (const habit of habits) {
        const daysSinceStart = Math.max(1, Math.ceil((now.getTime() - new Date(habit.startDate).getTime()) / (1000 * 60 * 60 * 24)));
        const expected = Math.ceil(daysSinceStart / (habit.frequency === 'daily' ? 1 : 7)) * habit.targetCount;
        totalExpected += expected;
        totalCompletions += habit.completions.reduce((a, c) => a + c.count, 0);
      }
      habitCompletionRate = totalExpected > 0 ? Math.round((totalCompletions / totalExpected) * 100) : 0;
    }

    // Generate insights
    const insights: Insight[] = [];

    // Facts
    insights.push({ type: 'fact', label: 'Workouts Completed', value: completedWorkouts, unit: 'sessions', context: `Target: 3+ per week` });
    insights.push({ type: 'fact', label: 'Total Training Volume', value: totalVolume, unit: 'kg', context: volumeTrend ? `${volumeTrend.direction === 'up' ? '+' : ''}${volumeTrend.changePercent}% vs last week` : 'No previous data' });
    insights.push({ type: 'fact', label: 'Average Daily Calories', value: avgCalories, unit: 'kcal', context: `Target: ${targetCalories} | Adherence: ${adherenceScore}%` });
    insights.push({ type: 'fact', label: 'Average Daily Protein', value: avgProtein, unit: 'g', context: `Target: ${targetProtein}g` });
    insights.push({ type: 'fact', label: 'Average Daily Steps', value: avgSteps, unit: 'steps', context: `Target: 8,000-10,000` });
    insights.push({ type: 'fact', label: 'Average Sleep', value: avgSleepDuration, unit: 'hours', context: `Quality: ${avgSleepQuality}/10 | Target: 7-9h` });
    insights.push({ type: 'fact', label: 'Average Hydration', value: avgWater, unit: 'L', context: `Target: 3L+ | Days over goal: ${waterDaysOverGoal}/${water.length}` });
    insights.push({ type: 'fact', label: 'Habit Completion', value: habitCompletionRate, unit: '%', context: `${habits.length} active habits` });

    // Trends
    if (volumeTrend) insights.push(volumeTrend);
    if (stepsTrend) insights.push(stepsTrend);
    if (caloriesTrend) insights.push(caloriesTrend);
    if (weightTrend) insights.push(weightTrend);

    // Estimates
    if (avgProtein > 0 && targetProtein > 0) {
      const proteinGap = targetProtein - avgProtein;
      if (proteinGap > 0) {
        insights.push({
          type: 'estimate',
          label: 'Protein Gap',
          value: Math.round(proteinGap),
          unit: 'g/day',
          confidence: nutritionDays.length >= 5 ? 'high' : nutritionDays.length >= 3 ? 'medium' : 'low',
          methodology: 'Daily average vs target (2.2g/kg bodyweight or user setting)',
          assumptions: ['Current intake pattern continues', 'Target based on 2.2g/kg or user setting'],
        });
      }
    }

    // Recommendations
    if (completedWorkouts < 3) {
      insights.push({
        type: 'recommendation',
        label: 'Increase Workout Frequency',
        priority: completedWorkouts === 0 ? 'high' : 'medium',
        action: `Add ${3 - completedWorkouts} more workout${3 - completedWorkouts > 1 ? 's' : ''} this week`,
        rationale: 'Minimum 3 sessions/week needed for consistent progress',
        expectedImpact: 'Improved strength, muscle retention, metabolic health',
      });
    }

    if (avgProtein < targetProtein * 0.8) {
      insights.push({
        type: 'recommendation',
        label: 'Increase Protein Intake',
        priority: 'high',
        action: `Add ${Math.round(targetProtein - avgProtein)}g protein daily (shake, Greek yogurt, lean meat)`,
        rationale: `Current ${avgProtein}g vs ${targetProtein}g target impairs recovery and muscle retention`,
        expectedImpact: 'Better recovery, muscle preservation during fat loss',
      });
    }

    if (avgSteps < 7000) {
      insights.push({
        type: 'recommendation',
        label: 'Increase Daily Activity',
        priority: avgSteps < 5000 ? 'high' : 'medium',
        action: 'Add 15-20 min walk post-meals or morning/evening',
        rationale: `Low NEAT (${avgSteps} steps/day) reduces calorie expenditure and cardiovascular health`,
        expectedImpact: 'Increased calorie burn, better insulin sensitivity, improved recovery',
      });
    }

    if (avgSleepDuration < 7) {
      insights.push({
        type: 'recommendation',
        label: 'Prioritize Sleep',
        priority: avgSleepDuration < 6 ? 'high' : 'medium',
        action: 'Aim for 7-9h sleep window; consistent bed/wake times',
        rationale: `Current ${avgSleepDuration}h impairs recovery, hormone regulation, and performance`,
        expectedImpact: 'Better recovery, improved workout performance, appetite regulation',
      });
    }

    if (habitCompletionRate < 60 && habits.length > 0) {
      insights.push({
        type: 'recommendation',
        label: 'Focus on Keystone Habits',
        priority: 'medium',
        action: 'Pick 2-3 highest-impact habits; archive the rest',
        rationale: `Completion rate ${habitCompletionRate}% across ${habits.length} habits suggests overwhelm`,
        expectedImpact: 'Higher consistency on key behaviors, reduced decision fatigue',
      });
    }

    return {
      period,
      workouts: {
        completed: { type: 'fact', label: 'Completed', value: completedWorkouts, unit: 'sessions' },
        frequency: { type: 'fact', label: 'Frequency', value: completedWorkouts, unit: '/week', context: 'Target: 3+' },
        totalVolume: { type: 'fact', label: 'Total Volume', value: totalVolume, unit: 'kg' },
        exerciseProgression,
        personalRecords,
      },
      cardio: {
        totalDuration: { type: 'fact', label: 'Total Duration', value: Math.round(cardioDuration / 60), unit: 'min' },
        sessions: { type: 'fact', label: 'Sessions', value: cardio.length, unit: '' },
        types: cardioTypeFacts,
      },
      steps: {
        average: { type: 'fact', label: 'Average', value: avgSteps, unit: 'steps' },
        total: { type: 'fact', label: 'Total', value: totalSteps, unit: 'steps' },
        daysOverGoal: { type: 'fact', label: 'Days Over Goal', value: daysOverGoal, unit: `/${steps.length || 7}` },
      },
      nutrition: {
        avgCalories: { type: 'fact', label: 'Avg Calories', value: avgCalories, unit: 'kcal' },
        avgProtein: { type: 'fact', label: 'Avg Protein', value: avgProtein, unit: 'g' },
        avgCarbs: { type: 'fact', label: 'Avg Carbs', value: avgCarbs, unit: 'g' },
        avgFat: { type: 'fact', label: 'Avg Fat', value: avgFat, unit: 'g' },
        adherenceScore: { type: 'fact', label: 'Adherence', value: adherenceScore, unit: '%' },
      },
      weight: {
        trend: weightTrend,
        current: measurements.length > 0 ? { type: 'fact', label: 'Current Weight', value: measurements[measurements.length - 1].weight!, unit: 'kg' } : null,
      },
      sleep: {
        avgDuration: { type: 'fact', label: 'Avg Duration', value: avgSleepDuration, unit: 'h' },
        avgQuality: { type: 'fact', label: 'Avg Quality', value: avgSleepQuality, unit: '/10' },
      },
      hydration: {
        avgLiters: { type: 'fact', label: 'Avg Liters', value: avgWater, unit: 'L' },
        daysOverGoal: { type: 'fact', label: 'Days Over Goal', value: waterDaysOverGoal, unit: `/${water.length || 7}` },
      },
      habits: {
        completionRate: { type: 'fact', label: 'Completion Rate', value: habitCompletionRate, unit: '%' },
        activeHabits: { type: 'fact', label: 'Active Habits', value: habits.length, unit: '' },
      },
      insights,
      generatedAt: new Date(),
    };
  },

  async generateMonthlyReport(profileId: string, range: TimeRange = '30d', customStart?: Date, customEnd?: Date): Promise<MonthlyReport> {
    const period = getDateRange(range, customStart, customEnd);
    const previousPeriod = getDateRange(range, subDays(period.start, differenceInDays(period.end, period.start) + 1), subDays(period.start, 1));

    const [
      measurements,
      prevMeasurements,
      workouts,
      prevWorkouts,
      meals,
      prevMeals,
      cardio,
      prevCardio,
      habits,
      photos,
    ] = await Promise.all([
      prisma.measurement.findMany({ where: { profileId, date: { gte: period.start, lte: period.end } }, orderBy: { date: 'asc' } }),
      prisma.measurement.findMany({ where: { profileId, date: { gte: previousPeriod.start, lte: previousPeriod.end } }, orderBy: { date: 'asc' } }),
      prisma.workout.findMany({ where: { profileId, date: { gte: period.start, lte: period.end }, completed: true }, include: { exercises: { include: { exercise: true } } } }),
      prisma.workout.findMany({ where: { profileId, date: { gte: previousPeriod.start, lte: previousPeriod.end }, completed: true }, include: { exercises: { include: { exercise: true } } } }),
      prisma.meal.findMany({ where: { profileId, date: { gte: period.start, lte: period.end } }, include: { foods: { include: { food: true } } } }),
      prisma.meal.findMany({ where: { profileId, date: { gte: previousPeriod.start, lte: previousPeriod.end } }, include: { foods: { include: { food: true } } } }),
      prisma.cardioSession.findMany({ where: { profileId, date: { gte: period.start, lte: period.end } } }),
      prisma.cardioSession.findMany({ where: { profileId, date: { gte: previousPeriod.start, lte: previousPeriod.end } } }),
      prisma.habit.findMany({ where: { profileId }, include: { completions: true } }),
      prisma.progressPhoto.findMany({ where: { profileId, date: { gte: period.start, lte: period.end } }, orderBy: { date: 'asc' } }),
    ]);

    // Weight trend
    const weightData = measurements.filter(m => m.weight !== null).map(m => m.weight!);
    const prevWeightData = prevMeasurements.filter(m => m.weight !== null).map(m => m.weight!);
    const weightTrend = weightData.length >= 2 && prevWeightData.length >= 2 ? calculateTrend(weightData, prevWeightData, 'Weight', 'kg', 'month over month') : null;

    // Body fat trend
    const bodyFatData = measurements.filter(m => m.bodyFat !== null).map(m => m.bodyFat!);
    const prevBodyFatData = prevMeasurements.filter(m => m.bodyFat !== null).map(m => m.bodyFat!);
    const bodyFatTrend = bodyFatData.length >= 2 && prevBodyFatData.length >= 2 ? calculateTrend(bodyFatData, prevBodyFatData, 'Body Fat', '%', 'month over month') : null;

    // Measurements trends - use correct field names from schema
    const measurementFields = ['chest', 'waist', 'hips', 'bicep', 'thigh', 'calf', 'neck', 'forearm', 'shoulder'];
    const measurementsTrends: Record<string, Trend | null> = {};
    for (const field of measurementFields) {
      const current = measurements.filter(m => (m as any)[field] !== null).map(m => (m as any)[field]!);
      const previous = prevMeasurements.filter(m => (m as any)[field] !== null).map(m => (m as any)[field]!);
      measurementsTrends[field] = current.length >= 2 && previous.length >= 2 ? calculateTrend(current, previous, field, 'cm', 'month over month') : null;
    }

    // Workout consistency
    const workoutWeeks = Math.ceil(differenceInDays(period.end, period.start) / 7);
    const workoutsPerWeek = workouts.length / Math.max(1, workoutWeeks);
    const prevWorkoutsPerWeek = prevWorkouts.length / Math.max(1, workoutWeeks);
    const consistencyTrend = calculateTrend([workoutsPerWeek], [prevWorkoutsPerWeek], 'Weekly Workout Frequency', 'sessions/week', 'month over month') || { type: 'trend', label: 'Weekly Workout Frequency', current: workoutsPerWeek, previous: prevWorkoutsPerWeek, change: workoutsPerWeek - prevWorkoutsPerWeek, changePercent: prevWorkoutsPerWeek ? ((workoutsPerWeek - prevWorkoutsPerWeek) / prevWorkoutsPerWeek) * 100 : 0, direction: workoutsPerWeek > prevWorkoutsPerWeek ? 'up' : workoutsPerWeek < prevWorkoutsPerWeek ? 'down' : 'stable', period: 'month over month', unit: 'sessions/week' };

    // Strength progression (exercise-level volume trends)
    const strengthProgression: Trend[] = [];
    const exerciseVolumes = new Map<string, { current: number[]; previous: number[] }>();

    for (const w of workouts) {
      for (const ex of w.exercises) {
        const vol = ex.sets * ex.reps * ex.weight;
        if (!exerciseVolumes.has(ex.exerciseId)) exerciseVolumes.set(ex.exerciseId, { current: [], previous: [] });
        exerciseVolumes.get(ex.exerciseId)!.current.push(vol);
      }
    }
    for (const w of prevWorkouts) {
      for (const ex of w.exercises) {
        const vol = ex.sets * ex.reps * ex.weight;
        if (!exerciseVolumes.has(ex.exerciseId)) exerciseVolumes.set(ex.exerciseId, { current: [], previous: [] });
        exerciseVolumes.get(ex.exerciseId)!.previous.push(vol);
      }
    }

    for (const [exerciseId, vols] of exerciseVolumes) {
      if (vols.current.length >= 2 && vols.previous.length >= 2) {
        const exercise = await prisma.exercise.findUnique({ where: { id: exerciseId }, select: { name: true } });
        if (exercise) {
          const trend = calculateTrend(vols.current, vols.previous, exercise.name, 'kg', 'month over month');
          if (trend) strengthProgression.push(trend);
        }
      }
    }

    // Nutrition consistency
    const nutritionByDay = new Map<string, { calories: number; protein: number }>();
    for (const meal of meals) {
      const dayKey = format(new Date(meal.date), 'yyyy-MM-dd');
      const existing = nutritionByDay.get(dayKey) || { calories: 0, protein: 0 };
      for (const mf of meal.foods) {
        if (!mf.food) continue;
        const qty = mf.amount / (mf.food.servingSize || 100);
        existing.calories += (mf.food.calories || 0) * qty;
        existing.protein += (mf.food.protein || 0) * qty;
      }
      nutritionByDay.set(dayKey, existing);
    }

    const profile = await prisma.settings.findUnique({ where: { profileId } });
    const targetCalories = profile?.targetCalories || 2500;
    const targetProtein = profile?.targetProtein || 180;

    const caloriesCurrent = Array.from(nutritionByDay.values()).map(d => d.calories);
    const proteinCurrent = Array.from(nutritionByDay.values()).map(d => d.protein);

    const prevNutritionByDay = new Map<string, { calories: number; protein: number }>();
    for (const meal of prevMeals) {
      const dayKey = format(new Date(meal.date), 'yyyy-MM-dd');
      const existing = prevNutritionByDay.get(dayKey) || { calories: 0, protein: 0 };
      for (const mf of meal.foods) {
        if (!mf.food) continue;
        const qty = mf.amount / (mf.food.servingSize || 100);
        existing.calories += (mf.food.calories || 0) * qty;
        existing.protein += (mf.food.protein || 0) * qty;
      }
      prevNutritionByDay.set(dayKey, existing);
    }

    const caloriesPrev = Array.from(prevNutritionByDay.values()).map(d => d.calories);
    const proteinPrev = Array.from(prevNutritionByDay.values()).map(d => d.protein);

    const nutritionConsistencyTrend = calculateTrend(
      caloriesCurrent.map(c => Math.min(1, c / targetCalories)),
      caloriesPrev.map(c => Math.min(1, c / targetCalories)),
      'Calorie Adherence', '', 'month over month'
    ) || { type: 'trend', label: 'Calorie Adherence', current: 0, previous: 0, change: 0, changePercent: 0, direction: 'stable', period: 'month over month', unit: '' };

    const proteinTrend = calculateTrend(proteinCurrent, proteinPrev, 'Protein Intake', 'g', 'month over month') || { type: 'trend', label: 'Protein Intake', current: 0, previous: 0, change: 0, changePercent: 0, direction: 'stable', period: 'month over month', unit: 'g' };

    // Cardio progression
    const cardioDurationCurrent = cardio.reduce((s, c) => s + (c.duration || 0), 0);
    const cardioDurationPrev = prevCardio.reduce((s, c) => s + (c.duration || 0), 0);
    const cardioProgression = calculateTrend([cardioDurationCurrent], [cardioDurationPrev], 'Monthly Cardio Duration', 'min', 'month over month') || { type: 'trend', label: 'Monthly Cardio Duration', current: cardioDurationCurrent / 60, previous: cardioDurationPrev / 60, change: (cardioDurationCurrent - cardioDurationPrev) / 60, changePercent: cardioDurationPrev ? ((cardioDurationCurrent - cardioDurationPrev) / cardioDurationPrev) * 100 : 0, direction: cardioDurationCurrent > cardioDurationPrev ? 'up' : cardioDurationCurrent < cardioDurationPrev ? 'down' : 'stable', period: 'month over month', unit: 'min' };

    // Habit progression
    let currentCompletionRate = 0;
    if (habits.length > 0) {
      let totalCompletions = 0;
      let totalExpected = 0;
      const now = new Date();
      for (const habit of habits) {
        const daysSinceStart = Math.max(1, Math.ceil((now.getTime() - new Date(habit.startDate).getTime()) / (1000 * 60 * 60 * 24)));
        const expected = Math.ceil(daysSinceStart / (habit.frequency === 'daily' ? 1 : 7)) * habit.targetCount;
        totalExpected += expected;
        totalCompletions += habit.completions.reduce((a, c) => a + c.count, 0);
      }
      currentCompletionRate = totalExpected > 0 ? (totalCompletions / totalExpected) * 100 : 0;
    }

    // Photo timeline
    const photoTimeline = photos.map(p => ({
      date: new Date(p.date),
      types: [p.type],
      weight: p.weight || undefined,
      bodyFat: p.bodyFat || undefined,
    }));

    // Generate monthly insights
    const insights: Insight[] = [];

    if (weightTrend) insights.push(weightTrend);
    if (bodyFatTrend) insights.push(bodyFatTrend);
    insights.push(consistencyTrend);
    insights.push(nutritionConsistencyTrend);
    insights.push(proteinTrend);
    insights.push(cardioProgression);

    for (const sp of strengthProgression.slice(0, 5)) {
      insights.push(sp);
    }

    // Recommendations
    if (weightTrend && weightTrend.direction === 'up' && weightTrend.changePercent > 2) {
      insights.push({
        type: 'recommendation',
        label: 'Weight Trending Up',
        priority: 'medium',
        action: 'Review calorie intake; increase daily steps by 2,000',
        rationale: `Weight increased ${weightTrend.changePercent.toFixed(1)}% this month`,
        expectedImpact: 'Stabilize weight trend',
      });
    }

    if (consistencyTrend.direction === 'down') {
      insights.push({
        type: 'recommendation',
        label: 'Declining Workout Consistency',
        priority: 'high',
        action: 'Schedule 3 non-negotiable workout days per week',
        rationale: `Frequency dropped from ${consistencyTrend.previous.toFixed(1)} to ${consistencyTrend.current.toFixed(1)} sessions/week`,
        expectedImpact: 'Restore training stimulus for strength/muscle maintenance',
      });
    }

    return {
      period,
      weight: {
        trend: weightTrend,
        bodyFatTrend,
        measurements: measurementsTrends,
      },
      workouts: {
        consistency: consistencyTrend,
        strengthProgression,
      },
      nutrition: {
        consistency: nutritionConsistencyTrend,
        proteinTrend,
      },
      cardio: {
        progression: cardioProgression,
      },
      habits: {
        progression: {
          type: 'trend',
          label: 'Habit Completion',
          current: currentCompletionRate,
          previous: 0,
          change: 0,
          changePercent: 0,
          direction: 'stable',
          period: 'month',
          unit: '%',
        },
      },
      photos: {
        timeline: photoTimeline,
      },
      insights,
      generatedAt: new Date(),
    };
  },

  async getChartData(profileId: string, metric: string, range: TimeRange = '30d', customStart?: Date, customEnd?: Date): Promise<ChartSeries[]> {
    const period = getDateRange(range, customStart, customEnd);

    switch (metric) {
      case 'weight': {
        const measurements = await prisma.measurement.findMany({
          where: { profileId, date: { gte: period.start, lte: period.end }, weight: { not: null } },
          orderBy: { date: 'asc' },
          select: { date: true, weight: true },
        });
        return [{
          label: 'Weight',
          data: measurements.map(m => ({ date: format(new Date(m.date), 'MMM d'), value: m.weight! })),
          color: '#22c55e',
        }];
      }
      case 'bodyFat': {
        const measurements = await prisma.measurement.findMany({
          where: { profileId, date: { gte: period.start, lte: period.end }, bodyFat: { not: null } },
          orderBy: { date: 'asc' },
          select: { date: true, bodyFat: true },
        });
        return [{
          label: 'Body Fat %',
          data: measurements.map(m => ({ date: format(new Date(m.date), 'MMM d'), value: m.bodyFat! })),
          color: '#f97316',
        }];
      }
      case 'workouts': {
        const workouts = await prisma.workout.findMany({
          where: { profileId, date: { gte: period.start, lte: period.end }, completed: true },
          orderBy: { date: 'asc' },
          select: { date: true, volume: true },
        });
        const byDay = new Map<string, number>();
        for (const w of workouts) {
          const day = format(new Date(w.date), 'MMM d');
          byDay.set(day, (byDay.get(day) || 0) + (w.volume || 0));
        }
        return [{
          label: 'Daily Volume',
          data: Array.from(byDay.entries()).map(([date, value]) => ({ date, value })),
          color: '#3b82f6',
        }];
      }
      case 'volume': {
        const workouts = await prisma.workout.findMany({
          where: { profileId, date: { gte: period.start, lte: period.end }, completed: true },
          orderBy: { date: 'asc' },
          include: { exercises: { include: { exercise: true } } },
        });
        const byDay = new Map<string, number>();
        for (const w of workouts) {
          const day = format(new Date(w.date), 'MMM d');
          const vol = w.exercises.reduce((sum, ex) => sum + ex.sets * ex.reps * ex.weight, 0);
          byDay.set(day, (byDay.get(day) || 0) + vol);
        }
        return [{
          label: 'Training Volume',
          data: Array.from(byDay.entries()).map(([date, value]) => ({ date, value })),
          color: '#3b82f6',
        }];
      }
      case 'calories': {
        const meals = await prisma.meal.findMany({
          where: { profileId, date: { gte: period.start, lte: period.end } },
          include: { foods: { include: { food: true } } },
        });
        const byDay = new Map<string, number>();
        for (const meal of meals) {
          const day = format(new Date(meal.date), 'MMM d');
          let cals = 0;
          for (const mf of meal.foods) {
            if (!mf.food) continue;
            const qty = mf.amount / (mf.food.servingSize || 100);
            cals += (mf.food.calories || 0) * qty;
          }
          byDay.set(day, (byDay.get(day) || 0) + cals);
        }
        return [{
          label: 'Daily Calories',
          data: Array.from(byDay.entries()).map(([date, value]) => ({ date, value })),
          color: '#eab308',
        }];
      }
      case 'protein': {
        const meals = await prisma.meal.findMany({
          where: { profileId, date: { gte: period.start, lte: period.end } },
          include: { foods: { include: { food: true } } },
        });
        const byDay = new Map<string, number>();
        for (const meal of meals) {
          const day = format(new Date(meal.date), 'MMM d');
          let protein = 0;
          for (const mf of meal.foods) {
            if (!mf.food) continue;
            const qty = mf.amount / (mf.food.servingSize || 100);
            protein += (mf.food.protein || 0) * qty;
          }
          byDay.set(day, (byDay.get(day) || 0) + protein);
        }
        return [{
          label: 'Daily Protein',
          data: Array.from(byDay.entries()).map(([date, value]) => ({ date, value })),
          color: '#ef4444',
        }];
      }
      case 'steps': {
        const steps = await prisma.stepsEntry.findMany({
          where: { profileId, date: { gte: period.start, lte: period.end } },
          orderBy: { date: 'asc' },
        });
        return [{
          label: 'Daily Steps',
          data: steps.map(s => ({ date: format(new Date(s.date), 'MMM d'), value: s.steps })),
          color: '#06b6d4',
        }];
      }
      case 'sleep': {
        const sleep = await prisma.sleepEntry.findMany({
          where: { profileId, date: { gte: period.start, lte: period.end } },
          orderBy: { date: 'asc' },
        });
        return [
          {
            label: 'Sleep Duration',
            data: sleep.map(s => ({ date: format(new Date(s.date), 'MMM d'), value: s.duration || 0 })),
            color: '#8b5cf6',
          },
          {
            label: 'Sleep Quality',
            data: sleep.map(s => ({ date: format(new Date(s.date), 'MMM d'), value: s.quality || 0 })),
            color: '#a855f7',
          },
        ];
      }
      case 'water': {
        const water = await prisma.waterEntry.findMany({
          where: { profileId, date: { gte: period.start, lte: period.end } },
          orderBy: { date: 'asc' },
        });
        return [{
          label: 'Water Intake',
          data: water.map(w => ({ date: format(new Date(w.date), 'MMM d'), value: w.amount || 0 })),
          color: '#0ea5e9',
        }];
      }
      default:
        return [];
    }
  },
};