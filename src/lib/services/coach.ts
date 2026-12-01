import { prisma } from '@/lib/prisma';
import { toDateKey } from '@/lib/dates';
import type { Prisma } from '@prisma/client';
import { analyzeProgression, getAllExerciseProgressions } from './progression';
import type { ProgressionAnalysis } from './progression';

export interface CoachInsight {
  id: string;
  type: 'progressive_overload' | 'protein' | 'consistency' | 'recovery' | 'sleep' | 'weight_trend' | 'strength_retention' | 'plateau' | 'weekly_summary' | 'training_balance';
  priority: 'high' | 'medium' | 'low';
  title: string;
  message: string;
  dataPoints: DataPoint[];
  actionable: boolean;
  action?: string;
  relatedData?: Record<string, unknown> | WeeklySummary;
}

export interface DataPoint {
  label: string;
  value: string | number;
  unit?: string;
  trend?: 'up' | 'down' | 'stable';
  context?: string;
}

export interface WeeklySummary {
  weekStart: Date;
  weekEnd: Date;
  workouts: {
    total: number;
    completed: number;
    totalVolume: number;
    totalDuration: number;
    avgRPE: number | null;
  };
  nutrition: {
    avgCalories: number;
    avgProtein: number;
    avgCarbs: number;
    avgFat: number;
    daysTracked: number;
    adherenceScore: number;
  };
  cardio: {
    sessions: number;
    totalMinutes: number;
    totalCalories: number;
    types: Record<string, number>;
  };
  steps: {
    avgSteps: number;
    daysOverGoal: number;
    totalDays: number;
  };
  sleep: {
    avgDuration: number;
    avgQuality: number;
    daysTracked: number;
  };
  water: {
    avgLiters: number;
    daysOverGoal: number;
    totalDays: number;
  };
  habits: {
    completionRate: number;
    activeHabits: number;
  };
  weight: {
    start: number | null;
    end: number | null;
    change: number | null;
    rollingAvgStart: number | null;
    rollingAvgEnd: number | null;
  };
  bodyFat: {
    start: number | null;
    end: number | null;
    change: number | null;
  };
  readiness: {
    avgScore: number;
    daysTracked: number;
  };
  socialMeals: number;
}

export interface UserProfile {
  id: string;
  weight: number | null;
  height: number | null;
  age: number | null;
  gender: string | null;
  activityLevel: string | null;
  goal: string | null;
  targetCalories: number | null;
  targetProtein: number | null;
  targetCarbs: number | null;
  targetFat: number | null;
}

async function getUserProfile(profileId: string): Promise<UserProfile> {
  const profile = await prisma.profile.findUnique({
    where: { id: profileId },
    select: {
      id: true,
      weight: true,
      height: true,
      birthDate: true,
      gender: true,
      activityLevel: true,
      fitnessGoal: true,
    },
  });

  const settings = await prisma.settings.findUnique({
    where: { profileId },
    select: {
      targetCalories: true,
      targetProtein: true,
      targetCarbs: true,
      targetFat: true,
    },
  });

  let age: number | null = null;
  if (profile?.birthDate) {
    const birth = new Date(profile.birthDate);
    const today = new Date();
    age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  }

  return {
    id: profile?.id || profileId,
    weight: profile?.weight ?? null,
    height: profile?.height ?? null,
    age,
    gender: profile?.gender ?? null,
    activityLevel: profile?.activityLevel ?? null,
    goal: profile?.fitnessGoal ?? null,
    targetCalories: settings?.targetCalories ?? null,
    targetProtein: settings?.targetProtein ?? null,
    targetCarbs: settings?.targetCarbs ?? null,
    targetFat: settings?.targetFat ?? null,
  };
}

async function getWorkoutData(profileId: string, days: number) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  startDate.setHours(0, 0, 0, 0);

  const sessions = await prisma.workoutSession.findMany({
    where: {
      profileId,
      completed: true,
      date: { gte: startDate },
    },
    include: {
      exercises: {
        include: {
          sets: true,
          exercise: { select: { name: true } },
        },
      },
      routine: { select: { id: true, name: true } },
    },
    orderBy: { date: 'desc' },
  });

  return sessions;
}

async function getNutritionData(profileId: string, days: number) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  startDate.setHours(0, 0, 0, 0);

  const meals = await prisma.meal.findMany({
    where: {
      profileId,
      date: { gte: startDate },
    },
    include: {
      foods: {
        include: {
          food: true,
        },
      },
    },
    orderBy: { date: 'desc' },
  });

  return meals;
}

async function getCardioData(profileId: string, days: number) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  startDate.setHours(0, 0, 0, 0);

  return prisma.cardioSession.findMany({
    where: {
      profileId,
      date: { gte: startDate },
    },
    orderBy: { date: 'desc' },
  });
}

async function getStepsData(profileId: string, days: number) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  startDate.setHours(0, 0, 0, 0);

  return prisma.stepsEntry.findMany({
    where: {
      profileId,
      date: { gte: startDate },
    },
    orderBy: { date: 'desc' },
  });
}

async function getSleepData(profileId: string, days: number) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  startDate.setHours(0, 0, 0, 0);

  return prisma.sleepEntry.findMany({
    where: {
      profileId,
      date: { gte: startDate },
    },
    orderBy: { date: 'desc' },
  });
}

async function getWaterData(profileId: string, days: number) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  startDate.setHours(0, 0, 0, 0);

  return prisma.waterEntry.findMany({
    where: {
      profileId,
      date: { gte: startDate },
    },
    orderBy: { date: 'desc' },
  });
}

async function getHabitsData(profileId: string, days: number) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  startDate.setHours(0, 0, 0, 0);

  const habits = await prisma.habit.findMany({
    where: {
      profileId,
      isActive: true,
    },
    include: {
      completions: {
        where: {
          date: { gte: startDate },
        },
      },
    },
  });

  return habits;
}

async function getWeightData(profileId: string, days: number) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  startDate.setHours(0, 0, 0, 0);

  return prisma.measurement.findMany({
    where: {
      profileId,
      date: { gte: startDate },
      weight: { not: null },
    },
    orderBy: { date: 'asc' },
    select: { date: true, weight: true, bodyFat: true },
  });
}

async function getCheckInData(profileId: string, days: number) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  startDate.setHours(0, 0, 0, 0);

  return prisma.dailyCheckIn.findMany({
    where: {
      profileId,
      date: { gte: startDate },
    },
    orderBy: { date: 'desc' },
  });
}

async function getSocialMealsData(profileId: string, days: number) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  startDate.setHours(0, 0, 0, 0);

  return prisma.socialMeal.findMany({
    where: {
      profileId,
      date: { gte: startDate },
    },
    orderBy: { date: 'desc' },
  });
}

type WorkoutData = Awaited<ReturnType<typeof getWorkoutData>>;
type NutritionData = Awaited<ReturnType<typeof getNutritionData>>;
type CardioData = Awaited<ReturnType<typeof getCardioData>>;
type StepsData = Awaited<ReturnType<typeof getStepsData>>;
type SleepData = Awaited<ReturnType<typeof getSleepData>>;
type WaterData = Awaited<ReturnType<typeof getWaterData>>;
type HabitsData = Awaited<ReturnType<typeof getHabitsData>>;
type WeightData = Awaited<ReturnType<typeof getWeightData>>;
type CheckInData = Awaited<ReturnType<typeof getCheckInData>>;
type SocialMealsData = Awaited<ReturnType<typeof getSocialMealsData>>;
type WorkoutSetRow = WorkoutData[number]['exercises'][number]['sets'][number];
type HabitCompletionRow = HabitsData[number]['completions'][number];
// Fields read below that are not part of the Prisma models (they are always
// undefined at runtime). Typed as optional to keep existing behaviour intact.

function calculateWeeklySummary(
  workouts: WorkoutData,
  nutrition: NutritionData,
  cardio: CardioData,
  steps: StepsData,
  sleep: SleepData,
  water: WaterData,
  habits: HabitsData,
  weight: WeightData,
  checkIns: CheckInData,
  socialMeals: SocialMealsData,
  profile: UserProfile
): WeeklySummary {
  const now = new Date();
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - now.getDay());
  weekStart.setHours(0, 0, 0, 0);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  weekEnd.setHours(23, 59, 59, 999);

  const thisWeekWorkouts = workouts.filter(w => w.date >= weekStart && w.date <= weekEnd);
  const thisWeekNutrition = nutrition.filter(n => n.date >= weekStart && n.date <= weekEnd);
  const thisWeekCardio = cardio.filter(c => c.date >= weekStart && c.date <= weekEnd);
  const thisWeekSteps = steps.filter(s => s.date >= weekStart && s.date <= weekEnd);
  const thisWeekSleep = sleep.filter(s => s.date >= weekStart && s.date <= weekEnd);
  const thisWeekWater = water.filter(w => w.date >= weekStart && w.date <= weekEnd);
  const thisWeekSocialMeals = socialMeals.filter(s => s.date >= weekStart && s.date <= weekEnd);

  let totalVolume = 0;
  let totalDuration = 0;
  let totalRPE = 0;
  let rpeCount = 0;

  for (const session of thisWeekWorkouts) {
    for (const ex of session.exercises) {
      for (const set of ex.sets) {
        if (set.completed && !set.isWarmup) {
          totalVolume += set.weight * set.reps;
        }
      }
    }
    if (session.duration) totalDuration += session.duration;
    if (session.rpe) {
      totalRPE += session.rpe;
      rpeCount++;
    }
  }

  const nutritionByDay = new Map<string, { calories: number; protein: number; carbs: number; fat: number }>();
  for (const meal of thisWeekNutrition) {
    // Local calendar day; meal totals are kept in sync with their food items.
    const dayKey = toDateKey(meal.date);
    const existing = nutritionByDay.get(dayKey) || { calories: 0, protein: 0, carbs: 0, fat: 0 };
    existing.calories += meal.calories || 0;
    existing.protein += meal.protein || 0;
    existing.carbs += meal.carbs || 0;
    existing.fat += meal.fat || 0;
    nutritionByDay.set(dayKey, existing);
  }

  const nutritionDays = Array.from(nutritionByDay.values());
  const avgCalories = nutritionDays.length > 0 ? nutritionDays.reduce((a, b) => a + b.calories, 0) / nutritionDays.length : 0;
  const avgProtein = nutritionDays.length > 0 ? nutritionDays.reduce((a, b) => a + b.protein, 0) / nutritionDays.length : 0;
  const avgCarbs = nutritionDays.length > 0 ? nutritionDays.reduce((a, b) => a + b.carbs, 0) / nutritionDays.length : 0;
  const avgFat = nutritionDays.length > 0 ? nutritionDays.reduce((a, b) => a + b.fat, 0) / nutritionDays.length : 0;

  const targetCalories = profile.targetCalories || 2500;
  const targetProtein = profile.targetProtein || 180;

  let adherenceScore = 0;
  if (nutritionDays.length > 0) {
    const calorieAdherence = nutritionDays.map(d => Math.min(1, d.calories / targetCalories)).reduce((a, b) => a + b, 0) / nutritionDays.length;
    const proteinAdherence = nutritionDays.map(d => Math.min(1, d.protein / targetProtein)).reduce((a, b) => a + b, 0) / nutritionDays.length;
    adherenceScore = Math.round(((calorieAdherence + proteinAdherence) / 2) * 100);
  }

  const avgSteps = thisWeekSteps.length > 0 ? thisWeekSteps.reduce((a, b) => a + (b.steps || 0), 0) / thisWeekSteps.length : 0;
  const daysOverGoal = thisWeekSteps.filter(s => s.steps >= (s.goal || 10000)).length;
  const stepGoal = thisWeekSteps[0]?.goal || 10000;

  const avgSleepDuration = thisWeekSleep.length > 0 ? thisWeekSleep.reduce((a, b) => a + (b.duration || 0), 0) / thisWeekSleep.length : 0;
  const avgSleepQuality = thisWeekSleep.length > 0 ? thisWeekSleep.reduce((a, b) => a + (b.quality || 0), 0) / thisWeekSleep.length : 0;

  const avgWater = thisWeekWater.length > 0 ? thisWeekWater.reduce((a, b) => a + (b.amount || 0), 0) / thisWeekWater.length : 0;
  const waterGoal = thisWeekWater[0]?.goal || 3.5;
  const waterDaysOverGoal = thisWeekWater.filter(w => w.amount >= waterGoal).length;

  let habitCompletionRate = 0;
  if (habits.length > 0) {
    let totalCompletions = 0;
    let totalExpected = 0;
    for (const habit of habits) {
      const daysSinceStart = Math.max(1, Math.ceil((now.getTime() - new Date(habit.startDate).getTime()) / (1000 * 60 * 60 * 24)));
      const expected = Math.ceil(daysSinceStart / (habit.frequency === 'daily' ? 1 : 7)) * habit.targetCount;
      totalExpected += expected;
      totalCompletions += habit.completions.reduce((a: number, c: HabitCompletionRow) => a + c.count, 0);
    }
    habitCompletionRate = totalExpected > 0 ? Math.round((totalCompletions / totalExpected) * 100) : 0;
  }

  const weightSorted = weight.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const weightStart = weightSorted[0]?.weight ?? null;
  const weightEnd = weightSorted[weightSorted.length - 1]?.weight ?? null;
  const weightChange = weightStart && weightEnd ? weightEnd - weightStart : null;

  const rollingAvg = calculateRollingAverage(weight.map(w => w.weight).filter((w): w is number => w !== null), 7);
  const rollingAvgStart = rollingAvg[0] ?? null;
  const rollingAvgEnd = rollingAvg[rollingAvg.length - 1] ?? null;

  const bodyFatStart = weightSorted[0]?.bodyFat ?? null;
  const bodyFatEnd = weightSorted[weightSorted.length - 1]?.bodyFat ?? null;
  const bodyFatChange = bodyFatStart && bodyFatEnd ? bodyFatEnd - bodyFatStart : null;

  const avgReadiness = checkIns.length > 0 ? checkIns.reduce((a, b) => a + (b.readinessScore || 0), 0) / checkIns.length : 0;

  return {
    weekStart,
    weekEnd,
    workouts: {
      total: thisWeekWorkouts.length,
      completed: thisWeekWorkouts.filter(w => w.completed).length,
      totalVolume: Math.round(totalVolume),
      totalDuration: Math.round(totalDuration),
      avgRPE: rpeCount > 0 ? Math.round((totalRPE / rpeCount) * 10) / 10 : null,
    },
    nutrition: {
      avgCalories: Math.round(avgCalories),
      avgProtein: Math.round(avgProtein * 10) / 10,
      avgCarbs: Math.round(avgCarbs * 10) / 10,
      avgFat: Math.round(avgFat * 10) / 10,
      daysTracked: nutritionDays.length,
      adherenceScore,
    },
    cardio: {
      sessions: thisWeekCardio.length,
      totalMinutes: Math.round(thisWeekCardio.reduce((a, b) => a + (b.duration || 0), 0)),
      totalCalories: Math.round(thisWeekCardio.reduce((a, b) => a + (b.estimatedCalories || 0), 0)),
      types: thisWeekCardio.reduce((acc: Record<string, number>, c) => {
        acc[c.type] = (acc[c.type] || 0) + 1;
        return acc;
      }, {}),
    },
    steps: {
      avgSteps: Math.round(avgSteps),
      daysOverGoal,
      totalDays: thisWeekSteps.length,
    },
    sleep: {
      avgDuration: Math.round(avgSleepDuration * 10) / 10,
      avgQuality: Math.round(avgSleepQuality * 10) / 10,
      daysTracked: thisWeekSleep.length,
    },
    water: {
      avgLiters: Math.round(avgWater * 10) / 10,
      daysOverGoal: waterDaysOverGoal,
      totalDays: thisWeekWater.length,
    },
    habits: {
      completionRate: habitCompletionRate,
      activeHabits: habits.length,
    },
    weight: {
      start: weightStart,
      end: weightEnd,
      change: weightChange ? Math.round(weightChange * 10) / 10 : null,
      rollingAvgStart,
      rollingAvgEnd: rollingAvgEnd ? Math.round(rollingAvgEnd * 10) / 10 : null,
    },
    bodyFat: {
      start: bodyFatStart,
      end: bodyFatEnd,
      change: bodyFatChange ? Math.round(bodyFatChange * 10) / 10 : null,
    },
    readiness: {
      avgScore: Math.round(avgReadiness),
      daysTracked: checkIns.length,
    },
    socialMeals: thisWeekSocialMeals.length,
  };
}

function calculateRollingAverage(values: number[], window: number): number[] {
  const result: number[] = [];
  for (let i = 0; i < values.length; i++) {
    const start = Math.max(0, i - window + 1);
    const slice = values.slice(start, i + 1);
    result.push(slice.reduce((a, b) => a + b, 0) / slice.length);
  }
  return result;
}

function generateInsights(
  profile: UserProfile,
  summary: WeeklySummary,
  allWorkouts: WorkoutData,
  allNutrition: NutritionData,
  allCardio: CardioData,
  allSteps: StepsData,
  allSleep: SleepData,
  allWater: WaterData,
  allHabits: HabitsData,
  allWeight: WeightData,
  allCheckIns: CheckInData,
  progressionAnalyses: ProgressionAnalysis[]
): CoachInsight[] {
  const insights: CoachInsight[] = [];
  const now = new Date();
  const profileData = profile;

  // 1. Progressive Overload Recommendations
  const readyForWeight = progressionAnalyses.filter(a => a.recommendation.progressionStatus === 'ready_for_weight');
  const needsMoreReps = progressionAnalyses.filter(a => a.recommendation.progressionStatus === 'needs_more_reps');
  const regressing = progressionAnalyses.filter(a => a.recommendation.progressionStatus === 'regressing');

  if (readyForWeight.length > 0) {
    insights.push({
      id: `prog-overload-${Date.now()}`,
      type: 'progressive_overload',
      priority: 'high',
      title: `${readyForWeight.length} exercise${readyForWeight.length > 1 ? 's' : ''} ready for weight increase`,
      message: readyForWeight.map(a =>
        `${a.exerciseName}: ${a.recommendation.reason} Recommended: ${a.recommendation.recommendedWeight}kg × ${a.recommendation.recommendedReps} reps × ${a.recommendation.recommendedSets} sets`
      ).join('; '),
      dataPoints: readyForWeight.map(a => ({
        label: a.exerciseName,
        value: `${a.currentWeight}kg → ${a.recommendation.recommendedWeight}kg`,
        unit: 'kg',
        trend: 'up',
        context: `Current: ${a.currentReps} reps @ RIR ${a.avgRIRLastSession ?? 'N/A'}`
      })),
      actionable: true,
      action: 'Apply recommendations in next workout',
      relatedData: { exercises: readyForWeight.map(a => ({ id: a.exerciseId, ...a.recommendation })) },
    });
  }

  if (needsMoreReps.length > 0) {
    insights.push({
      id: `prog-reps-${Date.now()}`,
      type: 'progressive_overload',
      priority: 'medium',
      title: `${needsMoreReps.length} exercise${needsMoreReps.length > 1 ? 's' : ''} need more reps before weight increase`,
      message: needsMoreReps.map(a =>
        `${a.exerciseName}: ${a.recommendation.reason}`
      ).join('; '),
      dataPoints: needsMoreReps.map(a => ({
        label: a.exerciseName,
        value: `${a.currentReps} / ${a.targetRepMax} reps`,
        unit: 'reps',
        trend: 'stable',
        context: `Target range: ${a.targetRepMin}-${a.targetRepMax}`
      })),
      actionable: true,
      action: 'Focus on hitting top of rep range',
      relatedData: { exercises: needsMoreReps.map(a => ({ id: a.exerciseId, ...a.recommendation })) },
    });
  }

  if (regressing.length > 0) {
    insights.push({
      id: `prog-regress-${Date.now()}`,
      type: 'progressive_overload',
      priority: 'high',
      title: `${regressing.length} exercise${regressing.length > 1 ? 's' : ''} showing regression`,
      message: regressing.map(a =>
        `${a.exerciseName}: ${a.recommendation.reason}`
      ).join('; '),
      dataPoints: regressing.map(a => ({
        label: a.exerciseName,
        value: a.recommendation.action === 'deload' ? 'Deload recommended' : 'Maintain weight',
        trend: 'down',
        context: `Trend: ${a.trend}, RPE: ${a.avgRPELastSession ?? 'N/A'}`
      })),
      actionable: true,
      action: regressing[0]?.recommendation.action === 'deload' ? 'Reduce weight by 10%' : 'Maintain current weight',
      relatedData: { exercises: regressing.map(a => ({ id: a.exerciseId, ...a.recommendation })) },
    });
  }

  // 2. Protein Intake
  const proteinTarget = profileData.targetProtein || (profileData.weight ? Math.round(profileData.weight * 2.2) : 180);
  const proteinGap = proteinTarget - summary.nutrition.avgProtein;
  if (summary.nutrition.daysTracked > 0 && proteinGap > 10) {
    insights.push({
      id: `protein-${Date.now()}`,
      type: 'protein',
      priority: proteinGap > 30 ? 'high' : 'medium',
      title: `Protein intake ${Math.round(summary.nutrition.avgProtein)}g vs ${proteinTarget}g target`,
      message: `You're averaging ${Math.round(summary.nutrition.avgProtein)}g protein daily (${summary.nutrition.adherenceScore}% adherence). Gap: ${proteinGap}g. ${proteinGap > 30 ? 'Significant gap - prioritize protein at each meal.' : 'Close the gap with a protein shake or extra serving at dinner.'}`,
      dataPoints: [
        { label: 'Current Avg', value: Math.round(summary.nutrition.avgProtein), unit: 'g', trend: proteinGap > 0 ? 'down' : 'up' },
        { label: 'Target', value: proteinTarget, unit: 'g' },
        { label: 'Gap', value: proteinGap, unit: 'g' },
        { label: 'Days Tracked', value: summary.nutrition.daysTracked, unit: '/7' },
      ],
      actionable: true,
      action: 'Add protein source to each meal',
      relatedData: { target: proteinTarget, current: summary.nutrition.avgProtein, gap: proteinGap },
    });
  }

  // 3. Workout Consistency
  const workoutFrequency = summary.workouts.completed;
  const targetFrequency = 3; // Minimum 3x/week
  if (workoutFrequency < targetFrequency) {
    insights.push({
      id: `consistency-${Date.now()}`,
      type: 'consistency',
      priority: workoutFrequency === 0 ? 'high' : 'medium',
      title: `${workoutFrequency} workout${workoutFrequency !== 1 ? 's' : ''} this week (target: ${targetFrequency}+)`,
      message: workoutFrequency === 0
        ? 'No completed workouts this week. Even 1-2 sessions maintains momentum.'
        : `Below minimum frequency. ${targetFrequency - workoutFrequency} more session${targetFrequency - workoutFrequency > 1 ? 's' : ''} needed.`,
      dataPoints: [
        { label: 'This Week', value: workoutFrequency, unit: 'sessions' },
        { label: 'Target', value: targetFrequency, unit: 'sessions/week' },
        { label: 'Total Volume', value: summary.workouts.totalVolume, unit: 'kg' },
      ],
      actionable: true,
      action: workoutFrequency === 0 ? 'Schedule a workout today' : `Complete ${targetFrequency - workoutFrequency} more session${targetFrequency - workoutFrequency > 1 ? 's' : ''}`,
      relatedData: { frequency: workoutFrequency, target: targetFrequency },
    });
  } else if (workoutFrequency >= 5) {
    insights.push({
      id: `consistency-high-${Date.now()}`,
      type: 'consistency',
      priority: 'low',
      title: `Excellent consistency: ${workoutFrequency} workouts this week`,
      message: `You're training ${workoutFrequency}x/week. Ensure adequate recovery between sessions.`,
      dataPoints: [
        { label: 'This Week', value: workoutFrequency, unit: 'sessions' },
        { label: 'Avg RPE', value: summary.workouts.avgRPE ?? 'N/A', unit: '/10' },
      ],
      actionable: false,
      relatedData: { frequency: workoutFrequency },
    });
  }

  // 4. Recovery / Readiness
  if (summary.readiness.daysTracked > 0) {
    const avgReadiness = summary.readiness.avgScore;
    if (avgReadiness < 50) {
      insights.push({
        id: `recovery-${Date.now()}`,
        type: 'recovery',
        priority: 'high',
        title: `Low readiness score: ${avgReadiness}/100`,
        message: `Your 7-factor readiness (mood, energy, stress, soreness, motivation, appetite, digestion) averages ${avgReadiness}. Consider deload or active recovery.`,
        dataPoints: [
          { label: 'Readiness', value: avgReadiness, unit: '/100', trend: 'down' },
          { label: 'Days Tracked', value: summary.readiness.daysTracked, unit: '/7' },
        ],
        actionable: true,
        action: 'Prioritize sleep, reduce training intensity',
        relatedData: { readiness: avgReadiness },
      });
    } else if (avgReadiness > 80) {
      insights.push({
        id: `recovery-good-${Date.now()}`,
        type: 'recovery',
        priority: 'low',
        title: `High readiness: ${avgReadiness}/100`,
        message: `Excellent recovery status. Good week to push intensity or attempt PRs.`,
        dataPoints: [
          { label: 'Readiness', value: avgReadiness, unit: '/100', trend: 'up' },
        ],
        actionable: false,
        relatedData: { readiness: avgReadiness },
      });
    }
  }

  // 5. Sleep Insights
  if (summary.sleep.daysTracked > 0) {
    const avgSleep = summary.sleep.avgDuration;
    const avgQuality = summary.sleep.avgQuality;
    if (avgSleep < 7) {
      insights.push({
        id: `sleep-${Date.now()}`,
        type: 'sleep',
        priority: avgSleep < 6 ? 'high' : 'medium',
        title: `Sleep duration: ${avgSleep}h (target: 7-9h)`,
        message: `Averaging ${avgSleep}h sleep. ${avgSleep < 6 ? 'Chronic sleep debt impairs recovery and performance.' : 'Aim for 30-60 more minutes nightly.'} Quality: ${avgQuality}/10.`,
        dataPoints: [
          { label: 'Avg Duration', value: avgSleep, unit: 'h', trend: avgSleep < 7 ? 'down' : 'up' },
          { label: 'Avg Quality', value: avgQuality, unit: '/10' },
          { label: 'Nights Tracked', value: summary.sleep.daysTracked, unit: '/7' },
        ],
        actionable: true,
        action: 'Prioritize 7-9h sleep window',
        relatedData: { duration: avgSleep, quality: avgQuality },
      });
    }
  }

  // 6. Weight Trend Analysis
  if (summary.weight.change !== null && summary.weight.rollingAvgStart !== null && summary.weight.rollingAvgEnd !== null) {
    const weightTrend = summary.weight.rollingAvgEnd - summary.weight.rollingAvgStart;
    const weeklyRate = weightTrend;
    const absWeeklyRate = Math.abs(weeklyRate);

    if (absWeeklyRate > 0.5) {
      insights.push({
        id: `weight-trend-${Date.now()}`,
        type: 'weight_trend',
        priority: absWeeklyRate > 1 ? 'high' : 'medium',
        title: `Weight ${weightTrend > 0 ? 'gaining' : 'losing'} ${absWeeklyRate.toFixed(1)}kg/week (7-day avg)`,
        message: `7-day rolling average: ${summary.weight.rollingAvgStart?.toFixed(1)} → ${summary.weight.rollingAvgEnd?.toFixed(1)}kg. ${weightTrend > 0 ? 'Gain' : 'Loss'} rate: ${absWeeklyRate.toFixed(1)}kg/week. ${absWeeklyRate > 1 ? 'Rate exceeds sustainable range (0.5-1kg/week).' : 'Within sustainable range.'}`,
        dataPoints: [
          { label: 'Rolling Avg Start', value: summary.weight.rollingAvgStart?.toFixed(1), unit: 'kg' },
          { label: 'Rolling Avg End', value: summary.weight.rollingAvgEnd?.toFixed(1), unit: 'kg' },
          { label: 'Weekly Rate', value: weeklyRate.toFixed(1), unit: 'kg/week', trend: weightTrend > 0 ? 'up' : 'down' },
          { label: 'Raw Change', value: summary.weight.change?.toFixed(1), unit: 'kg' },
        ],
        actionable: absWeeklyRate > 1,
        action: absWeeklyRate > 1 ? 'Adjust calorie target by 200-300 kcal' : 'Maintain current approach',
        relatedData: { weeklyRate, rollingAvgStart: summary.weight.rollingAvgStart, rollingAvgEnd: summary.weight.rollingAvgEnd },
      });
    }
  }

  // 7. Strength Retention During Fat Loss
  if (summary.weight.change !== null && summary.weight.change < 0 && summary.workouts.totalVolume > 0) {
    const volumeTrend = calculateVolumeTrend(allWorkouts);
    if (volumeTrend < -0.1) {
      insights.push({
        id: `strength-retention-${Date.now()}`,
        type: 'strength_retention',
        priority: 'high',
        title: 'Strength declining during weight loss',
        message: `Weight down ${Math.abs(summary.weight.change).toFixed(1)}kg but workout volume down ${Math.abs(volumeTrend * 100).toFixed(0)}%. Increase protein to ${Math.max(profileData.targetProtein || 180, (profileData.weight || 80) * 2.5)}g and maintain heavy compound lifts.`,
        dataPoints: [
          { label: 'Weight Change', value: summary.weight.change?.toFixed(1), unit: 'kg', trend: 'down' },
          { label: 'Volume Trend', value: `${(volumeTrend * 100).toFixed(0)}%`, unit: '', trend: 'down' },
          { label: 'Current Protein', value: Math.round(summary.nutrition.avgProtein), unit: 'g' },
        ],
        actionable: true,
        action: 'Increase protein, maintain heavy compounds',
        relatedData: { weightChange: summary.weight.change, volumeTrend },
      });
    }
  }

  // 8. Plateau Detection
  const plateauedExercises = progressionAnalyses.filter(a =>
    a.recommendation.progressionStatus === 'stalled' && a.recentSessions.length >= 4
  );
  if (plateauedExercises.length > 0) {
    insights.push({
      id: `plateau-${Date.now()}`,
      type: 'plateau',
      priority: 'medium',
      title: `${plateauedExercises.length} exercise${plateauedExercises.length > 1 ? 's' : ''} plateaued`,
      message: plateauedExercises.map(a =>
        `${a.exerciseName}: Stuck at ${a.currentWeight}kg × ${a.currentReps} reps for ${a.recentSessions.length}+ sessions. Consider rep range change, tempo work, or deload.`
      ).join('; '),
      dataPoints: plateauedExercises.map(a => ({
        label: a.exerciseName,
        value: `${a.currentWeight}kg × ${a.currentReps} reps`,
        trend: 'stable',
        context: `${a.recentSessions.length} sessions without progress`
      })),
      actionable: true,
      action: 'Modify rep range, add tempo, or deload',
      relatedData: { exercises: plateauedExercises.map(a => ({ id: a.exerciseId, weight: a.currentWeight })) },
    });
  }

  // 9. Weekly Progress Summary
  insights.push({
    id: `weekly-summary-${Date.now()}`,
    type: 'weekly_summary',
    priority: 'low',
    title: `Weekly Summary (${summary.weekStart.toLocaleDateString()} - ${summary.weekEnd.toLocaleDateString()})`,
    message: `${summary.workouts.completed} workouts, ${summary.nutrition.avgCalories} avg kcal, ${summary.nutrition.avgProtein}g protein, ${summary.steps.avgSteps} steps, ${summary.sleep.avgDuration}h sleep, ${summary.water.avgLiters}L water. Weight: ${summary.weight.change !== null ? (summary.weight.change > 0 ? '+' : '') + summary.weight.change.toFixed(1) + 'kg' : 'N/A'}. Readiness: ${summary.readiness.avgScore || 'N/A'}/100.`,
    dataPoints: [
      { label: 'Workouts', value: summary.workouts.completed, unit: '/week' },
      { label: 'Avg Calories', value: summary.nutrition.avgCalories, unit: 'kcal' },
      { label: 'Avg Protein', value: summary.nutrition.avgProtein, unit: 'g' },
      { label: 'Avg Steps', value: summary.steps.avgSteps, unit: '' },
      { label: 'Avg Sleep', value: summary.sleep.avgDuration, unit: 'h' },
      { label: 'Avg Water', value: summary.water.avgLiters, unit: 'L' },
      { label: 'Weight Change', value: summary.weight.change?.toFixed(1) || 'N/A', unit: 'kg' },
      { label: 'Readiness', value: summary.readiness.avgScore || 'N/A', unit: '/100' },
    ],
    actionable: false,
    relatedData: summary,
  });

  // 10. Training Balance
  const pushExercises = ['Bench Press', 'Overhead Press', 'Incline Press', 'Dip', 'Push Up'];
  const pullExercises = ['Row', 'Pull Up', 'Lat Pulldown', 'Face Pull', 'Deadlift'];
  const legExercises = ['Squat', 'Deadlift', 'Leg Press', 'Lunge', 'Romanian Deadlift', 'Hip Thrust'];

  let pushVolume = 0, pullVolume = 0, legVolume = 0;
  for (const session of allWorkouts.slice(0, 10)) {
    for (const ex of session.exercises) {
      const exVolume = ex.sets.filter((s: WorkoutSetRow) => s.completed && !s.isWarmup).reduce((sum: number, s: WorkoutSetRow) => sum + s.weight * s.reps, 0);
      const name = ex.exercise?.name || '';
      if (pushExercises.some(p => name.includes(p))) pushVolume += exVolume;
      else if (pullExercises.some(p => name.includes(p))) pullVolume += exVolume;
      else if (legExercises.some(l => name.includes(l))) legVolume += exVolume;
    }
  }

  const totalVolume = pushVolume + pullVolume + legVolume;
  if (totalVolume > 0) {
    const pushPct = Math.round((pushVolume / totalVolume) * 100);
    const pullPct = Math.round((pullVolume / totalVolume) * 100);
    const legPct = Math.round((legVolume / totalVolume) * 100);

    if (pushPct > 50 || pullPct > 50 || legPct > 50) {
      insights.push({
        id: `balance-${Date.now()}`,
        type: 'training_balance',
        priority: 'medium',
        title: 'Training imbalance detected',
        message: `Volume distribution: Push ${pushPct}%, Pull ${pullPct}%, Legs ${legPct}%. ${pushPct > 50 ? 'Push-heavy - add pulling volume.' : pullPct > 50 ? 'Pull-heavy - add pushing volume.' : 'Leg-heavy - ensure upper body balance.'}`,
        dataPoints: [
          { label: 'Push', value: pushPct, unit: '%' },
          { label: 'Pull', value: pullPct, unit: '%' },
          { label: 'Legs', value: legPct, unit: '%' },
        ],
        actionable: true,
        action: pushPct > 50 ? 'Add 2-3 pulling exercises' : pullPct > 50 ? 'Add 2-3 pushing exercises' : 'Add upper body volume',
        relatedData: { pushPct, pullPct, legPct },
      });
    }
  }

  // 11. Hydration
  if (summary.water.totalDays > 0 && summary.water.avgLiters < 2.5) {
    insights.push({
      id: `hydration-${Date.now()}`,
      type: 'recovery',
      priority: 'medium',
      title: `Low hydration: ${summary.water.avgLiters}L avg (target: 3L+)`,
      message: `Averaging ${summary.water.avgLiters}L water daily. Dehydration impairs performance, recovery, and cognitive function.`,
      dataPoints: [
        { label: 'Current Avg', value: summary.water.avgLiters, unit: 'L', trend: 'down' },
        { label: 'Target', value: 3.0, unit: 'L' },
        { label: 'Days Over Goal', value: summary.water.daysOverGoal, unit: `/${summary.water.totalDays}` },
      ],
      actionable: true,
      action: 'Drink 500ml water upon waking, sip throughout day',
      relatedData: { current: summary.water.avgLiters, target: 3.0 },
    });
  }

  // 12. Step Count
  if (summary.steps.totalDays > 0 && summary.steps.avgSteps < 7000) {
    insights.push({
      id: `steps-${Date.now()}`,
      type: 'recovery',
      priority: summary.steps.avgSteps < 5000 ? 'high' : 'medium',
      title: `Low daily steps: ${summary.steps.avgSteps} avg (target: 8000-10000)`,
      message: `Averaging ${summary.steps.avgSteps} steps/day. Low NEAT reduces calorie expenditure and cardiovascular health.`,
      dataPoints: [
        { label: 'Current Avg', value: summary.steps.avgSteps, unit: 'steps', trend: 'down' },
        { label: 'Target', value: 8000, unit: 'steps' },
        { label: 'Days Over Goal', value: summary.steps.daysOverGoal, unit: `/${summary.steps.totalDays}` },
      ],
      actionable: true,
      action: 'Add 15-20 min walk post-meals',
      relatedData: { current: summary.steps.avgSteps, target: 8000 },
    });
  }

  // 13. Habit Consistency
  if (summary.habits.activeHabits > 0 && summary.habits.completionRate < 60) {
    insights.push({
      id: `habits-${Date.now()}`,
      type: 'consistency',
      priority: 'medium',
      title: `Habit completion: ${summary.habits.completionRate}% (${summary.habits.activeHabits} active)`,
      message: `Below 60% completion rate across ${summary.habits.activeHabits} habits. Focus on 1-2 keystone habits first.`,
      dataPoints: [
        { label: 'Completion Rate', value: summary.habits.completionRate, unit: '%', trend: summary.habits.completionRate < 60 ? 'down' : 'up' },
        { label: 'Active Habits', value: summary.habits.activeHabits, unit: '' },
      ],
      actionable: true,
      action: 'Pick 2 keystone habits, archive the rest',
      relatedData: { completionRate: summary.habits.completionRate, activeHabits: summary.habits.activeHabits },
    });
  }

  // 14. Flexible/Social Meals
  if (summary.socialMeals > 3) {
    insights.push({
      id: `social-meals-${Date.now()}`,
      type: 'consistency',
      priority: 'low',
      title: `${summary.socialMeals} social/treat meals this week`,
      message: `High frequency of untracked meals. Estimate macros when possible, or reduce to 1-2/week for better adherence.`,
      dataPoints: [
        { label: 'Social Meals', value: summary.socialMeals, unit: '/week' },
        { label: 'Suggested Max', value: 2, unit: '/week' },
      ],
      actionable: true,
      action: 'Limit to 1-2 social meals, estimate macros',
      relatedData: { socialMeals: summary.socialMeals },
    });
  }

  return insights;
}

function calculateVolumeTrend(workouts: WorkoutData): number {
  if (workouts.length < 4) return 0;
  const recent = workouts.slice(0, 4);
  const older = workouts.slice(4, 8);
  if (older.length === 0) return 0;

  const recentVol = recent.reduce((sum, s) => {
    return sum + s.exercises.reduce((es: number, ex: WorkoutData[number]['exercises'][number]) => {
      return es + ex.sets.filter((set: WorkoutSetRow) => set.completed && !set.isWarmup).reduce((vs: number, set: WorkoutSetRow) => vs + set.weight * set.reps, 0);
    }, 0);
  }, 0) / recent.length;

  const olderVol = older.reduce((sum, s) => {
    return sum + s.exercises.reduce((es: number, ex: WorkoutData[number]['exercises'][number]) => {
      return es + ex.sets.filter((set: WorkoutSetRow) => set.completed && !set.isWarmup).reduce((vs: number, set: WorkoutSetRow) => vs + set.weight * set.reps, 0);
    }, 0);
  }, 0) / older.length;

  return (recentVol - olderVol) / olderVol;
}

export async function generateCoachInsights(profileId: string, options?: {
  days?: number;
  includeProgressions?: boolean;
}): Promise<{
  insights: CoachInsight[];
  summary: WeeklySummary;
  profile: UserProfile;
  progressions: ProgressionAnalysis[];
}> {
  const days = options?.days || 30;
  const includeProgressions = options?.includeProgressions !== false;

  const [
    profile,
    workouts,
    nutrition,
    cardio,
    steps,
    sleep,
    water,
    habits,
    weight,
    checkIns,
    socialMeals,
  ] = await Promise.all([
    getUserProfile(profileId),
    getWorkoutData(profileId, days),
    getNutritionData(profileId, days),
    getCardioData(profileId, days),
    getStepsData(profileId, days),
    getSleepData(profileId, days),
    getWaterData(profileId, days),
    getHabitsData(profileId, days),
    getWeightData(profileId, days),
    getCheckInData(profileId, days),
    getSocialMealsData(profileId, days),
  ]);

  let progressions: ProgressionAnalysis[] = [];
  if (includeProgressions) {
    progressions = await getAllExerciseProgressions(profileId, { lookbackSessions: 10 });
  }

  const summary = calculateWeeklySummary(
    workouts, nutrition, cardio, steps, sleep, water, habits, weight, checkIns, socialMeals, profile
  );

  const insights = generateInsights(
    profile,
    summary,
    workouts,
    nutrition,
    cardio,
    steps,
    sleep,
    water,
    habits,
    weight,
    checkIns,
    progressions
  );

  // Sort by priority
  const priorityOrder = { high: 0, medium: 1, low: 2 };
  insights.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);

  return {
    insights,
    summary,
    profile,
    progressions,
  };
}

export async function getWeeklySummary(profileId: string): Promise<WeeklySummary> {
  const days = 7;
  const [
    workouts,
    nutrition,
    cardio,
    steps,
    sleep,
    water,
    habits,
    weight,
    checkIns,
    socialMeals,
    profile,
  ] = await Promise.all([
    getWorkoutData(profileId, days),
    getNutritionData(profileId, days),
    getCardioData(profileId, days),
    getStepsData(profileId, days),
    getSleepData(profileId, days),
    getWaterData(profileId, days),
    getHabitsData(profileId, days),
    getWeightData(profileId, days),
    getCheckInData(profileId, days),
    getSocialMealsData(profileId, days),
    getUserProfile(profileId),
  ]);

  return calculateWeeklySummary(
    workouts, nutrition, cardio, steps, sleep, water, habits, weight, checkIns, socialMeals, profile
  );
}