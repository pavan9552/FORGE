import { prisma } from '@/lib/prisma';
import { ServiceError, validate } from '@/lib/services/workout-routine';

/** Whitelisted scalar fields of the legacy Workout model. */
export function parseWorkoutFields(body: Record<string, unknown>) {
  const out: {
    name?: string;
    description?: string | null;
    date?: Date;
    duration?: number | null;
    volume?: number | null;
    rpe?: number | null;
    notes?: string | null;
    completed?: boolean;
  } = {};
  if (body.name !== undefined) out.name = validate.reqString(body.name, 'Name', 120);
  const description = validate.optString(body.description, 'Description', 2000);
  if (description !== undefined) out.description = description;
  const date = validate.optDate(body.date, 'date');
  if (date) out.date = date;
  const duration = validate.num(body.duration, 'Duration', { min: 0, max: 1440, integer: true, nullable: true });
  if (duration !== undefined) out.duration = duration;
  const volume = validate.num(body.volume, 'Volume', { min: 0, max: 1e7, nullable: true });
  if (volume !== undefined) out.volume = volume;
  const rpe = validate.num(body.rpe, 'RPE', { min: 1, max: 10, nullable: true });
  if (rpe !== undefined) out.rpe = rpe;
  const notes = validate.optString(body.notes, 'Notes', 5000);
  if (notes !== undefined) out.notes = notes;
  const completed = validate.optBool(body.completed, 'completed');
  if (completed !== undefined) out.completed = completed;
  return out;
}

/** Whitelisted, validated WorkoutExercise rows (order = array position). */
export async function parseWorkoutExercises(value: unknown, profileId: string) {
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || value.length > 50) {
    throw new ServiceError('exercises must be an array of at most 50 items', 400);
  }
  const rows = value.map((raw, i) => {
    const ex = (raw ?? {}) as Record<string, unknown>;
    const n = 'exercise #' + (i + 1);
    return {
      order: i + 1,
      exerciseId: validate.id(ex.exerciseId, 'exerciseId for ' + n),
      sets: validate.num(ex.sets, 'Sets for ' + n, { min: 1, max: 50, integer: true }) ?? 1,
      reps: validate.num(ex.reps, 'Reps for ' + n, { min: 0, max: 1000, integer: true }) ?? 0,
      weight: validate.num(ex.weight, 'Weight for ' + n, { min: 0, max: 2000 }) ?? 0,
      restTime: validate.num(ex.restTime, 'Rest for ' + n, { min: 0, max: 1800, integer: true, nullable: true }) ?? null,
      rir: validate.num(ex.rir, 'RIR for ' + n, { min: 0, max: 10, integer: true, nullable: true }) ?? null,
      rpe: validate.num(ex.rpe, 'RPE for ' + n, { min: 1, max: 10, nullable: true }) ?? null,
      notes: validate.optString(ex.notes, 'Notes for ' + n, 1000) ?? null,
    };
  });
  const ids = [...new Set(rows.map(r => r.exerciseId))];
  const visible = await prisma.exercise.count({
    where: { id: { in: ids }, OR: [{ profileId: null }, { profileId }] },
  });
  if (visible !== ids.length) throw new ServiceError('One or more exercises were not found', 400);
  return rows;
}
