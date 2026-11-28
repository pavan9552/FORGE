/**
 * Plate Calculator & 1RM Estimator Utilities
 * For workout planning and strength tracking
 */

export interface Plate {
  weight: number;
  count: number;
}

export interface PlateCalculationResult {
  platesPerSide: Plate[];
  totalWeight: number;
  actualWeight: number;
  difference: number;
}

export interface OneRMResult {
  epley: number;
  brzycki: number;
  lander: number;
  lombardi: number;
  mayhew: number;
  oconnor: number;
  wathan: number;
  average: number;
  reps: number;
  weight: number;
}

/**
 * Standard Olympic plate weights (in kg)
 */
export const STANDARD_PLATES_KG = [25, 20, 15, 10, 5, 2.5, 1.25, 0.5];
export const STANDARD_PLATES_LBS = [45, 35, 25, 10, 5, 2.5, 1.25];

export const BARBELL_WEIGHT_KG = 20;
export const BARBELL_WEIGHT_LBS = 45;

/**
 * Calculate plates needed for a target weight
 * @param targetWeight - Target weight including barbell
 * @param barbellWeight - Weight of the barbell (default 20kg/45lbs)
 * @param availablePlates - Array of available plate weights
 * @returns PlateCalculationResult with plates per side
 */
export function calculatePlates(
  targetWeight: number,
  barbellWeight: number = BARBELL_WEIGHT_KG,
  availablePlates: number[] = STANDARD_PLATES_KG
): PlateCalculationResult {
  // Weight to load on each side
  const weightPerSide = (targetWeight - barbellWeight) / 2;

  if (weightPerSide <= 0) {
    return {
      platesPerSide: [],
      totalWeight: barbellWeight,
      actualWeight: barbellWeight,
      difference: targetWeight - barbellWeight,
    };
  }

  const platesPerSide: Plate[] = [];
  let remainingWeight = weightPerSide;

  // Greedy algorithm - use largest plates first
  for (const plateWeight of availablePlates) {
    if (remainingWeight <= 0) break;

    const count = Math.floor(remainingWeight / plateWeight);
    if (count > 0) {
      platesPerSide.push({ weight: plateWeight, count });
      remainingWeight -= count * plateWeight;
    }
  }

  const actualLoadedWeight = platesPerSide.reduce((sum, p) => sum + p.weight * p.count, 0) * 2;
  const actualTotalWeight = actualLoadedWeight + barbellWeight;

  return {
    platesPerSide,
    totalWeight: targetWeight,
    actualWeight: actualTotalWeight,
    difference: targetWeight - actualTotalWeight,
  };
}

/**
 * Calculate 1RM using multiple formulas
 * @param weight - Weight lifted
 * @param reps - Number of reps performed
 * @returns OneRMResult with estimates from multiple formulas
 */
export function calculateOneRM(weight: number, reps: number): OneRMResult {
  if (reps <= 1) {
    return {
      epley: weight,
      brzycki: weight,
      lander: weight,
      lombardi: weight,
      mayhew: weight,
      oconnor: weight,
      wathan: weight,
      average: weight,
      reps,
      weight,
    };
  }

  // Epley: 1RM = weight * (1 + reps/30)
  const epley = weight * (1 + reps / 30);

  // Brzycki: 1RM = weight * 36 / (37 - reps)
  const brzycki = (weight * 36) / (37 - reps);

  // Lander: 1RM = weight * (100 / (101.3 - 2.67 * reps))
  const lander = (weight * 100) / (101.3 - 2.67 * reps);

  // Lombardi: 1RM = weight * reps^0.1
  const lombardi = weight * Math.pow(reps, 0.1);

  // Mayhew: 1RM = (100 * weight) / (52.2 + 41.9 * e^(-0.055 * reps))
  const mayhew = (100 * weight) / (52.2 + 41.9 * Math.exp(-0.055 * reps));

  // O'Connor: 1RM = weight * (1 + 0.025 * reps)
  const oconnor = weight * (1 + 0.025 * reps);

  // Wathan: 1RM = (100 * weight) / (48.8 + 53.8 * e^(-0.075 * reps))
  const wathan = (100 * weight) / (48.8 + 53.8 * Math.exp(-0.075 * reps));

  const estimates = [epley, brzycki, lander, lombardi, mayhew, oconnor, wathan];
  const average = estimates.reduce((sum, val) => sum + val, 0) / estimates.length;

  return {
    epley: Math.round(epley * 10) / 10,
    brzycki: Math.round(brzycki * 10) / 10,
    lander: Math.round(lander * 10) / 10,
    lombardi: Math.round(lombardi * 10) / 10,
    mayhew: Math.round(mayhew * 10) / 10,
    oconnor: Math.round(oconnor * 10) / 10,
    wathan: Math.round(wathan * 10) / 10,
    average: Math.round(average * 10) / 10,
    reps,
    weight,
  };
}

/**
 * Calculate training percentages from 1RM
 * @param oneRM - 1RM value
 * @returns Object with percentages for common training zones
 */
export function calculateTrainingPercentages(oneRM: number) {
  return {
    warmup: {
      p50: Math.round(oneRM * 0.5 * 2) / 2,
      p55: Math.round(oneRM * 0.55 * 2) / 2,
      p60: Math.round(oneRM * 0.6 * 2) / 2,
    },
    strength: {
      p65: Math.round(oneRM * 0.65 * 2) / 2,
      p70: Math.round(oneRM * 0.7 * 2) / 2,
      p75: Math.round(oneRM * 0.75 * 2) / 2,
      p80: Math.round(oneRM * 0.8 * 2) / 2,
    },
    power: {
      p85: Math.round(oneRM * 0.85 * 2) / 2,
      p90: Math.round(oneRM * 0.9 * 2) / 2,
      p95: Math.round(oneRM * 0.95 * 2) / 2,
    },
    max: {
      p100: Math.round(oneRM * 2) / 2,
    },
  };
}

/**
 * Get RPE-based weight adjustments
 * @param oneRM - 1RM value
 * @param targetRPE - Target RPE (6-10)
 * @param reps - Target reps
 * @returns Estimated weight for target RPE and reps
 */
export function calculateRPEWeight(oneRM: number, targetRPE: number, reps: number): number {
  // RPE to %1RM mapping (approximate)
  const rpeToPercent: Record<number, number> = {
    10: 1.0,
    9.5: 0.96,
    9: 0.93,
    8.5: 0.9,
    8: 0.87,
    7.5: 0.84,
    7: 0.81,
    6.5: 0.78,
    6: 0.75,
  };

  const percent = rpeToPercent[targetRPE] || rpeToPercent[8];
  const baseWeight = oneRM * percent;

  // Adjust for reps using Epley formula inverse
  // weight = 1RM / (1 + reps/30)
  const adjustedWeight = baseWeight / (1 + reps / 30);

  return Math.round(adjustedWeight * 2) / 2;
}

/**
 * Format plate display for UI
 */
export function formatPlates(plates: Plate[], unit: 'kg' | 'lbs' = 'kg'): string {
  if (plates.length === 0) return `Bar only (${unit})`;

  return plates
    .map((p) => `${p.count}×${p.weight}${unit}`)
    .join(' + ');
}

/**
 * Get all possible weight combinations for a given barbell and plate set
 * Useful for finding closest achievable weight
 */
export function getAchievableWeights(
  barbellWeight: number = BARBELL_WEIGHT_KG,
  availablePlates: number[] = STANDARD_PLATES_KG,
  maxPlatesPerSide: number = 6
): number[] {
  const weights = new Set<number>();
  weights.add(barbellWeight);

  // Generate all combinations (simplified - just using greedy combinations)
  // For a full combination generator, this would be more complex
  for (let i = 0; i <= maxPlatesPerSide; i++) {
    for (let j = 0; j <= maxPlatesPerSide; j++) {
      for (let k = 0; k <= maxPlatesPerSide; k++) {
        const combo = [i, j, k];
        if (combo.every((c, idx) => c === 0 || availablePlates[idx] !== undefined)) {
          let sideWeight = 0;
          combo.forEach((count, idx) => {
            if (availablePlates[idx] !== undefined) {
              sideWeight += count * availablePlates[idx];
            }
          });
          weights.add(barbellWeight + sideWeight * 2);
        }
      }
    }
  }

  return Array.from(weights).sort((a, b) => a - b);
}

/**
 * Find closest achievable weight to target
 */
export function findClosestWeight(
  targetWeight: number,
  barbellWeight: number = BARBELL_WEIGHT_KG,
  availablePlates: number[] = STANDARD_PLATES_KG
): { weight: number; difference: number; plates: Plate[] } {
  const result = calculatePlates(targetWeight, barbellWeight, availablePlates);
  return {
    weight: result.actualWeight,
    difference: result.difference,
    plates: result.platesPerSide,
  };
}