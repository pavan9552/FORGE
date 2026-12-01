import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';
import { toDateKey } from '@/lib/dates';

/**
 * A single exported table row. On export these are Prisma model rows; on import they come from
 * untrusted JSON, so restore narrows every value before use.
 */
export type BackupRow = Record<string, unknown>;

export interface ExportData {
  version: string;
  exportedAt: string;
  profileId: string;
  settings?: Record<string, unknown>;
  profile?: Record<string, unknown>;
  workouts?: BackupRow[];
  workoutExercises?: BackupRow[];
  meals?: BackupRow[];
  mealFoods?: BackupRow[];
  foods?: BackupRow[];
  measurements?: BackupRow[];
  progressPhotos?: BackupRow[];
  cardioSessions?: BackupRow[];
  stepsEntries?: BackupRow[];
  waterEntries?: BackupRow[];
  sleepEntries?: BackupRow[];
  habits?: BackupRow[];
  habitCompletions?: BackupRow[];
  creatineEntries?: BackupRow[];
  dailyCheckIns?: BackupRow[];
  socialMeals?: BackupRow[];
  personalRecords?: BackupRow[];
  exerciseConfigs?: BackupRow[];
  foodFavorites?: BackupRow[];
  recipes?: BackupRow[];
  recipeFoods?: BackupRow[];
  workoutRoutines?: BackupRow[];
  workoutRoutineExercises?: BackupRow[];
  workoutSessions?: BackupRow[];
  workoutSessionExercises?: BackupRow[];
  workoutSets?: BackupRow[];
}

export interface BackupOptions {
  includePhotos?: boolean;
  includeWorkouts?: boolean;
  includeNutrition?: boolean;
  includeMeasurements?: boolean;
  includeLifestyle?: boolean;
  includeSettings?: boolean;
}

export interface RestoreOptions {
  /** Validate and report counts without writing (transaction is rolled back). */
  dryRun?: boolean;
  includePhotos?: boolean;
  includeWorkouts?: boolean;
  includeNutrition?: boolean;
  includeMeasurements?: boolean;
  includeLifestyle?: boolean;
  includeSettings?: boolean;
}

export interface CSVExportResult {
  filename: string;
  content: string;
  mimeType: string;
}

class BackupService {
  private profileId: string;

  constructor(profileId: string) {
    this.profileId = profileId;
  }

  async exportFull(options: BackupOptions = {}): Promise<ExportData> {
    const {
      includePhotos = true,
      includeWorkouts = true,
      includeNutrition = true,
      includeMeasurements = true,
      includeLifestyle = true,
      includeSettings = true,
    } = options;

    const [
      settings,
      workouts,
      workoutExercises,
      meals,
      mealFoods,
      foods,
      measurements,
      progressPhotos,
      cardioSessions,
      stepsEntries,
      waterEntries,
      sleepEntries,
      habits,
      habitCompletions,
      creatineEntries,
      dailyCheckIns,
      socialMeals,
      personalRecords,
      exerciseConfigs,
      foodFavorites,
      recipes,
      recipeFoods,
      workoutRoutines,
      workoutRoutineExercises,
      workoutSessions,
      workoutSessionExercises,
      workoutSets,
      profileRow,
    ] = await Promise.all([
      includeSettings ? prisma.settings.findUnique({ where: { profileId: this.profileId } }) : Promise.resolve(null),
      includeWorkouts ? prisma.workout.findMany({ where: { profileId: this.profileId } }) : Promise.resolve([]),
      includeWorkouts ? prisma.workoutExercise.findMany({ where: { workout: { profileId: this.profileId } } }) : Promise.resolve([]),
      includeNutrition ? prisma.meal.findMany({ where: { profileId: this.profileId } }) : Promise.resolve([]),
      includeNutrition ? prisma.mealFood.findMany({ where: { meal: { profileId: this.profileId } } }) : Promise.resolve([]),
      includeNutrition ? prisma.food.findMany({ where: { profileId: this.profileId } }) : Promise.resolve([]),
      includeMeasurements ? prisma.measurement.findMany({ where: { profileId: this.profileId } }) : Promise.resolve([]),
      includePhotos ? prisma.progressPhoto.findMany({ where: { profileId: this.profileId } }) : Promise.resolve([]),
      includeLifestyle ? prisma.cardioSession.findMany({ where: { profileId: this.profileId } }) : Promise.resolve([]),
      includeLifestyle ? prisma.stepsEntry.findMany({ where: { profileId: this.profileId } }) : Promise.resolve([]),
      includeLifestyle ? prisma.waterEntry.findMany({ where: { profileId: this.profileId } }) : Promise.resolve([]),
      includeLifestyle ? prisma.sleepEntry.findMany({ where: { profileId: this.profileId } }) : Promise.resolve([]),
      includeLifestyle ? prisma.habit.findMany({ where: { profileId: this.profileId } }) : Promise.resolve([]),
      includeLifestyle ? prisma.habitCompletion.findMany({ where: { habit: { profileId: this.profileId } } }) : Promise.resolve([]),
      includeLifestyle ? prisma.creatineEntry.findMany({ where: { profileId: this.profileId } }) : Promise.resolve([]),
      includeLifestyle ? prisma.dailyCheckIn.findMany({ where: { profileId: this.profileId } }) : Promise.resolve([]),
      includeLifestyle ? prisma.socialMeal.findMany({ where: { profileId: this.profileId } }) : Promise.resolve([]),
      includeWorkouts ? prisma.personalRecord.findMany({ where: { profileId: this.profileId } }) : Promise.resolve([]),
      includeSettings ? prisma.exerciseConfig.findMany({ where: { profileId: this.profileId } }) : Promise.resolve([]),
      includeNutrition ? prisma.foodFavorite.findMany({ where: { profileId: this.profileId } }) : Promise.resolve([]),
      includeNutrition ? prisma.recipe.findMany({ where: { profileId: this.profileId } }) : Promise.resolve([]),
      includeNutrition ? prisma.recipeFood.findMany({ where: { recipe: { profileId: this.profileId } } }) : Promise.resolve([]),
      includeWorkouts ? prisma.workoutRoutine.findMany({ where: { profileId: this.profileId } }) : Promise.resolve([]),
      includeWorkouts ? prisma.workoutRoutineExercise.findMany({ where: { routine: { profileId: this.profileId } } }) : Promise.resolve([]),
      includeWorkouts ? prisma.workoutSession.findMany({ where: { profileId: this.profileId } }) : Promise.resolve([]),
      includeWorkouts ? prisma.workoutSessionExercise.findMany({ where: { session: { profileId: this.profileId } } }) : Promise.resolve([]),
      includeWorkouts ? prisma.workoutSet.findMany({ where: { sessionExercise: { session: { profileId: this.profileId } } } }) : Promise.resolve([]),
      includeSettings
        ? prisma.profile.findUnique({
            where: { id: this.profileId },
            select: {
              name: true, targetCalories: true, targetProtein: true, targetCarbs: true, targetFat: true,
              targetFiber: true, targetSteps: true, targetWater: true, targetSleep: true,
            },
          })
        : Promise.resolve(null),
    ]);

    return {
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      profileId: this.profileId,
      settings: settings ? { ...settings, profileId: undefined } : undefined,
      profile: profileRow ?? undefined,
      workouts,
      workoutExercises,
      meals,
      mealFoods,
      foods,
      measurements,
      progressPhotos,
      cardioSessions,
      stepsEntries,
      waterEntries,
      sleepEntries,
      habits,
      habitCompletions,
      creatineEntries,
      dailyCheckIns,
      socialMeals,
      personalRecords,
      exerciseConfigs,
      foodFavorites,
      recipes,
      recipeFoods,
      workoutRoutines,
      workoutRoutineExercises,
      workoutSessions,
      workoutSessionExercises,
      workoutSets,
    };
  }

  async exportNutritionCSV(profileId: string): Promise<CSVExportResult> {
    const meals = await prisma.meal.findMany({
      where: { profileId },
      include: { foods: true },
      orderBy: { date: 'desc' },
    });

    const headers = [
      'Date',
      'Meal Type',
      'Meal Name',
      'Food Name',
      'Amount',
      'Unit',
      'Calories',
      'Protein (g)',
      'Carbs (g)',
      'Fat (g)',
      'Fiber (g)',
      'Notes',
    ];

    const rows = meals.flatMap(meal =>
      meal.foods.map(food => [
        toDateKey(new Date(meal.date)),
        meal.type,
        meal.name,
        food.name,
        food.amount.toString(),
        food.unit,
        food.calories.toString(),
        food.protein.toString(),
        food.carbs.toString(),
        food.fat.toString(),
        food.fiber?.toString() || '',
        meal.notes || '',
      ])
    );

    if (rows.length === 0) {
      rows.push(['', '', '', '', '', '', '', '', '', '', '', 'No nutrition data']);
    }

    const csv = [headers.join(','), ...rows.map(r => r.map(c => `"${c}"`).join(','))].join('\n');
    return {
      filename: `forge-nutrition-${toDateKey()}.csv`,
      content: csv,
      mimeType: 'text/csv',
    };
  }

  async exportWorkoutsCSV(profileId: string): Promise<CSVExportResult> {
    const sessions = await prisma.workoutSession.findMany({
      where: { profileId, completed: true },
      include: {
        exercises: {
          include: { sets: true },
          orderBy: { order: 'asc' },
        },
      },
      orderBy: { date: 'desc' },
    });

    const headers = [
      'Date',
      'Session Name',
      'Duration (min)',
      'Volume (kg)',
      'RPE',
      'Exercise',
      'Set #',
      'Weight (kg)',
      'Reps',
      'RIR',
      'RPE',
      'Warmup',
      'Notes',
    ];

    const rows = sessions.flatMap(session =>
      session.exercises.flatMap(exercise =>
        exercise.sets.map(set => [
          toDateKey(new Date(session.date)),
          session.name,
          session.duration?.toString() || '',
          session.volume?.toString() || '',
          session.rpe?.toString() || '',
          exercise.exerciseId,
          set.setNumber.toString(),
          set.weight.toString(),
          set.reps.toString(),
          set.rir?.toString() || '',
          set.rpe?.toString() || '',
          set.isWarmup ? 'Yes' : 'No',
          set.notes || '',
        ])
      )
    );

    if (rows.length === 0) {
      rows.push(['', '', '', '', '', '', '', '', '', '', '', '', 'No workout data']);
    }

    const csv = [headers.join(','), ...rows.map(r => r.map(c => `"${c}"`).join(','))].join('\n');
    return {
      filename: `forge-workouts-${toDateKey()}.csv`,
      content: csv,
      mimeType: 'text/csv',
    };
  }

  async exportWeightHistoryCSV(profileId: string): Promise<CSVExportResult> {
    const measurements = await prisma.measurement.findMany({
      where: { profileId, weight: { not: null } },
      orderBy: { date: 'asc' },
    });

    const headers = ['Date', 'Weight (kg)', 'Body Fat (%)', 'Muscle Mass (kg)', 'Notes'];
    const rows = measurements.map(m => [
      toDateKey(new Date(m.date)),
      m.weight?.toString() || '',
      m.bodyFat?.toString() || '',
      m.muscleMass?.toString() || '',
      m.notes || '',
    ]);

    if (rows.length === 0) {
      rows.push(['', '', '', '', 'No weight data']);
    }

    const csv = [headers.join(','), ...rows.map(r => r.map(c => `"${c}"`).join(','))].join('\n');
    return {
      filename: `forge-weight-${toDateKey()}.csv`,
      content: csv,
      mimeType: 'text/csv',
    };
  }

  async exportMeasurementsCSV(profileId: string): Promise<CSVExportResult> {
    const measurements = await prisma.measurement.findMany({
      where: { profileId },
      orderBy: { date: 'asc' },
    });

    const headers = [
      'Date',
      'Weight (kg)',
      'Body Fat (%)',
      'Muscle Mass (kg)',
      'Chest (cm)',
      'Waist (cm)',
      'Hips (cm)',
      'Bicep (cm)',
      'Thigh (cm)',
      'Calf (cm)',
      'Neck (cm)',
      'Forearm (cm)',
      'Shoulder (cm)',
      'Notes',
    ];

    const rows = measurements.map(m => [
      toDateKey(new Date(m.date)),
      m.weight?.toString() || '',
      m.bodyFat?.toString() || '',
      m.muscleMass?.toString() || '',
      m.chest?.toString() || '',
      m.waist?.toString() || '',
      m.hips?.toString() || '',
      m.bicep?.toString() || '',
      m.thigh?.toString() || '',
      m.calf?.toString() || '',
      m.neck?.toString() || '',
      m.forearm?.toString() || '',
      m.shoulder?.toString() || '',
      m.notes || '',
    ]);

    if (rows.length === 0) {
      rows.push(['', '', '', '', '', '', '', '', '', '', '', '', '', '', 'No measurements data']);
    }

    const csv = [headers.join(','), ...rows.map(r => r.map(c => `"${c}"`).join(','))].join('\n');
    return {
      filename: `forge-measurements-${toDateKey()}.csv`,
      content: csv,
      mimeType: 'text/csv',
    };
  }

  async exportFullJSON(options: BackupOptions = {}): Promise<ExportData> {
    return this.exportFull(options);
  }

  /**
   * Restore a FORGE JSON backup into the ACTIVE profile (this.profileId), merge mode only.
   *
   * Safety rules:
   *  - Every row is written to the active profile; `profileId` in the file is ignored.
   *  - Only schema scalar fields are copied (no relations / unknown keys).
   *  - A row whose id already exists IN THIS PROFILE (or under the same, already-present parent)
   *    is skipped — restoring the same backup twice never duplicates.
   *  - A row whose id belongs to ANOTHER profile is never touched: a copy is created with a new id.
   *  - Natural unique keys (e.g. one steps entry per day) are respected: existing day → skipped.
   *  - References to exercises/foods that don't exist are skipped (reported), never invented.
   *  - Runs in one transaction; `dryRun` rolls back and only reports what would happen.
   */
  async restoreFull(data: ExportData, options: RestoreOptions = {}): Promise<RestoreResult> {
    const {
      includePhotos = false,
      includeWorkouts = true,
      includeNutrition = true,
      includeMeasurements = true,
      includeLifestyle = true,
      includeSettings = true,
      dryRun = false,
    } = options;

    const groups: Record<RestoreGroup, boolean> = {
      nutrition: includeNutrition,
      workouts: includeWorkouts,
      measurements: includeMeasurements,
      photos: includePhotos,
      lifestyle: includeLifestyle,
      settings: includeSettings,
    };

    const stats: Record<string, RestoreStat> = {};
    const errors: string[] = [];
    const profileId = this.profileId;
    const DRY_RUN = Symbol('dry-run');

    const run = async (tx: Prisma.TransactionClient) => {
      const idMaps: Record<string, Map<string, IdMapping>> = {};
      const refCache = new Map<string, boolean>();
      const db = tx as unknown as Record<string, AnyDelegate>;

      const refExists = async (delegate: string, id: string) => {
        const key = `${delegate}:${id}`;
        if (!refCache.has(key)) {
          const row = await db[delegate].findUnique({ where: { id } });
          // Referenceable: global rows (no profileId), library rows (isCustom === false, e.g. the
          // seeded exercise library) or rows of this profile. Another profile's custom rows are not.
          refCache.set(
            key,
            !!row && (row.profileId === undefined || row.profileId === null || row.profileId === profileId || row.isCustom === false)
          );
        }
        return refCache.get(key)!;
      };

      if (includeSettings && data.settings && typeof data.settings === 'object') {
        const s = data.settings as Record<string, unknown>;
        const update: Record<string, unknown> = {};
        for (const key of ['theme', 'units', 'language', 'notifications', 'unitsPrefs', 'notificationPrefs', 'appearance'] as const) {
          if (s[key] !== undefined) update[key] = s[key];
        }
        await tx.settings.upsert({ where: { profileId }, update, create: { profileId, ...update } });
        stats.settings = { created: 0, skipped: 0, failed: 0, updated: 1 };
      }
      if (includeSettings && data.profile && typeof data.profile === 'object') {
        const p = data.profile as Record<string, unknown>;
        const update: Record<string, unknown> = {};
        for (const key of ['targetCalories', 'targetProtein', 'targetCarbs', 'targetFat', 'targetFiber', 'targetSteps', 'targetWater', 'targetSleep'] as const) {
          if (typeof p[key] === 'number' || p[key] === null) update[key] = p[key];
        }
        if (Object.keys(update).length) {
          await tx.profile.update({ where: { id: profileId }, data: update });
          stats.profileTargets = { created: 0, skipped: 0, failed: 0, updated: 1 };
        }
      }

      for (const spec of RESTORE_SPECS) {
        if (!groups[spec.group]) continue;
        const rows = (data as unknown as Record<string, unknown>)[spec.key];
        if (!Array.isArray(rows) || rows.length === 0) continue;
        const stat: RestoreStat = { created: 0, skipped: 0, failed: 0 };
        stats[spec.key] = stat;
        const map = new Map<string, IdMapping>();
        idMaps[spec.key] = map;
        const fields = scalarFields(spec.model);
        const delegate = db[spec.delegate];

        const fail = (msg: string) => {
          stat.failed++;
          if (errors.length < 25) errors.push(`${spec.key}: ${msg}`);
        };

        for (const raw of rows) {
          if (!raw || typeof raw !== 'object') { fail('invalid row'); continue; }
          const rec = raw as Record<string, unknown>;
          const oldId = typeof rec.id === 'string' ? rec.id : null;

          // Build whitelisted scalar data
          const out: Record<string, unknown> = {};
          for (const f of fields) {
            if (f.name === 'id' || f.name === 'profileId' || f.isUpdatedAt) continue;
            if (!(f.name in rec)) continue;
            let v = rec[f.name];
            if (v !== null && f.type === 'DateTime') {
              const d = new Date(v as string);
              if (isNaN(d.getTime())) { v = undefined; } else { v = d; }
            }
            if (v !== undefined) out[f.name] = v;
          }
          if (spec.profileScoped) out.profileId = profileId;

          // Parent FK
          let parentId: string | null = null;
          let parentPresent = false;
          if (spec.parent) {
            const pm = idMaps[spec.parent.map]?.get(String(rec[spec.parent.field]));
            if (!pm) { fail(`parent ${spec.parent.field} not restored`); continue; }
            parentId = pm.id;
            parentPresent = !pm.created;
            out[spec.parent.field] = pm.id;
          }

          // Other references
          let refOk = true;
          for (const ref of spec.refs ?? []) {
            const value = rec[ref.field];
            if (value === null || value === undefined || value === '') {
              if (!ref.optional) refOk = false;
              out[ref.field] = null;
              continue;
            }
            const mapped = ref.map ? idMaps[ref.map]?.get(String(value)) : undefined;
            if (mapped) { out[ref.field] = mapped.id; continue; }
            if (ref.delegate && (await refExists(ref.delegate, String(value)))) { out[ref.field] = value; continue; }
            if (ref.optional) { out[ref.field] = null; continue; }
            refOk = false;
          }
          if (!refOk) { fail('references a missing exercise/food'); continue; }

          // Existing row with the same id?
          let createWithOldId = !!oldId;
          if (oldId) {
            const existing = await delegate.findUnique({ where: { id: oldId } });
            if (existing) {
              const owned = spec.profileScoped
                ? existing.profileId === profileId
                : spec.parent
                  ? parentPresent && existing[spec.parent.field] === parentId
                  : false;
              if (owned) {
                stat.skipped++;
                map.set(oldId, { id: oldId, created: false });
                continue;
              }
              createWithOldId = false; // belongs elsewhere → copy with a new id
            }
          }

          // Natural unique keys
          if (spec.unique) {
            const where = spec.unique(out);
            if (where) {
              const dup = await delegate.findFirst({ where });
              if (dup) {
                if (spec.uniqueConflict === 'nullify-barcode') {
                  out.barcode = null;
                } else {
                  stat.skipped++;
                  if (oldId) map.set(oldId, { id: dup.id, created: false });
                  continue;
                }
              }
            }
          }

          const created = await delegate.create({ data: createWithOldId ? { id: oldId, ...out } : out });
          stat.created++;
          if (oldId) map.set(oldId, { id: created.id, created: true });
        }
      }

      if (dryRun) throw DRY_RUN;
    };

    try {
      await prisma.$transaction(run, { timeout: 120_000, maxWait: 10_000 });
    } catch (err) {
      if (err !== DRY_RUN) {
        return {
          success: false,
          dryRun,
          stats,
          restored: [],
          errors: [...errors, `Restore aborted, nothing was written: ${err instanceof Error ? err.message : String(err)}`],
        };
      }
    }

    const restored = Object.entries(stats).map(([key, s]) =>
      s.updated ? `${key}: updated` : `${key}: ${s.created} new, ${s.skipped} already present${s.failed ? `, ${s.failed} skipped (invalid)` : ''}`
    );
    return { success: true, dryRun, stats, restored, errors };
  }

  async getBackupInfo(profileId: string): Promise<{ lastBackup?: Date; backupCount: number; totalSize: string }> {
    // No backup metadata table exists yet.
    void profileId;
    return { backupCount: 0, totalSize: '0 KB' };
  }
}

// ---------------------------------------------------------------------------
// Restore specs
// ---------------------------------------------------------------------------

type RestoreGroup = 'nutrition' | 'workouts' | 'measurements' | 'photos' | 'lifestyle' | 'settings';

interface IdMapping {
  id: string;
  /** true = row was created by this restore; false = it already existed in this profile */
  created: boolean;
}

export interface RestoreStat {
  created: number;
  skipped: number;
  failed: number;
  updated?: number;
}

export interface RestoreResult {
  success: boolean;
  dryRun: boolean;
  stats: Record<string, RestoreStat>;
  restored: string[];
  errors: string[];
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyDelegate = { findUnique: (a: any) => Promise<any>; findFirst: (a: any) => Promise<any>; create: (a: any) => Promise<any> };

interface RestoreSpec {
  key: keyof ExportData;
  model: string;
  delegate: string;
  group: RestoreGroup;
  profileScoped: boolean;
  parent?: { field: string; map: keyof ExportData };
  refs?: Array<{ field: string; map?: keyof ExportData; delegate?: string; optional?: boolean }>;
  unique?: (row: Record<string, unknown>) => Record<string, unknown> | null;
  uniqueConflict?: 'skip' | 'nullify-barcode';
}

const byDate = (row: Record<string, unknown>) => (row.date instanceof Date ? { profileId: row.profileId, date: row.date } : null);

const RESTORE_SPECS: RestoreSpec[] = [
  { key: 'foods', model: 'Food', delegate: 'food', group: 'nutrition', profileScoped: true,
    refs: [{ field: 'categoryId', delegate: 'foodCategory', optional: true }],
    unique: (r) => (r.barcode ? { barcode: r.barcode } : null), uniqueConflict: 'nullify-barcode' },
  { key: 'recipes', model: 'Recipe', delegate: 'recipe', group: 'nutrition', profileScoped: true },
  { key: 'recipeFoods', model: 'RecipeFood', delegate: 'recipeFood', group: 'nutrition', profileScoped: false,
    parent: { field: 'recipeId', map: 'recipes' }, refs: [{ field: 'foodId', map: 'foods', delegate: 'food' }] },
  { key: 'meals', model: 'Meal', delegate: 'meal', group: 'nutrition', profileScoped: true },
  { key: 'mealFoods', model: 'MealFood', delegate: 'mealFood', group: 'nutrition', profileScoped: false,
    parent: { field: 'mealId', map: 'meals' }, refs: [{ field: 'foodId', map: 'foods', delegate: 'food', optional: true }] },
  { key: 'foodFavorites', model: 'FoodFavorite', delegate: 'foodFavorite', group: 'nutrition', profileScoped: true,
    refs: [{ field: 'foodId', map: 'foods', delegate: 'food' }],
    unique: (r) => ({ profileId: r.profileId, foodId: r.foodId }) },
  { key: 'exerciseConfigs', model: 'ExerciseConfig', delegate: 'exerciseConfig', group: 'settings', profileScoped: true,
    refs: [{ field: 'exerciseId', delegate: 'exercise' }],
    unique: (r) => ({ profileId: r.profileId, exerciseId: r.exerciseId }) },
  { key: 'workoutRoutines', model: 'WorkoutRoutine', delegate: 'workoutRoutine', group: 'workouts', profileScoped: true },
  { key: 'workoutRoutineExercises', model: 'WorkoutRoutineExercise', delegate: 'workoutRoutineExercise', group: 'workouts', profileScoped: false,
    parent: { field: 'routineId', map: 'workoutRoutines' }, refs: [{ field: 'exerciseId', delegate: 'exercise' }],
    unique: (r) => ({ routineId: r.routineId, order: r.order }) },
  { key: 'workouts', model: 'Workout', delegate: 'workout', group: 'workouts', profileScoped: true },
  { key: 'workoutExercises', model: 'WorkoutExercise', delegate: 'workoutExercise', group: 'workouts', profileScoped: false,
    parent: { field: 'workoutId', map: 'workouts' }, refs: [{ field: 'exerciseId', delegate: 'exercise' }] },
  { key: 'workoutSessions', model: 'WorkoutSession', delegate: 'workoutSession', group: 'workouts', profileScoped: true,
    refs: [{ field: 'routineId', map: 'workoutRoutines', delegate: 'workoutRoutine', optional: true }] },
  { key: 'workoutSessionExercises', model: 'WorkoutSessionExercise', delegate: 'workoutSessionExercise', group: 'workouts', profileScoped: false,
    parent: { field: 'sessionId', map: 'workoutSessions' }, refs: [{ field: 'exerciseId', delegate: 'exercise' }],
    unique: (r) => ({ sessionId: r.sessionId, order: r.order }) },
  { key: 'workoutSets', model: 'WorkoutSet', delegate: 'workoutSet', group: 'workouts', profileScoped: false,
    parent: { field: 'sessionExerciseId', map: 'workoutSessionExercises' },
    unique: (r) => ({ sessionExerciseId: r.sessionExerciseId, setNumber: r.setNumber }) },
  { key: 'personalRecords', model: 'PersonalRecord', delegate: 'personalRecord', group: 'workouts', profileScoped: true,
    refs: [{ field: 'exerciseId', delegate: 'exercise' }, { field: 'workoutId', map: 'workouts', delegate: 'workout', optional: true }] },
  { key: 'measurements', model: 'Measurement', delegate: 'measurement', group: 'measurements', profileScoped: true },
  { key: 'progressPhotos', model: 'ProgressPhoto', delegate: 'progressPhoto', group: 'photos', profileScoped: true },
  { key: 'cardioSessions', model: 'CardioSession', delegate: 'cardioSession', group: 'lifestyle', profileScoped: true },
  { key: 'stepsEntries', model: 'StepsEntry', delegate: 'stepsEntry', group: 'lifestyle', profileScoped: true, unique: byDate },
  { key: 'waterEntries', model: 'WaterEntry', delegate: 'waterEntry', group: 'lifestyle', profileScoped: true, unique: byDate },
  { key: 'sleepEntries', model: 'SleepEntry', delegate: 'sleepEntry', group: 'lifestyle', profileScoped: true, unique: byDate },
  { key: 'habits', model: 'Habit', delegate: 'habit', group: 'lifestyle', profileScoped: true },
  { key: 'habitCompletions', model: 'HabitCompletion', delegate: 'habitCompletion', group: 'lifestyle', profileScoped: false,
    parent: { field: 'habitId', map: 'habits' },
    unique: (r) => (r.date instanceof Date ? { habitId: r.habitId, date: r.date } : null) },
  { key: 'creatineEntries', model: 'CreatineEntry', delegate: 'creatineEntry', group: 'lifestyle', profileScoped: true, unique: byDate },
  { key: 'dailyCheckIns', model: 'DailyCheckIn', delegate: 'dailyCheckIn', group: 'lifestyle', profileScoped: true, unique: byDate },
  { key: 'socialMeals', model: 'SocialMeal', delegate: 'socialMeal', group: 'lifestyle', profileScoped: true },
];

const scalarFieldCache = new Map<string, Array<{ name: string; type: string; isUpdatedAt: boolean }>>();
function scalarFields(model: string) {
  if (!scalarFieldCache.has(model)) {
    const m = Prisma.dmmf.datamodel.models.find((x) => x.name === model);
    if (!m) throw new Error(`Unknown model ${model}`);
    scalarFieldCache.set(
      model,
      m.fields.filter((f) => f.kind === 'scalar').map((f) => ({ name: f.name, type: f.type, isUpdatedAt: !!f.isUpdatedAt }))
    );
  }
  return scalarFieldCache.get(model)!;
}

const ARRAY_KEYS = RESTORE_SPECS.map((s) => s.key);

/** Validates the shape of a FORGE JSON export (as produced by exportFull). */
export function validateBackupData(data: unknown): { ok: true; data: ExportData } | { ok: false; error: string } {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { ok: false, error: 'Backup must be a JSON object' };
  const d = data as Record<string, unknown>;
  if (typeof d.version !== 'string' || !d.version) return { ok: false, error: 'Not a FORGE backup: missing "version"' };
  if (typeof d.exportedAt !== 'string') return { ok: false, error: 'Not a FORGE backup: missing "exportedAt"' };
  if (typeof d.profileId !== 'string') return { ok: false, error: 'Not a FORGE backup: missing "profileId"' };
  for (const key of ARRAY_KEYS) {
    if (d[key] !== undefined && !Array.isArray(d[key])) return { ok: false, error: `"${String(key)}" must be an array` };
  }
  if (d.settings !== undefined && d.settings !== null && typeof d.settings !== 'object') return { ok: false, error: '"settings" must be an object' };
  const hasContent = ARRAY_KEYS.some((k) => Array.isArray(d[k]) && (d[k] as unknown[]).length > 0) || !!d.settings;
  if (!hasContent) return { ok: false, error: 'Backup contains no data' };
  return { ok: true, data: d as unknown as ExportData };
}

export { BackupService };
