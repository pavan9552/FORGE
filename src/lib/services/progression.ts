import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';

export interface ProgressionConfig {
  targetRepMin: number;
  targetRepMax: number;
  weightIncrement: number; // kg
  targetRIR: number; // 1-3
  workingSets: number;
  consistencyThreshold: number; // 0-1, how many sets must hit target
  minSessionsForProgression: number;
  maxWeightJumpPercent: number; // e.g., 0.05 = 5%
}

export interface ExerciseProgressionInput {
  exerciseId: string;
  profileId: string;
  config?: Partial<ProgressionConfig>;
  lookbackSessions?: number;
}

export interface SetPerformance {
  setNumber: number;
  weight: number;
  reps: number;
  rir?: number | null;
  rpe?: number | null;
  completed: boolean;
  isWarmup: boolean;
}

export interface SessionPerformance {
  date: Date;
  sessionId: string;
  routineId?: string | null;
  sets: SetPerformance[];
}

export interface ProgressionAnalysis {
  exerciseId: string;
  exerciseName: string;
  currentWeight: number;
  currentReps: number;
  targetRepMin: number;
  targetRepMax: number;
  targetRIR: number;
  workingSets: number;
  recentSessions: SessionPerformance[];
  avgRepsLastSession: number;
  avgRIRLastSession: number | null;
  avgRPELastSession: number | null;
  consistencyScore: number; // 0-1
  trend: 'improving' | 'stable' | 'declining';
  recommendation: ProgressionRecommendation;
}

export interface ProgressionRecommendation {
  action: 'increase_weight' | 'increase_reps' | 'maintain' | 'deload' | 'reduce_volume';
  recommendedWeight: number;
  recommendedReps: number;
  recommendedSets: number;
  reason: string;
  confidence: number; // 0-1
  previousPerformance: {
    weight: number;
    reps: number;
    rir: number | null;
    rpe: number | null;
    date: Date;
  } | null;
  progressionStatus: 'needs_more_reps' | 'ready_for_weight' | 'progressing_well' | 'stalled' | 'regressing';
}

const DEFAULT_CONFIG: ProgressionConfig = {
  targetRepMin: 8,
  targetRepMax: 12,
  weightIncrement: 2.5, // kg
  targetRIR: 2,
  workingSets: 3,
  consistencyThreshold: 0.67, // 2 out of 3 sets
  minSessionsForProgression: 2,
  maxWeightJumpPercent: 0.05, // 5%
};

function parseRepRange(repString: string): { min: number; max: number } {
  if (repString.includes('-')) {
    const [min, max] = repString.split('-').map(s => parseInt(s.trim(), 10));
    return { min: min || 8, max: max || 12 };
  }
  if (repString.includes(',')) {
    const reps = repString.split(',').map(s => parseInt(s.trim(), 10)).filter(n => !isNaN(n));
    if (reps.length > 0) {
      return { min: Math.min(...reps), max: Math.max(...reps) };
    }
  }
  const single = parseInt(repString, 10);
  if (!isNaN(single)) {
    return { min: single, max: single };
  }
  return { min: 8, max: 12 };
}

function calculateConsistencyScore(sets: SetPerformance[], targetMin: number, targetMax: number, targetRIR: number): number {
  const workingSets = sets.filter(s => !s.isWarmup && s.completed);
  if (workingSets.length === 0) return 0;

  const hittingTarget = workingSets.filter(s =>
    s.reps >= targetMin && s.reps <= targetMax &&
    (s.rir === null || s.rir === undefined || s.rir <= targetRIR + 1) // Allow 1 RIR tolerance
  ).length;

  return hittingTarget / workingSets.length;
}

function calculateTrend(sessions: SessionPerformance[]): 'improving' | 'stable' | 'declining' {
  if (sessions.length < 2) return 'stable';

  const recent = sessions.slice(0, 3);
  const older = sessions.slice(3, 6);

  if (older.length === 0) return 'stable';

  const recentAvgVolume = recent.reduce((sum, s) => {
    const vol = s.sets.filter(x => !x.isWarmup && x.completed).reduce((v, set) => v + set.weight * set.reps, 0);
    return sum + vol;
  }, 0) / recent.length;

  const olderAvgVolume = older.reduce((sum, s) => {
    const vol = s.sets.filter(x => !x.isWarmup && x.completed).reduce((v, set) => v + set.weight * set.reps, 0);
    return sum + vol;
  }, 0) / older.length;

  if (olderAvgVolume <= 0) {
    return recentAvgVolume > 0 ? 'improving' : 'stable';
  }

  const change = (recentAvgVolume - olderAvgVolume) / olderAvgVolume;

  if (change > 0.03) return 'improving';
  if (change < -0.05) return 'declining';
  return 'stable';
}

function getLastCompletedSession(sessions: SessionPerformance[]): SessionPerformance | null {
  return sessions.find(s => s.sets.some(set => set.completed && !set.isWarmup)) || null;
}

function getAvgLastSession(sessions: SessionPerformance[]): { avgReps: number; avgRIR: number | null; avgRPE: number | null } | null {
  const last = getLastCompletedSession(sessions);
  if (!last) return null;

  const workingSets = last.sets.filter(s => s.completed && !s.isWarmup);
  if (workingSets.length === 0) return null;

  const avgReps = workingSets.reduce((sum, s) => sum + s.reps, 0) / workingSets.length;
  const rirSets = workingSets.filter(s => s.rir !== null);
  const rpeSets = workingSets.filter(s => s.rpe !== null);

  return {
    avgReps,
    avgRIR: rirSets.length > 0 ? rirSets.reduce((sum, s) => sum + (s.rir || 0), 0) / rirSets.length : null,
    avgRPE: rpeSets.length > 0 ? rpeSets.reduce((sum, s) => sum + (s.rpe || 0), 0) / rpeSets.length : null,
  };
}

export async function analyzeProgression(input: ExerciseProgressionInput): Promise<ProgressionAnalysis> {
  const { exerciseId, profileId, config: userConfig, lookbackSessions = 10 } = input;
  const config = { ...DEFAULT_CONFIG, ...userConfig };

  const exercise = await prisma.exercise.findUnique({
    where: { id: exerciseId },
  });

  if (!exercise) {
    throw new Error('Exercise not found');
  }

  const exerciseConfig = await prisma.exerciseConfig.findUnique({
    where: { profileId_exerciseId: { profileId, exerciseId } },
  });

  // Most recently edited routine that contains this exercise defines the targets.
  const routineExercise = await prisma.workoutRoutineExercise.findFirst({
    where: { exerciseId, routine: { profileId } },
    orderBy: { routine: { updatedAt: 'desc' } },
  });

  let targetRepMin = config.targetRepMin;
  let targetRepMax = config.targetRepMax;
  let workingSets = config.workingSets;

  if (routineExercise) {
    const parsed = parseRepRange(routineExercise.reps);
    targetRepMin = parsed.min;
    targetRepMax = parsed.max;
    workingSets = routineExercise.sets;
  } else if (exerciseConfig) {
    const parsed = parseRepRange(exerciseConfig.defaultReps);
    targetRepMin = parsed.min;
    targetRepMax = parsed.max;
    workingSets = exerciseConfig.defaultSets;
  }

  const sessions = await prisma.workoutSession.findMany({
    where: {
      profileId,
      OR: [{ completed: true }, { status: 'completed' }],
      exercises: {
        some: { exerciseId },
      },
    },
    orderBy: { date: 'desc' },
    take: lookbackSessions,
    include: {
      exercises: {
        where: { exerciseId },
        include: {
          sets: {
            orderBy: { setNumber: 'asc' },
          },
        },
      },
      routine: { select: { id: true } },
    },
  });

  const sessionPerformances: SessionPerformance[] = sessions.map(session => {
    const sessionExercise = session.exercises[0];
    return {
      date: session.date,
      sessionId: session.id,
      routineId: session.routineId,
      sets: sessionExercise?.sets.map(set => ({
        setNumber: set.setNumber,
        weight: set.weight,
        reps: set.reps,
        rir: set.rir,
        rpe: set.rpe,
        completed: set.completed,
        isWarmup: set.isWarmup,
      })) || [],
    };
  });

  const lastSession = getLastCompletedSession(sessionPerformances);
  const avgLast = getAvgLastSession(sessionPerformances);

  const currentWeight = lastSession
    ? lastSession.sets.filter(s => s.completed && !s.isWarmup).reduce((sum, s) => sum + s.weight, 0) /
      Math.max(1, lastSession.sets.filter(s => s.completed && !s.isWarmup).length)
    : (exerciseConfig?.defaultWeight || 0);

  const currentReps = avgLast?.avgReps || targetRepMin;

  const consistencyScore = lastSession
    ? calculateConsistencyScore(
        lastSession.sets.filter(s => s.completed && !s.isWarmup),
        targetRepMin,
        targetRepMax,
        config.targetRIR
      )
    : 0;

  const trend = calculateTrend(sessionPerformances);

  const recommendation = generateRecommendation({
    currentWeight,
    currentReps,
    targetRepMin,
    targetRepMax,
    targetRIR: config.targetRIR,
    workingSets,
    consistencyScore,
    trend,
    lastSession,
    avgLast,
    config,
    sessionHistory: sessionPerformances,
    minIncrement: minimumIncrementFor(exercise.equipment),
  });

  return {
    exerciseId,
    exerciseName: exercise.name,
    currentWeight: Math.round(currentWeight * 10) / 10,
    currentReps: Math.round(currentReps * 10) / 10,
    targetRepMin,
    targetRepMax,
    targetRIR: config.targetRIR,
    workingSets,
    recentSessions: sessionPerformances.slice(0, 5),
    avgRepsLastSession: avgLast?.avgReps || 0,
    avgRIRLastSession: avgLast?.avgRIR ?? null,
    avgRPELastSession: avgLast?.avgRPE ?? null,
    consistencyScore: Math.round(consistencyScore * 100) / 100,
    trend,
    recommendation,
  };
}

interface RecommendationInput {
  currentWeight: number;
  currentReps: number;
  targetRepMin: number;
  targetRepMax: number;
  targetRIR: number;
  workingSets: number;
  consistencyScore: number;
  trend: 'improving' | 'stable' | 'declining';
  lastSession: SessionPerformance | null;
  avgLast: { avgReps: number; avgRIR: number | null; avgRPE: number | null } | null;
  config: ProgressionConfig;
  sessionHistory: SessionPerformance[];
  /** Smallest practical load jump for this equipment (kg). */
  minIncrement?: number;
}

/** Smallest sensible weight jump: dumbbells move in ~1 kg steps, everything else 2.5 kg. */
export function minimumIncrementFor(equipment: string | null | undefined): number {
  return equipment?.toLowerCase() === 'dumbbell' ? 1 : 2.5;
}

function generateRecommendation(input: RecommendationInput): ProgressionRecommendation {
  const {
    currentWeight,
    currentReps,
    targetRepMin,
    targetRepMax,
    targetRIR,
    workingSets,
    consistencyScore,
    trend,
    lastSession,
    avgLast,
    config,
    sessionHistory,
  } = input;
  const minIncrement = input.minIncrement ?? config.weightIncrement;

  if (!lastSession) {
    return {
      action: 'maintain',
      recommendedWeight: currentWeight,
      recommendedReps: targetRepMin,
      recommendedSets: workingSets,
      reason: 'No previous workout data. Start with a weight you can do for the target rep range.',
      confidence: 0.3,
      previousPerformance: null,
      progressionStatus: 'needs_more_reps',
    };
  }

  const lastWorkingSets = lastSession.sets.filter(s => s.completed && !s.isWarmup);
  const lastWeight = lastWorkingSets.length > 0
    ? lastWorkingSets.reduce((sum, s) => sum + s.weight, 0) / lastWorkingSets.length
    : currentWeight;

  const lastAvgRIR = avgLast?.avgRIR ?? null;
  const lastAvgRPE = avgLast?.avgRPE ?? null;

  const atUpperEnd = currentReps >= targetRepMax * 0.9;
  const atLowerEnd = currentReps <= targetRepMin * 1.1;
  const inTargetRange = currentReps >= targetRepMin && currentReps <= targetRepMax;
  const goodRIR = lastAvgRIR !== null && lastAvgRIR <= targetRIR;
  const consistentEnough = consistencyScore >= config.consistencyThreshold;

  // Cap the jump at a percentage of the current load, but never below the
  // smallest practical increment (otherwise 0 kg / light loads never progress).
  const maxIncrement = Math.max(minIncrement, lastWeight * config.maxWeightJumpPercent);
  const weightIncrement = Math.max(minIncrement, Math.min(config.weightIncrement, maxIncrement));

  let recommendedWeight = lastWeight;
  let recommendedReps = targetRepMin;
  let action: ProgressionRecommendation['action'] = 'maintain';
  let reason = '';
  let confidence = 0.7;
  let progressionStatus: ProgressionRecommendation['progressionStatus'] = 'progressing_well';

  if (trend === 'declining') {
    if (lastAvgRPE !== null && lastAvgRPE > 9) {
      action = 'deload';
      recommendedWeight = Math.max(0, lastWeight * 0.9);
      reason = `Performance declining with high RPE (${lastAvgRPE.toFixed(1)}). Recommend deload to recover.`;
      confidence = 0.85;
      progressionStatus = 'regressing';
    } else {
      action = 'maintain';
      reason = 'Performance declining. Maintain current weight until trend improves.';
      confidence = 0.7;
      progressionStatus = 'regressing';
    }
  } else if (!inTargetRange && currentReps < targetRepMin) {
    action = 'increase_reps';
    recommendedReps = Math.min(targetRepMin, currentReps + 1);
    reason = `Reps (${currentReps.toFixed(1)}) below target range (${targetRepMin}-${targetRepMax}). Focus on adding reps first.`;
    confidence = 0.8;
    progressionStatus = 'needs_more_reps';
  } else if (inTargetRange && !atUpperEnd && !goodRIR) {
    action = 'increase_reps';
    recommendedReps = Math.min(targetRepMax, currentReps + 1);
    const rirInfo = lastAvgRIR !== null ? ` (RIR: ${lastAvgRIR.toFixed(1)})` : '';
    reason = `In target range but RIR${rirInfo} > ${targetRIR}. Push for more reps before adding weight.`;
    confidence = 0.75;
    progressionStatus = 'needs_more_reps';
  } else if (atUpperEnd && goodRIR && consistentEnough && sessionHistory.length >= config.minSessionsForProgression) {
    action = 'increase_weight';
    recommendedWeight = roundWeight(lastWeight + weightIncrement);
    recommendedReps = targetRepMin;
    reason = `Consistently hitting ${targetRepMax} reps with RIR ≤ ${targetRIR} (${Math.round(consistencyScore * 100)}% consistency). Ready for weight increase.`;
    confidence = 0.85;
    progressionStatus = 'ready_for_weight';
  } else if (atUpperEnd && goodRIR && !consistentEnough) {
    action = 'increase_reps';
    recommendedReps = Math.min(targetRepMax, currentReps + 1);
    reason = `Hit upper rep range with good RIR but not consistent enough (${Math.round(consistencyScore * 100)}% vs ${Math.round(config.consistencyThreshold * 100)}% needed). Solidify performance first.`;
    confidence = 0.7;
    progressionStatus = 'needs_more_reps';
  } else if (inTargetRange && goodRIR && consistentEnough && !atUpperEnd) {
    action = 'increase_reps';
    recommendedReps = Math.min(targetRepMax, currentReps + 1);
    reason = `Good form and RIR. Push for top of rep range (${targetRepMax}) before adding weight.`;
    confidence = 0.75;
    progressionStatus = 'progressing_well';
  } else if (!goodRIR && lastAvgRIR !== null && lastAvgRIR > targetRIR + 1) {
    action = 'maintain';
    recommendedReps = Math.max(targetRepMin, currentReps - 1);
    reason = `RIR (${lastAvgRIR.toFixed(1)}) too high. Stay at current weight, focus on quality reps.`;
    confidence = 0.7;
    progressionStatus = 'stalled';
  } else {
    action = 'maintain';
    reason = 'Maintain current progression. Continue building consistency.';
    confidence = 0.6;
    progressionStatus = 'progressing_well';
  }

  const maxAllowed = Math.max(lastWeight * (1 + config.maxWeightJumpPercent), lastWeight + minIncrement);
  if (action === 'increase_weight' && recommendedWeight > maxAllowed + 0.01) {
    recommendedWeight = roundWeight(maxAllowed);
    reason += ` Limited to ${(config.maxWeightJumpPercent * 100).toFixed(0)}% max jump.`;
  }

  const previousPerformance = lastWorkingSets.length > 0 ? {
    weight: lastWeight,
    reps: Math.round(currentReps),
    rir: lastAvgRIR ?? null,
    rpe: lastAvgRPE ?? null,
    date: lastSession.date,
  } : null;

  return {
    action,
    recommendedWeight: Math.round(recommendedWeight * 10) / 10,
    recommendedReps: Math.round(recommendedReps),
    recommendedSets: workingSets,
    reason,
    confidence: Math.round(confidence * 100) / 100,
    previousPerformance,
    progressionStatus,
  };
}

function roundWeight(weight: number): number {
  return Math.round(weight / 1.25) * 1.25;
}

export async function getAllExerciseProgressions(
  profileId: string,
  options?: {
    exerciseIds?: string[];
    lookbackSessions?: number;
  }
): Promise<ProgressionAnalysis[]> {
  const where: Prisma.ExerciseWhereInput = {
    OR: [
      { profileId: null },
      { profileId },
    ],
    ...(options?.exerciseIds ? { id: { in: options.exerciseIds } } : {}),
  };

  const exercises = await prisma.exercise.findMany({
    where,
    orderBy: [{ isCustom: 'asc' }, { name: 'asc' }],
  });

  const analyses = await Promise.all(
    exercises.map(ex => analyzeProgression({
      exerciseId: ex.id,
      profileId,
      lookbackSessions: options?.lookbackSessions ?? 10,
    }))
  );

  return analyses.sort((a, b) => {
    const priority: Record<string, number> = {
      'ready_for_weight': 0,
      'needs_more_reps': 1,
      'progressing_well': 2,
      'stalled': 3,
      'regressing': 4,
    };
    return (priority[a.recommendation.progressionStatus] ?? 99) - (priority[b.recommendation.progressionStatus] ?? 99);
  });
}