import { prisma } from '@/lib/prisma';
import { DEFAULT_USER_ID } from '@/lib/api-utils';

export interface ExportData {
  version: string;
  exportedAt: string;
  userId: string;
  settings?: any;
  profile?: any;
  workouts?: any[];
  workoutExercises?: any[];
  meals?: any[];
  mealFoods?: any[];
  foods?: any[];
  measurements?: any[];
  progressPhotos?: any[];
  cardioSessions?: any[];
  stepsEntries?: any[];
  waterEntries?: any[];
  sleepEntries?: any[];
  habits?: any[];
  habitCompletions?: any[];
  creatineEntries?: any[];
  dailyCheckIns?: any[];
  socialMeals?: any[];
  personalRecords?: any[];
  exerciseConfigs?: any[];
  foodFavorites?: any[];
  recipes?: any[];
  recipeFoods?: any[];
  workoutRoutines?: any[];
  workoutRoutineExercises?: any[];
  workoutSessions?: any[];
  workoutSessionExercises?: any[];
  workoutSets?: any[];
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
  clearExisting?: boolean;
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
  private userId: string;

  constructor(userId: string = DEFAULT_USER_ID) {
    this.userId = userId;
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
    ] = await Promise.all([
      includeSettings ? prisma.settings.findUnique({ where: { userId: this.userId } }) : Promise.resolve(null),
      includeWorkouts ? prisma.workout.findMany({ where: { userId: this.userId } }) : Promise.resolve([]),
      includeWorkouts ? prisma.workoutExercise.findMany({ where: { workout: { userId: this.userId } } }) : Promise.resolve([]),
      includeNutrition ? prisma.meal.findMany({ where: { userId: this.userId } }) : Promise.resolve([]),
      includeNutrition ? prisma.mealFood.findMany({ where: { meal: { userId: this.userId } } }) : Promise.resolve([]),
      includeNutrition ? prisma.food.findMany({ where: { userId: this.userId } }) : Promise.resolve([]),
      includeMeasurements ? prisma.measurement.findMany({ where: { userId: this.userId } }) : Promise.resolve([]),
      includePhotos ? prisma.progressPhoto.findMany({ where: { userId: this.userId } }) : Promise.resolve([]),
      includeLifestyle ? prisma.cardioSession.findMany({ where: { userId: this.userId } }) : Promise.resolve([]),
      includeLifestyle ? prisma.stepsEntry.findMany({ where: { userId: this.userId } }) : Promise.resolve([]),
      includeLifestyle ? prisma.waterEntry.findMany({ where: { userId: this.userId } }) : Promise.resolve([]),
      includeLifestyle ? prisma.sleepEntry.findMany({ where: { userId: this.userId } }) : Promise.resolve([]),
      includeLifestyle ? prisma.habit.findMany({ where: { userId: this.userId } }) : Promise.resolve([]),
      includeLifestyle ? prisma.habitCompletion.findMany({ where: { habit: { userId: this.userId } } }) : Promise.resolve([]),
      includeLifestyle ? prisma.creatineEntry.findMany({ where: { userId: this.userId } }) : Promise.resolve([]),
      includeLifestyle ? prisma.dailyCheckIn.findMany({ where: { userId: this.userId } }) : Promise.resolve([]),
      includeLifestyle ? prisma.socialMeal.findMany({ where: { userId: this.userId } }) : Promise.resolve([]),
      includeWorkouts ? prisma.personalRecord.findMany({ where: { userId: this.userId } }) : Promise.resolve([]),
      includeSettings ? prisma.exerciseConfig.findMany({ where: { userId: this.userId } }) : Promise.resolve([]),
      includeNutrition ? prisma.foodFavorite.findMany({ where: { userId: this.userId } }) : Promise.resolve([]),
      includeNutrition ? prisma.recipe.findMany({ where: { userId: this.userId } }) : Promise.resolve([]),
      includeNutrition ? prisma.recipeFood.findMany({ where: { recipe: { userId: this.userId } } }) : Promise.resolve([]),
      includeWorkouts ? prisma.workoutRoutine.findMany({ where: { userId: this.userId } }) : Promise.resolve([]),
      includeWorkouts ? prisma.workoutRoutineExercise.findMany({ where: { routine: { userId: this.userId } } }) : Promise.resolve([]),
      includeWorkouts ? prisma.workoutSession.findMany({ where: { userId: this.userId } }) : Promise.resolve([]),
      includeWorkouts ? prisma.workoutSessionExercise.findMany({ where: { session: { userId: this.userId } } }) : Promise.resolve([]),
      includeWorkouts ? prisma.workoutSet.findMany({ where: { sessionExercise: { session: { userId: this.userId } } } }) : Promise.resolve([]),
    ]);

    return {
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      userId: this.userId,
      settings: settings ? { ...settings, userId: undefined } : undefined,
      profile: settings?.profile ? JSON.parse(settings.profile) : undefined,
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

  async exportNutritionCSV(): Promise<CSVExportResult> {
    const meals = await prisma.meal.findMany({
      where: { userId: this.userId },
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
        new Date(meal.date).toISOString().split('T')[0],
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
      filename: `forge-nutrition-${new Date().toISOString().split('T')[0]}.csv`,
      content: csv,
      mimeType: 'text/csv',
    };
  }

  async exportWorkoutsCSV(): Promise<CSVExportResult> {
    const sessions = await prisma.workoutSession.findMany({
      where: { userId: this.userId, completed: true },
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
          new Date(session.date).toISOString().split('T')[0],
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
      filename: `forge-workouts-${new Date().toISOString().split('T')[0]}.csv`,
      content: csv,
      mimeType: 'text/csv',
    };
  }

  async exportWeightHistoryCSV(): Promise<CSVExportResult> {
    const measurements = await prisma.measurement.findMany({
      where: { userId: this.userId, weight: { not: null } },
      orderBy: { date: 'asc' },
    });

    const headers = ['Date', 'Weight (kg)', 'Body Fat (%)', 'Muscle Mass (kg)', 'Notes'];
    const rows = measurements.map(m => [
      new Date(m.date).toISOString().split('T')[0],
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
      filename: `forge-weight-${new Date().toISOString().split('T')[0]}.csv`,
      content: csv,
      mimeType: 'text/csv',
    };
  }

  async exportMeasurementsCSV(): Promise<CSVExportResult> {
    const measurements = await prisma.measurement.findMany({
      where: { userId: this.userId },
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
      new Date(m.date).toISOString().split('T')[0],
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
      filename: `forge-measurements-${new Date().toISOString().split('T')[0]}.csv`,
      content: csv,
      mimeType: 'text/csv',
    };
  }

  async exportFullJSON(): Promise<ExportData> {
    return this.exportFull({ includePhotos: true });
  }

  async restoreFull(data: ExportData, options: RestoreOptions = {}): Promise<{ success: boolean; restored: string[]; errors: string[] }> {
    const {
      clearExisting = false,
      includePhotos = true,
      includeWorkouts = true,
      includeNutrition = true,
      includeMeasurements = true,
      includeLifestyle = true,
      includeSettings = true,
    } = options;

    const restored: string[] = [];
    const errors: string[] = [];

    try {
      if (clearExisting) {
        await this.clearUserData();
        restored.push('Cleared existing data');
      }

      // Restore settings first
      if (includeSettings && data.settings) {
        await prisma.settings.upsert({
          where: { userId: this.userId },
          update: {
            theme: data.settings.theme,
            units: data.settings.units,
            language: data.settings.language,
            notifications: data.settings.notifications,
            autoBackup: data.settings.autoBackup,
            backupFrequency: data.settings.backupFrequency,
            dataRetention: data.settings.dataRetention,
            targetCalories: data.settings.targetCalories,
            targetProtein: data.settings.targetProtein,
            targetCarbs: data.settings.targetCarbs,
            targetFat: data.settings.targetFat,
            targetFiber: data.settings.targetFiber,
            profile: data.settings.profile,
            unitsPrefs: data.settings.unitsPrefs,
            notificationPrefs: data.settings.notificationPrefs,
            appearance: data.settings.appearance,
          },
          create: {
            userId: this.userId,
            theme: data.settings.theme,
            units: data.settings.units,
            language: data.settings.language,
            notifications: data.settings.notifications,
            autoBackup: data.settings.autoBackup,
            backupFrequency: data.settings.backupFrequency,
            dataRetention: data.settings.dataRetention,
            targetCalories: data.settings.targetCalories,
            targetProtein: data.settings.targetProtein,
            targetCarbs: data.settings.targetCarbs,
            targetFat: data.settings.targetFat,
            targetFiber: data.settings.targetFiber,
            profile: data.settings.profile,
            unitsPrefs: data.settings.unitsPrefs,
            notificationPrefs: data.settings.notificationPrefs,
            appearance: data.settings.appearance,
          },
        });
        restored.push('Settings');
      }

      // Restore foods (needed for meal foods)
      if (includeNutrition && data.foods) {
        for (const food of data.foods) {
          await prisma.food.upsert({
            where: { id: food.id },
            update: food,
            create: { ...food, userId: this.userId },
          });
        }
        restored.push(`${data.foods.length} foods`);
      }

      // Restore recipes and recipe foods
      if (includeNutrition && data.recipes) {
        for (const recipe of data.recipes) {
          await prisma.recipe.upsert({
            where: { id: recipe.id },
            update: { ...recipe, userId: this.userId },
            create: { ...recipe, userId: this.userId },
          });
        }
        restored.push(`${data.recipes.length} recipes`);
      }

      if (includeNutrition && data.recipeFoods) {
        for (const rf of data.recipeFoods) {
          await prisma.recipeFood.upsert({
            where: { id: rf.id },
            update: rf,
            create: rf,
          });
        }
        restored.push(`${data.recipeFoods.length} recipe foods`);
      }

      // Restore meals and meal foods
      if (includeNutrition && data.meals) {
        for (const meal of data.meals) {
          await prisma.meal.upsert({
            where: { id: meal.id },
            update: { ...meal, userId: this.userId },
            create: { ...meal, userId: this.userId },
          });
        }
        restored.push(`${data.meals.length} meals`);
      }

      if (includeNutrition && data.mealFoods) {
        for (const mf of data.mealFoods) {
          await prisma.mealFood.upsert({
            where: { id: mf.id },
            update: mf,
            create: mf,
          });
        }
        restored.push(`${data.mealFoods.length} meal foods`);
      }

      // Restore food favorites
      if (includeNutrition && data.foodFavorites) {
        for (const fav of data.foodFavorites) {
          await prisma.foodFavorite.upsert({
            where: { userId_foodId: { userId: this.userId, foodId: fav.foodId } },
            update: fav,
            create: { ...fav, userId: this.userId },
          });
        }
        restored.push(`${data.foodFavorites.length} food favorites`);
      }

      // Restore exercise configs
      if (includeSettings && data.exerciseConfigs) {
        for (const ec of data.exerciseConfigs) {
          await prisma.exerciseConfig.upsert({
            where: { userId_exerciseId: { userId: this.userId, exerciseId: ec.exerciseId } },
            update: ec,
            create: { ...ec, userId: this.userId },
          });
        }
        restored.push(`${data.exerciseConfigs.length} exercise configs`);
      }

      // Restore workout routines
      if (includeWorkouts && data.workoutRoutines) {
        for (const routine of data.workoutRoutines) {
          await prisma.workoutRoutine.upsert({
            where: { id: routine.id },
            update: { ...routine, userId: this.userId },
            create: { ...routine, userId: this.userId },
          });
        }
        restored.push(`${data.workoutRoutines.length} workout routines`);
      }

      if (includeWorkouts && data.workoutRoutineExercises) {
        for (const re of data.workoutRoutineExercises) {
          await prisma.workoutRoutineExercise.upsert({
            where: { id: re.id },
            update: re,
            create: re,
          });
        }
        restored.push(`${data.workoutRoutineExercises.length} routine exercises`);
      }

      // Restore workouts and workout exercises
      if (includeWorkouts && data.workouts) {
        for (const workout of data.workouts) {
          await prisma.workout.upsert({
            where: { id: workout.id },
            update: { ...workout, userId: this.userId },
            create: { ...workout, userId: this.userId },
          });
        }
        restored.push(`${data.workouts.length} workouts`);
      }

      if (includeWorkouts && data.workoutExercises) {
        for (const we of data.workoutExercises) {
          await prisma.workoutExercise.upsert({
            where: { id: we.id },
            update: we,
            create: we,
          });
        }
        restored.push(`${data.workoutExercises.length} workout exercises`);
      }

      // Restore workout sessions
      if (includeWorkouts && data.workoutSessions) {
        for (const session of data.workoutSessions) {
          await prisma.workoutSession.upsert({
            where: { id: session.id },
            update: { ...session, userId: this.userId },
            create: { ...session, userId: this.userId },
          });
        }
        restored.push(`${data.workoutSessions.length} workout sessions`);
      }

      if (includeWorkouts && data.workoutSessionExercises) {
        for (const se of data.workoutSessionExercises) {
          await prisma.workoutSessionExercise.upsert({
            where: { id: se.id },
            update: se,
            create: se,
          });
        }
        restored.push(`${data.workoutSessionExercises.length} session exercises`);
      }

      if (includeWorkouts && data.workoutSets) {
        for (const set of data.workoutSets) {
          await prisma.workoutSet.upsert({
            where: { id: set.id },
            update: set,
            create: set,
          });
        }
        restored.push(`${data.workoutSets.length} workout sets`);
      }

      // Restore personal records
      if (includeWorkouts && data.personalRecords) {
        for (const pr of data.personalRecords) {
          await prisma.personalRecord.upsert({
            where: { id: pr.id },
            update: { ...pr, userId: this.userId },
            create: { ...pr, userId: this.userId },
          });
        }
        restored.push(`${data.personalRecords.length} personal records`);
      }

      // Restore measurements
      if (includeMeasurements && data.measurements) {
        for (const m of data.measurements) {
          await prisma.measurement.upsert({
            where: { id: m.id },
            update: { ...m, userId: this.userId },
            create: { ...m, userId: this.userId },
          });
        }
        restored.push(`${data.measurements.length} measurements`);
      }

      // Restore progress photos
      if (includePhotos && data.progressPhotos) {
        for (const photo of data.progressPhotos) {
          await prisma.progressPhoto.upsert({
            where: { id: photo.id },
            update: { ...photo, userId: this.userId },
            create: { ...photo, userId: this.userId },
          });
        }
        restored.push(`${data.progressPhotos.length} progress photos`);
      }

      // Restore cardio sessions
      if (includeLifestyle && data.cardioSessions) {
        for (const cs of data.cardioSessions) {
          await prisma.cardioSession.upsert({
            where: { id: cs.id },
            update: { ...cs, userId: this.userId },
            create: { ...cs, userId: this.userId },
          });
        }
        restored.push(`${data.cardioSessions.length} cardio sessions`);
      }

      // Restore steps entries
      if (includeLifestyle && data.stepsEntries) {
        for (const se of data.stepsEntries) {
          await prisma.stepsEntry.upsert({
            where: { userId_date: { userId: this.userId, date: se.date } },
            update: se,
            create: { ...se, userId: this.userId },
          });
        }
        restored.push(`${data.stepsEntries.length} steps entries`);
      }

      // Restore water entries
      if (includeLifestyle && data.waterEntries) {
        for (const we of data.waterEntries) {
          await prisma.waterEntry.upsert({
            where: { userId_date: { userId: this.userId, date: we.date } },
            update: we,
            create: { ...we, userId: this.userId },
          });
        }
        restored.push(`${data.waterEntries.length} water entries`);
      }

      // Restore sleep entries
      if (includeLifestyle && data.sleepEntries) {
        for (const se of data.sleepEntries) {
          await prisma.sleepEntry.upsert({
            where: { userId_date: { userId: this.userId, date: se.date } },
            update: se,
            create: { ...se, userId: this.userId },
          });
        }
        restored.push(`${data.sleepEntries.length} sleep entries`);
      }

      // Restore habits and completions
      if (includeLifestyle && data.habits) {
        for (const habit of data.habits) {
          await prisma.habit.upsert({
            where: { id: habit.id },
            update: { ...habit, userId: this.userId },
            create: { ...habit, userId: this.userId },
          });
        }
        restored.push(`${data.habits.length} habits`);
      }

      if (includeLifestyle && data.habitCompletions) {
        for (const hc of data.habitCompletions) {
          await prisma.habitCompletion.upsert({
            where: { id: hc.id },
            update: hc,
            create: hc,
          });
        }
        restored.push(`${data.habitCompletions.length} habit completions`);
      }

      // Restore creatine entries
      if (includeLifestyle && data.creatineEntries) {
        for (const ce of data.creatineEntries) {
          await prisma.creatineEntry.upsert({
            where: { userId_date: { userId: this.userId, date: ce.date } },
            update: ce,
            create: { ...ce, userId: this.userId },
          });
        }
        restored.push(`${data.creatineEntries.length} creatine entries`);
      }

      // Restore daily check-ins
      if (includeLifestyle && data.dailyCheckIns) {
        for (const ci of data.dailyCheckIns) {
          await prisma.dailyCheckIn.upsert({
            where: { userId_date: { userId: this.userId, date: ci.date } },
            update: ci,
            create: { ...ci, userId: this.userId },
          });
        }
        restored.push(`${data.dailyCheckIns.length} daily check-ins`);
      }

      // Restore social meals
      if (includeLifestyle && data.socialMeals) {
        for (const sm of data.socialMeals) {
          await prisma.socialMeal.upsert({
            where: { id: sm.id },
            update: { ...sm, userId: this.userId },
            create: { ...sm, userId: this.userId },
          });
        }
        restored.push(`${data.socialMeals.length} social meals`);
      }

      return { success: true, restored, errors };
    } catch (error) {
      errors.push(error instanceof Error ? error.message : 'Unknown error');
      return { success: false, restored, errors };
    }
  }

  private async clearUserData(): Promise<void> {
    await prisma.$transaction([
      prisma.workoutSet.deleteMany({ where: { sessionExercise: { session: { userId: this.userId } } } }),
      prisma.workoutSessionExercise.deleteMany({ where: { session: { userId: this.userId } } }),
      prisma.workoutSession.deleteMany({ where: { userId: this.userId } }),
      prisma.workoutRoutineExercise.deleteMany({ where: { routine: { userId: this.userId } } }),
      prisma.workoutRoutine.deleteMany({ where: { userId: this.userId } }),
      prisma.workoutExercise.deleteMany({ where: { workout: { userId: this.userId } } }),
      prisma.workout.deleteMany({ where: { userId: this.userId } }),
      prisma.personalRecord.deleteMany({ where: { userId: this.userId } }),
      prisma.mealFood.deleteMany({ where: { meal: { userId: this.userId } } }),
      prisma.meal.deleteMany({ where: { userId: this.userId } }),
      prisma.foodFavorite.deleteMany({ where: { userId: this.userId } }),
      prisma.recipeFood.deleteMany({ where: { recipe: { userId: this.userId } } }),
      prisma.recipe.deleteMany({ where: { userId: this.userId } }),
      prisma.food.deleteMany({ where: { userId: this.userId } }),
      prisma.measurement.deleteMany({ where: { userId: this.userId } }),
      prisma.progressPhoto.deleteMany({ where: { userId: this.userId } }),
      prisma.cardioSession.deleteMany({ where: { userId: this.userId } }),
      prisma.stepsEntry.deleteMany({ where: { userId: this.userId } }),
      prisma.waterEntry.deleteMany({ where: { userId: this.userId } }),
      prisma.sleepEntry.deleteMany({ where: { userId: this.userId } }),
      prisma.habitCompletion.deleteMany({ where: { habit: { userId: this.userId } } }),
      prisma.habit.deleteMany({ where: { userId: this.userId } }),
      prisma.creatineEntry.deleteMany({ where: { userId: this.userId } }),
      prisma.dailyCheckIn.deleteMany({ where: { userId: this.userId } }),
      prisma.socialMeal.deleteMany({ where: { userId: this.userId } }),
      prisma.exerciseConfig.deleteMany({ where: { userId: this.userId } }),
      prisma.settings.deleteMany({ where: { userId: this.userId } }),
    ]);
  }

  async getBackupInfo(): Promise<{ lastBackup?: Date; backupCount: number; totalSize: string }> {
    // This would need a backup metadata table - for now return placeholder
    return { backupCount: 0, totalSize: '0 KB' };
  }
}

export const backupService = new BackupService();
export { BackupService };