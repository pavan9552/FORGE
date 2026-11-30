import { ServiceError, validate, EXERCISE_CATEGORIES } from '@/lib/services/workout-routine';

const EQUIPMENT = ['barbell', 'dumbbell', 'machine', 'bodyweight', 'cable', 'kettlebell', 'band', 'other'] as const;

/**
 * Whitelisted exercise fields. `muscleGroup` accepts an array of strings or a
 * comma-separated string and is stored as a JSON array string.
 */
export function parseExerciseFields(body: Record<string, unknown>, opts: { partial: boolean }) {
  const out: {
    name?: string;
    category?: string;
    muscleGroup?: string;
    equipment?: string | null;
    instructions?: string | null;
    videoUrl?: string | null;
  } = {};

  if (body.name !== undefined || !opts.partial) out.name = validate.reqString(body.name, 'Name', 120);
  if (body.category !== undefined || !opts.partial) {
    out.category = validate.oneOf(
      typeof body.category === 'string' ? body.category.toLowerCase() : body.category,
      'Category',
      EXERCISE_CATEGORIES,
    );
  }
  if (body.muscleGroup !== undefined || !opts.partial) {
    let muscles: string[];
    if (Array.isArray(body.muscleGroup)) muscles = body.muscleGroup.map(String);
    else if (typeof body.muscleGroup === 'string') muscles = body.muscleGroup.split(',');
    else muscles = [];
    muscles = muscles.map(m => m.trim().toLowerCase()).filter(Boolean).slice(0, 20);
    if (muscles.length === 0 && out.category) muscles = [out.category];
    if (muscles.length === 0) throw new ServiceError('At least one muscle group is required', 400);
    out.muscleGroup = JSON.stringify(muscles);
  }
  if (body.equipment !== undefined) {
    out.equipment = body.equipment === null || body.equipment === ''
      ? null
      : validate.oneOf(String(body.equipment).toLowerCase(), 'Equipment', EQUIPMENT);
  }
  const instructions = validate.optString(body.instructions, 'Instructions', 5000);
  if (instructions !== undefined) out.instructions = instructions;
  const videoUrl = validate.optString(body.videoUrl, 'Video URL', 500);
  if (videoUrl !== undefined) {
    if (videoUrl && !/^https?:\/\//i.test(videoUrl)) throw new ServiceError('Video URL must start with http(s)://', 400);
    out.videoUrl = videoUrl || null;
  }
  return out;
}
