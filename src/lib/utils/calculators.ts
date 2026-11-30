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

export type OneRMFormula = 'epley' | 'brzycki' | 'lander' | 'lombardi' | 'mayhew' | 'oconnor' | 'wathan';

export interface OneRMResult {
  epley: number;
  /** null when reps are outside the formula's valid range */
  brzycki: number | null;
  lander: number | null;
  lombardi: number;
  mayhew: number;
  oconnor: number;
  wathan: number;
  /** Mean of the formulas that are valid for this rep count */
  average: number;
  reps: number;
  weight: number;
  /** Formulas excluded because the rep count is outside their valid range */
  excluded: OneRMFormula[];
  /** false when reps > ONE_RM_RELIABLE_REPS (estimates get much less accurate) */
  reliable: boolean;
}

/** Rep-based 1RM formulas are validated for low reps; accuracy drops sharply beyond ~10-12. */
export const ONE_RM_RELIABLE_REPS = 10;
/** Brzycki and Lander diverge (and eventually divide by ~0) at high reps; exclude them above this. */
export const ONE_RM_BRZYCKI_LANDER_MAX_REPS = 12;
/** Hard upper limit accepted by the estimator. */
export const ONE_RM_MAX_REPS = 15;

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
  let remainingWeight = weightPerSide + 1e-9; // tolerate float error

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
  // Round away floating-point noise from fractional plates (e.g. 1.25, 0.5).
  const actualTotalWeight = Math.round((actualLoadedWeight + barbellWeight) * 1000) / 1000;

  return {
    platesPerSide,
    totalWeight: targetWeight,
    actualWeight: actualTotalWeight,
    difference: Math.round((targetWeight - actualTotalWeight) * 1000) / 1000,
  };
}

/**
 * Calculate 1RM using multiple formulas
 * @param weight - Weight lifted
 * @param reps - Number of reps performed
 * @returns OneRMResult with estimates from multiple formulas
 */
export function calculateOneRM(weight: number, reps: number): OneRMResult {
  const r = Math.max(1, Math.min(ONE_RM_MAX_REPS, Math.round(reps)));
  const round1 = (n: number) => Math.round(n * 10) / 10;

  if (r === 1) {
    return {
      epley: weight, brzycki: weight, lander: weight, lombardi: weight, mayhew: weight, oconnor: weight, wathan: weight,
      average: weight, reps: r, weight, excluded: [], reliable: true,
    };
  }

  // Epley: 1RM = weight * (1 + reps/30)
  const epley = weight * (1 + r / 30);
  // Brzycki: 1RM = weight * 36 / (37 - reps)   (valid for low reps only)
  const brzycki = r <= ONE_RM_BRZYCKI_LANDER_MAX_REPS ? (weight * 36) / (37 - r) : null;
  // Lander: 1RM = weight * 100 / (101.3 - 2.67123 * reps)   (valid for low reps only)
  const lander = r <= ONE_RM_BRZYCKI_LANDER_MAX_REPS ? (weight * 100) / (101.3 - 2.67123 * r) : null;
  // Lombardi: 1RM = weight * reps^0.1
  const lombardi = weight * Math.pow(r, 0.1);
  // Mayhew: 1RM = (100 * weight) / (52.2 + 41.9 * e^(-0.055 * reps))
  const mayhew = (100 * weight) / (52.2 + 41.9 * Math.exp(-0.055 * r));
  // O'Connor: 1RM = weight * (1 + 0.025 * reps)
  const oconnor = weight * (1 + 0.025 * r);
  // Wathan: 1RM = (100 * weight) / (48.8 + 53.8 * e^(-0.075 * reps))
  const wathan = (100 * weight) / (48.8 + 53.8 * Math.exp(-0.075 * r));

  const valid = [epley, brzycki, lander, lombardi, mayhew, oconnor, wathan].filter((v): v is number => v !== null);
  const average = valid.reduce((sum, val) => sum + val, 0) / valid.length;
  const excluded: OneRMFormula[] = brzycki === null ? ['brzycki', 'lander'] : [];

  return {
    epley: round1(epley),
    brzycki: brzycki === null ? null : round1(brzycki),
    lander: lander === null ? null : round1(lander),
    lombardi: round1(lombardi),
    mayhew: round1(mayhew),
    oconnor: round1(oconnor),
    wathan: round1(wathan),
    average: round1(average),
    reps: r,
    weight,
    excluded,
    reliable: r <= ONE_RM_RELIABLE_REPS,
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
 * Weight for a target RPE and rep count, from a 1RM.
 *
 * Uses reps-in-reserve: a set of `reps` at RPE `rpe` is treated as an all-out set of
 * `reps + (10 - rpe)` reps, then Epley is inverted: weight = 1RM / (1 + effectiveReps / 30).
 * (Single discount — the RPE is not applied a second time as a %1RM factor.)
 *
 * @param oneRM - 1RM value
 * @param targetRPE - Target RPE (5-10, half steps allowed)
 * @param reps - Target reps (>= 1)
 * @returns Weight rounded to 0.5
 */
export function calculateRPEWeight(oneRM: number, targetRPE: number, reps: number): number {
  const rpe = Math.max(5, Math.min(10, targetRPE));
  const effectiveReps = Math.max(1, Math.round(reps)) + (10 - rpe);
  // A true single at RPE 10 is the 1RM itself.
  const weight = effectiveReps <= 1 ? oneRM : oneRM / (1 + effectiveReps / 30);
  return Math.round(weight * 2) / 2;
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