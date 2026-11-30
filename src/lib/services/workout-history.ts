/**
 * Unified workout history across the current (WorkoutSession) and legacy (Workout) tables.
 *
 * - Sessions: included when finished (completed = true OR status = 'completed').
 * - Legacy workouts: included when completed = true.
 * - volumeKg: stored volume, else sum(weight * reps) over completed, non-warmup sets
 *   (legacy: sets * reps * weight over exercises). null when nothing to compute from.
 *
 * Signature is relied on by dashboard, analytics and chat — keep it stable.
 */
import { prisma } from '@/lib/prisma';

export interface WorkoutHistoryEntry {
  id: string;
  source: 'session' | 'legacy';
  name: string;
  /** ISO timestamp */
  date: string;
  durationMin: number | null;
  volumeKg: number | null;
  exerciseCount: number;
  setCount: number;
}

export interface WorkoutHistoryOptions {
  start?: Date;
  end?: Date;
  limit?: number;
}

function durationFromTimes(start: Date | null, end: Date | null): number | null {
  if (!start || !end) return null;
  const mins = Math.round((end.getTime() - start.getTime()) / 60000);
  return mins > 0 ? mins : null;
}

export async function getWorkoutHistory(
  profileId: string,
  { start, end, limit }: WorkoutHistoryOptions = {}
): Promise<WorkoutHistoryEntry[]> {
  const dateFilter =
    start || end
      ? { date: { ...(start ? { gte: start } : {}), ...(end ? { lte: end } : {}) } }
      : {};
  const take = limit && limit > 0 ? Math.floor(limit) : undefined;

  const [sessions, legacy] = await Promise.all([
    prisma.workoutSession.findMany({
      where: {
        profileId,
        OR: [{ completed: true }, { status: 'completed' }],
        ...dateFilter,
      },
      orderBy: { date: 'desc' },
      take,
      include: {
        exercises: {
          select: {
            sets: { select: { weight: true, reps: true, completed: true, isWarmup: true } },
          },
        },
      },
    }),
    prisma.workout.findMany({
      where: { profileId, completed: true, ...dateFilter },
      orderBy: { date: 'desc' },
      take,
      include: {
        exercises: { select: { sets: true, reps: true, weight: true } },
      },
    }),
  ]);

  const entries: WorkoutHistoryEntry[] = [];

  for (const s of sessions) {
    const workingSets = s.exercises.flatMap((e) => e.sets).filter((set) => set.completed && !set.isWarmup);
    const computedVolume = workingSets.reduce((sum, set) => sum + (set.weight || 0) * (set.reps || 0), 0);
    entries.push({
      id: s.id,
      source: 'session',
      name: s.name,
      date: s.date.toISOString(),
      durationMin: s.duration ?? durationFromTimes(s.startTime, s.endTime),
      volumeKg: s.volume ?? (workingSets.length ? Math.round(computedVolume * 10) / 10 : null),
      exerciseCount: s.exercises.length,
      setCount: workingSets.length,
    });
  }

  for (const w of legacy) {
    const setCount = w.exercises.reduce((sum, e) => sum + (e.sets || 0), 0);
    const computedVolume = w.exercises.reduce((sum, e) => sum + (e.sets || 0) * (e.reps || 0) * (e.weight || 0), 0);
    entries.push({
      id: w.id,
      source: 'legacy',
      name: w.name,
      date: w.date.toISOString(),
      durationMin: w.duration ?? null,
      volumeKg: w.volume ?? (w.exercises.length ? Math.round(computedVolume * 10) / 10 : null),
      exerciseCount: w.exercises.length,
      setCount,
    });
  }

  entries.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  return take ? entries.slice(0, take) : entries;
}
