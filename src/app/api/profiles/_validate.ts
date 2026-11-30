/**
 * Shared whitelist + validation for Profile writes (POST /api/profiles, PUT /api/profiles/[id]).
 *
 * - Only whitelisted fields are copied.
 * - `undefined` means "leave unchanged"; `null` (or '') clears a nullable field.
 * - `isActive` is NOT writable: it is derived from User.activeProfileId (see switch route).
 */

export const ACTIVITY_LEVELS = ['sedentary', 'light', 'moderate', 'very_active', 'extra_active'] as const;
export const FITNESS_GOALS = ['muscle_gain', 'fat_loss', 'maintenance', 'strength', 'endurance'] as const;
export const FITNESS_LEVELS = ['beginner', 'intermediate', 'advanced'] as const;
export const GENDERS = ['male', 'female', 'other'] as const;

type NumSpec = { min: number; max: number; int?: boolean };

const NUMBER_FIELDS: Record<string, NumSpec> = {
  age: { min: 1, max: 120, int: true },
  height: { min: 50, max: 300 },
  weight: { min: 20, max: 500 },
  targetCalories: { min: 0, max: 20000, int: true },
  targetProtein: { min: 0, max: 2000 },
  targetCarbs: { min: 0, max: 3000 },
  targetFat: { min: 0, max: 1000 },
  targetFiber: { min: 0, max: 500 },
  targetSteps: { min: 0, max: 200000, int: true },
  targetWater: { min: 0, max: 20 },
  targetSleep: { min: 0, max: 24 },
};

const ENUM_FIELDS: Record<string, readonly string[]> = {
  activityLevel: ACTIVITY_LEVELS,
  fitnessGoal: FITNESS_GOALS,
  fitnessLevel: FITNESS_LEVELS,
  gender: GENDERS,
};

export type ProfileWriteData = Record<string, string | number | null>;

export function validateProfileInput(
  body: unknown,
  { requireName }: { requireName: boolean }
): { data: ProfileWriteData; errors: string[] } {
  const errors: string[] = [];
  const data: ProfileWriteData = {};

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { data, errors: ['Request body must be a JSON object'] };
  }
  const input = body as Record<string, unknown>;

  // name
  if (input.name !== undefined) {
    if (typeof input.name !== 'string' || input.name.trim().length === 0) {
      errors.push('name must be a non-empty string');
    } else if (input.name.trim().length > 50) {
      errors.push('name must be at most 50 characters');
    } else {
      data.name = input.name.trim();
    }
  } else if (requireName) {
    errors.push('name is required');
  }

  // avatar
  if (input.avatar !== undefined) {
    if (input.avatar === null || input.avatar === '') data.avatar = null;
    else if (typeof input.avatar !== 'string' || input.avatar.length > 16) errors.push('avatar must be a short string (emoji)');
    else data.avatar = input.avatar;
  }

  // numbers
  for (const [key, spec] of Object.entries(NUMBER_FIELDS)) {
    const raw = input[key];
    if (raw === undefined) continue;
    if (raw === null || raw === '') {
      data[key] = null;
      continue;
    }
    const n = typeof raw === 'number' ? raw : typeof raw === 'string' ? Number(raw) : NaN;
    if (!Number.isFinite(n)) {
      errors.push(`${key} must be a number`);
      continue;
    }
    if (n < spec.min || n > spec.max) {
      errors.push(`${key} must be between ${spec.min} and ${spec.max}`);
      continue;
    }
    data[key] = spec.int ? Math.round(n) : n;
  }

  // enums
  for (const [key, allowed] of Object.entries(ENUM_FIELDS)) {
    const raw = input[key];
    if (raw === undefined) continue;
    if (raw === null || raw === '') {
      data[key] = null;
      continue;
    }
    if (typeof raw !== 'string' || !allowed.includes(raw)) {
      errors.push(`${key} must be one of: ${allowed.join(', ')}`);
      continue;
    }
    data[key] = raw;
  }

  // sortOrder
  if (input.sortOrder !== undefined) {
    const n = Number(input.sortOrder);
    if (!Number.isInteger(n) || n < 0 || n > 1000) errors.push('sortOrder must be an integer 0-1000');
    else data.sortOrder = n;
  }

  return { data, errors };
}
