import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';
import { measurementService } from './measurement';
import { lifestyleService } from './lifestyle';
import { cardioService } from './cardio';
import { nutritionService } from './nutrition';

export const fatlossService = {
  // Get comprehensive fat-loss intelligence dashboard data
  async getDashboard(profileId: string) {
    const [
      weightStats,
      bodyFatStats,
      weeklySteps,
      weeklyCardio,
      weeklyNutrition,
      measurements,
    ] = await Promise.all([
      measurementService.getWeightStats(profileId),
      measurementService.getBodyFatStats(profileId),
      lifestyleService.getWeeklySteps(profileId),
      cardioService.getWeeklyStats(profileId),
      nutritionService.getWeeklyTotals(profileId),
      prisma.measurement.findMany({
        where: { profileId },
        orderBy: { date: 'desc' },
        take: 1,
        select: { weight: true, bodyFat: true, chest: true, waist: true, hips: true, bicep: true, thigh: true, calf: true, neck: true, forearm: true, shoulder: true },
      }),
    ]);

    const currentWeight = weightStats.currentWeight;
    const currentBodyFat = bodyFatStats.currentBodyFat;

    // Calculate lean mass and fat mass
    let leanMass = null;
    let fatMass = null;
    if (currentWeight && currentBodyFat) {
      fatMass = Number((currentWeight * currentBodyFat / 100).toFixed(1));
      leanMass = Number((currentWeight - fatMass).toFixed(1));
    }

    // Weight loss rate (kg/week)
    const weightLossRate = weightStats.weeklyRate;

    // Projected timeline to goal (assuming 0.5-1kg/week safe rate)
    const targetWeight = 70; // Default target, could be from user settings
    let weeksToGoal = null;
    if (currentWeight && weightLossRate && weightLossRate < 0) {
      weeksToGoal = Math.ceil((currentWeight - targetWeight) / Math.abs(weightLossRate));
    }

    // Body composition trend
    const compositionTrend = this.getCompositionTrend(weightStats.trend, bodyFatStats.trend);

    // Weekly calorie deficit estimation
    const weeklyCaloriesIn = weeklyNutrition?.calories ?? 0;
    const weeklyCaloriesOut = weeklyCardio.totalCalories + (weeklySteps.avgSteps * 0.04 * 7 * (currentWeight || 70)); // Rough estimate
    const weeklyDeficit = weeklyCaloriesOut - weeklyCaloriesIn;

    return {
      // Current state
      currentWeight,
      currentBodyFat,
      leanMass,
      fatMass,
      rollingAvg7: weightStats.rollingAvg7,

      // Trends
      weightTrend: weightStats.trend,
      bodyFatTrend: bodyFatStats.trend,
      compositionTrend,

      // Rates
      weightLossRate, // kg/week
      weeklyRate: weightStats.weeklyRate,

      // Projections
      targetWeight,
      weeksToGoal,
      projectedGoalDate: weeksToGoal ? new Date(Date.now() + weeksToGoal * 7 * 24 * 60 * 60 * 1000) : null,

      // Weekly activity
      weeklySteps: weeklySteps.weeklyAvg,
      weeklyStepsTrend: weeklySteps.trend,
      weeklyCardioCalories: weeklyCardio.totalCalories,
      weeklyCardioSessions: weeklyCardio.totalSessions,
      weeklyCardioDuration: weeklyCardio.totalDuration,

      // Weekly nutrition
      weeklyCaloriesIn,
      weeklyProteinIn: weeklyNutrition?.protein ?? 0,
      weeklyCalorieDeficit: weeklyDeficit,

      // Body measurements
      latestMeasurements: measurements[0] || null,

      // Health indicators
      adherenceScore: this.calculateAdherenceScore(weeklySteps, weeklyCardio, weeklyNutrition),
    };
  },

  // Get detailed trend analysis
  async getTrendAnalysis(profileId: string, days = 90) {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const [
      weightStats,
      bodyFatStats,
      stepsEntries,
      cardioSessions,
      nutritionTotals,
    ] = await Promise.all([
      measurementService.getWeightStats(profileId, startDate, endDate),
      measurementService.getBodyFatStats(profileId, startDate, endDate),
      lifestyleService.getSteps(profileId, { startDate, endDate }),
      cardioService.getAll(profileId, { startDate, endDate }),
      nutritionService.getDailyTotals(profileId, startDate, endDate),
    ]);

    // Calculate correlations
    const correlationData = this.calculateCorrelations(weightStats.entries, stepsEntries, cardioSessions, nutritionTotals);

    return {
      period: { startDate, endDate, days },
      weight: {
        trend: weightStats.trend,
        rate: weightStats.weeklyRate,
        totalChange: weightStats.totalChange,
        dataPoints: weightStats.entries.length,
      },
      bodyFat: {
        trend: bodyFatStats.trend,
        totalChange: bodyFatStats.totalChange,
        dataPoints: bodyFatStats.entries.length,
      },
      steps: {
        avg: stepsEntries.length > 0 ? Math.round(stepsEntries.reduce((a, e) => a + e.steps, 0) / stepsEntries.length) : 0,
        trend: stepsEntries.length > 0 ? this.calculateTrend(stepsEntries.map(e => e.steps)) : 'stable',
        consistency: stepsEntries.length / days,
      },
      cardio: {
        sessions: cardioSessions.length,
        totalCalories: cardioSessions.reduce((a, s) => a + (s.estimatedCalories ?? s.calories ?? 0), 0),
        totalDuration: cardioSessions.reduce((a, s) => a + s.duration, 0),
        avgPerWeek: cardioSessions.length / (days / 7),
      },
      nutrition: {
        avgCalories: nutritionTotals.length > 0 ? Math.round(nutritionTotals.reduce((a, d) => a + d.calories, 0) / nutritionTotals.length) : 0,
        avgProtein: nutritionTotals.length > 0 ? Math.round(nutritionTotals.reduce((a, d) => a + d.protein, 0) / nutritionTotals.length) : 0,
        consistency: nutritionTotals.length / days,
      },
      correlations: correlationData,
    };
  },

  // Get weekly report data
  async getWeeklyReport(profileId: string, weekOffset = 0) {
    const endDate = new Date();
    endDate.setDate(endDate.getDate() - endDate.getDay() - 1 + weekOffset * 7);
    endDate.setHours(23, 59, 59, 999);
    const startDate = new Date(endDate);
    startDate.setDate(startDate.getDate() - 6);
    startDate.setHours(0, 0, 0, 0);

    const [
      weightStats,
      bodyFatStats,
      weeklySteps,
      weeklyCardio,
      weeklyNutrition,
    ] = await Promise.all([
      measurementService.getWeightStats(profileId, startDate, endDate),
      measurementService.getBodyFatStats(profileId, startDate, endDate),
      lifestyleService.getStepsStats(profileId, startDate, endDate),
      cardioService.getStats(profileId, startDate, endDate),
      nutritionService.getWeeklyTotals(profileId),
    ]);

    const weightChange = weightStats.totalChange;
    const bodyFatChange = bodyFatStats.totalChange;

    return {
      week: { startDate, endDate },
      weight: {
        change: weightChange,
        trend: weightStats.trend,
        start: weightStats.startWeight,
        end: weightStats.currentWeight,
        avg: weightStats.avgWeight,
      },
      bodyFat: {
        change: bodyFatChange,
        trend: bodyFatStats.trend,
        start: bodyFatStats.startBodyFat,
        end: bodyFatStats.currentBodyFat,
      },
      steps: {
        total: weeklySteps.totalSteps,
        avg: weeklySteps.avgSteps,
        daysOverGoal: weeklySteps.daysOverGoal,
        bestDay: weeklySteps.bestDay,
      },
      cardio: {
        sessions: weeklyCardio.totalSessions,
        duration: weeklyCardio.totalDuration,
        distance: weeklyCardio.totalDistance,
        calories: weeklyCardio.totalCalories,
      },
      nutrition: {
        calories: weeklyNutrition?.calories ?? 0,
        protein: weeklyNutrition?.protein ?? 0,
        carbs: weeklyNutrition?.carbs ?? 0,
        fat: weeklyNutrition?.fat ?? 0,
      },
      insights: this.generateWeeklyInsights(weightChange, bodyFatChange, weeklySteps, weeklyCardio, weeklyNutrition),
    };
  },

  // Helper: Calculate composition trend
  getCompositionTrend(weightTrend: string, bodyFatTrend: string): string {
    if (weightTrend === 'down' && bodyFatTrend === 'down') return 'fat_loss'; // Ideal
    if (weightTrend === 'down' && bodyFatTrend === 'up') return 'muscle_loss'; // Concerning
    if (weightTrend === 'up' && bodyFatTrend === 'down') return 'recomposition'; // Good
    if (weightTrend === 'up' && bodyFatTrend === 'up') return 'fat_gain'; // Concerning
    return 'maintenance';
  },

  // Helper: Calculate trend direction
  calculateTrend(values: number[]): 'up' | 'down' | 'stable' {
    if (values.length < 2) return 'stable';
    const mid = Math.floor(values.length / 2);
    const firstAvg = values.slice(0, mid).reduce((a, v) => a + v, 0) / Math.max(1, mid);
    const secondAvg = values.slice(mid).reduce((a, v) => a + v, 0) / Math.max(1, values.length - mid);
    if (secondAvg > firstAvg * 1.05) return 'up';
    if (secondAvg < firstAvg * 0.95) return 'down';
    return 'stable';
  },

  // Helper: Calculate correlations
  calculateCorrelations(
    weightEntries: { date: Date; weight: number | null; bodyFat: number | null }[],
    stepsEntries: { date: Date; steps: number }[],
    cardioSessions: { date: Date; duration: number; estimatedCalories: number | null; calories: number | null }[],
    nutritionTotals: { date: Date; calories: number; protein: number; carbs: number; fat: number }[]
  ) {
    // Create date maps for easy lookup
    const stepsMap = new Map(stepsEntries.map(e => [e.date.toISOString().split('T')[0], e.steps]));
    const cardioMap = new Map(cardioSessions.map(e => [e.date.toISOString().split('T')[0], (e.estimatedCalories ?? e.calories ?? 0)]));
    const nutritionMap = new Map(nutritionTotals.map(e => [e.date.toISOString().split('T')[0], e]));

    const correlations = {
      stepsVsWeight: 0,
      cardioVsWeight: 0,
      caloriesVsWeight: 0,
      proteinVsWeight: 0,
    };

    // Simple correlation calculation (Pearson)
    const calcCorrelation = (x: number[], y: number[]) => {
      if (x.length < 2 || y.length < 2) return 0;
      const n = Math.min(x.length, y.length);
      const xSlice = x.slice(0, n);
      const ySlice = y.slice(0, n);
      const xMean = xSlice.reduce((a, v) => a + v, 0) / n;
      const yMean = ySlice.reduce((a, v) => a + v, 0) / n;
      const numerator = xSlice.reduce((a, v, i) => a + (v - xMean) * (ySlice[i] - yMean), 0);
      const xVar = xSlice.reduce((a, v) => a + Math.pow(v - xMean, 2), 0);
      const yVar = ySlice.reduce((a, v) => a + Math.pow(v - yMean, 2), 0);
      if (xVar === 0 || yVar === 0) return 0;
      return numerator / Math.sqrt(xVar * yVar);
    };

    const weightData = weightEntries.map(e => ({ date: e.date.toISOString().split('T')[0], weight: e.weight }));
    const stepsData = weightData.map(w => stepsMap.get(w.date) ?? 0);
    const cardioData = weightData.map(w => cardioMap.get(w.date) ?? 0);
    const caloriesData = weightData.map(w => nutritionMap.get(w.date)?.calories ?? 0);
    const proteinData = weightData.map(w => nutritionMap.get(w.date)?.protein ?? 0);
    const weightValues = weightData.map(w => w.weight ?? 0);

    correlations.stepsVsWeight = Math.round(calcCorrelation(stepsData, weightValues) * 100) / 100;
    correlations.cardioVsWeight = Math.round(calcCorrelation(cardioData, weightValues) * 100) / 100;
    correlations.caloriesVsWeight = Math.round(calcCorrelation(caloriesData, weightValues) * 100) / 100;
    correlations.proteinVsWeight = Math.round(calcCorrelation(proteinData, weightValues) * 100) / 100;

    return correlations;
  },

  // Helper: Calculate adherence score (0-100)
  calculateAdherenceScore(
    weeklySteps: { weeklyAvg: number; trend: string },
    weeklyCardio: { totalSessions: number; totalDuration: number },
    weeklyNutrition: { calories: number; protein: number } | null
  ): number {
    let score = 0;

    // Steps (30 points max)
    if (weeklySteps.weeklyAvg >= 10000) score += 30;
    else if (weeklySteps.weeklyAvg >= 7500) score += 20;
    else if (weeklySteps.weeklyAvg >= 5000) score += 10;

    // Cardio (30 points max) - 3+ sessions/week, 150+ min/week
    if (weeklyCardio.totalSessions >= 3 && weeklyCardio.totalDuration >= 150 * 60) score += 30;
    else if (weeklyCardio.totalSessions >= 2) score += 20;
    else if (weeklyCardio.totalSessions >= 1) score += 10;

    // Nutrition (40 points max) - within 10% of targets, protein target hit
    if (weeklyNutrition) {
      const targetCalories = 2500; // Default, should come from settings
      const targetProtein = 180;
      const calorieDiff = Math.abs(weeklyNutrition.calories - targetCalories * 7) / (targetCalories * 7);
      const proteinRatio = weeklyNutrition.protein / (targetProtein * 7);

      if (calorieDiff <= 0.1) score += 20;
      else if (calorieDiff <= 0.2) score += 10;

      if (proteinRatio >= 1.0) score += 20;
      else if (proteinRatio >= 0.8) score += 10;
    }

    return Math.min(100, score);
  },

  // Helper: Generate weekly insights
  generateWeeklyInsights(
    weightChange: number,
    bodyFatChange: number,
    weeklySteps: { avgSteps: number; daysOverGoal: number; trend: string },
    weeklyCardio: { totalSessions: number; totalDuration: number; totalCalories: number },
    weeklyNutrition: { calories: number; protein: number } | null
  ): string[] {
    const insights: string[] = [];

    if (weightChange < -0.5) {
      insights.push(`Great progress! You lost ${Math.abs(weightChange).toFixed(1)}kg this week.`);
    } else if (weightChange > 0.5) {
      insights.push(`Weight increased by ${weightChange.toFixed(1)}kg. Consider reviewing nutrition and activity.`);
    } else {
      insights.push('Weight remained stable this week.');
    }

    if (bodyFatChange < -0.2) {
      insights.push(`Body fat decreased by ${Math.abs(bodyFatChange).toFixed(1)}% - excellent fat loss!`);
    } else if (bodyFatChange > 0.2) {
      insights.push(`Body fat increased by ${bodyFatChange.toFixed(1)}%. Ensure adequate protein and resistance training.`);
    }

    if (weeklySteps.avgSteps >= 10000) {
      insights.push(`Excellent step consistency: ${weeklySteps.avgSteps.toLocaleString()} avg daily steps.`);
    } else if (weeklySteps.avgSteps >= 7500) {
      insights.push(`Good activity level: ${weeklySteps.avgSteps.toLocaleString()} avg daily steps. Aim for 10k.`);
    } else {
      insights.push(`Low step count: ${weeklySteps.avgSteps.toLocaleString()} avg daily steps. Try to move more.`);
    }

    if (weeklyCardio.totalSessions >= 3) {
      insights.push(`Strong cardio week: ${weeklyCardio.totalSessions} sessions, ${Math.round(weeklyCardio.totalDuration / 60)} min total.`);
    } else if (weeklyCardio.totalSessions >= 1) {
      insights.push(`${weeklyCardio.totalSessions} cardio session${weeklyCardio.totalSessions > 1 ? 's' : ''} this week. Aim for 3+.`);
    } else {
      insights.push('No cardio sessions this week. Consider adding 2-3 sessions for fat loss.');
    }

    if (weeklyNutrition) {
      const targetProtein = 180 * 7;
      if (weeklyNutrition.protein >= targetProtein) {
        insights.push(`Protein target hit: ${weeklyNutrition.protein}g / ${targetProtein}g.`);
      } else {
        insights.push(`Protein below target: ${weeklyNutrition.protein}g / ${targetProtein}g. Prioritize protein for muscle retention.`);
      }
    }

    return insights;
  },
};