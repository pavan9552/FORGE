import { prisma } from '@/lib/prisma';

export interface ExportData {
  version: string;
  exportedAt: string;
  profileId: string;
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
    ]);

    return {
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      profileId: this.profileId,
      settings: settings ? { ...settings, profileId: undefined } : undefined,
      profile: settings?.profileData ? JSON.parse(settings.profileData) : undefined,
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

  async exportWeightHistoryCSV(profileId: string): Promise<CSVExportResult> {
    const measurements = await prisma.measurement.findMany({
      where: { profileId, weight: { not: null } },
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
        await this.clearProfileData(data.profileId || this.profileId);
        restored.push('Cleared existing data');
      }

      // Restore settings first
      if (includeSettings && data.settings) {
        await prisma.settings.upsert({
          where: { profileId: this.profileId },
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
            profileData: data.settings.profileData,
            unitsPrefs: data.settings.unitsPrefs,
            notificationPrefs: data.settings.notificationPrefs,
            appearance: data.settings.appearance,
          },
          create: {
            profileId: this.profileId,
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
            profileData: data.settings.profileData,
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
            create: { ...food, profileId: this.profileId },
          });
        }
        restored.push(`${data.foods.length} foods`);
      }

      // Restore recipes and recipe foods
      if (includeNutrition && data.recipes) {
        for (const recipe of data.recipes) {
          await prisma.recipe.upsert({
            where: { id: recipe.id },
            update: { ...recipe, profileId: this.profileId },
            create: { ...recipe, profileId: this.profileId },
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
            update: { ...meal, profileId: this.profileId },
            create: { ...meal, profileId: this.profileId },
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
            where: { profileId_foodId: { profileId: this.profileId, foodId: fav.foodId } },
            update: fav,
            create: { ...fav, profileId: this.profileId },
          });
        }
        restored.push(`${data.foodFavorites.length} food favorites`);
      }

      // Restore exercise configs
      if (includeSettings && data.exerciseConfigs) {
        for (const ec of data.exerciseConfigs) {
          await prisma.exerciseConfig.upsert({
            where: { profileId_exerciseId: { profileId: this.profileId, exerciseId: ec.exerciseId } },
            update: ec,
            create: { ...ec, profileId: this.profileId },
          });
        }
        restored.push(`${data.exerciseConfigs.length} exercise configs`);
      }

      // Restore workout routines
      if (includeWorkouts && data.workoutRoutines) {
        for (const routine of data.workoutRoutines) {
          await prisma.workoutRoutine.upsert({
            where: { id: routine.id },
            update: { ...routine, profileId: this.profileId },
            create: { ...routine, profileId: this.profileId },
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
            update: { ...workout, profileId: this.profileId },
            create: { ...workout, profileId: this.profileId },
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
            update: { ...session, profileId: this.profileId },
            create: { ...session, profileId: this.profileId },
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
            update: { ...pr, profileId: this.profileId },
            create: { ...pr, profileId: this.profileId },
          });
        }
        restored.push(`${data.personalRecords.length} personal records`);
      }

      // Restore measurements
      if (includeMeasurements && data.measurements) {
        for (const m of data.measurements) {
          await prisma.measurement.upsert({
            where: { id: m.id },
            update: { ...m, profileId: this.profileId },
            create: { ...m, profileId: this.profileId },
          });
        }
        restored.push(`${data.measurements.length} measurements`);
      }

      // Restore progress photos
      if (includePhotos && data.progressPhotos) {
        for (const photo of data.progressPhotos) {
          await prisma.progressPhoto.upsert({
            where: { id: photo.id },
            update: { ...photo, profileId: this.profileId },
            create: { ...photo, profileId: this.profileId },
          });
        }
        restored.push(`${data.progressPhotos.length} progress photos`);
      }

      // Restore cardio sessions
      if (includeLifestyle && data.cardioSessions) {
        for (const cs of data.cardioSessions) {
          await prisma.cardioSession.upsert({
            where: { id: cs.id },
            update: { ...cs, profileId: this.profileId },
            create: { ...cs, profileId: this.profileId },
          });
        }
        restored.push(`${data.cardioSessions.length} cardio sessions`);
      }

      // Restore steps entries
      if (includeLifestyle && data.stepsEntries) {
        for (const se of data.stepsEntries) {
          await prisma.stepsEntry.upsert({
            where: { profileId_date: { profileId: this.profileId, date: se.date } },
            update: se,
            create: { ...se, profileId: this.profileId },
          });
        }
        restored.push(`${data.stepsEntries.length} steps entries`);
      }

      // Restore water entries
      if (includeLifestyle && data.waterEntries) {
        for (const we of data.waterEntries) {
          await prisma.waterEntry.upsert({
            where: { profileId_date: { profileId: this.profileId, date: we.date } },
            update: we,
            create: { ...we, profileId: this.profileId },
          });
        }
        restored.push(`${data.waterEntries.length} water entries`);
      }

      // Restore sleep entries
      if (includeLifestyle && data.sleepEntries) {
        for (const se of data.sleepEntries) {
          await prisma.sleepEntry.upsert({
            where: { profileId_date: { profileId: this.profileId, date: se.date } },
            update: se,
            create: { ...se, profileId: this.profileId },
          });
        }
        restored.push(`${data.sleepEntries.length} sleep entries`);
      }

      // Restore habits and completions
      if (includeLifestyle && data.habits) {
        for (const habit of data.habits) {
          await prisma.habit.upsert({
            where: { id: habit.id },
            update: { ...habit, profileId: this.profileId },
            create: { ...habit, profileId: this.profileId },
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
            where: { profileId_date: { profileId: this.profileId, date: ce.date } },
            update: ce,
            create: { ...ce, profileId: this.profileId },
          });
        }
        restored.push(`${data.creatineEntries.length} creatine entries`);
      }

      // Restore daily check-ins
      if (includeLifestyle && data.dailyCheckIns) {
        for (const ci of data.dailyCheckIns) {
          await prisma.dailyCheckIn.upsert({
            where: { profileId_date: { profileId: this.profileId, date: ci.date } },
            update: ci,
            create: { ...ci, profileId: this.profileId },
          });
        }
        restored.push(`${data.dailyCheckIns.length} daily check-ins`);
      }

      // Restore social meals
      if (includeLifestyle && data.socialMeals) {
        for (const sm of data.socialMeals) {
          await prisma.socialMeal.upsert({
            where: { id: sm.id },
            update: { ...sm, profileId: this.profileId },
            create: { ...sm, profileId: this.profileId },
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

  private async clearProfileData(profileId: string): Promise<void> {
    await prisma.$transaction([
      prisma.workoutSet.deleteMany({ where: { sessionExercise: { session: { profileId } } } }),
      prisma.workoutSessionExercise.deleteMany({ where: { session: { profileId } } }),
      prisma.workoutSession.deleteMany({ where: { profileId } }),
      prisma.workoutRoutineExercise.deleteMany({ where: { routine: { profileId } } }),
      prisma.workoutRoutine.deleteMany({ where: { profileId } }),
      prisma.workoutExercise.deleteMany({ where: { workout: { profileId } } }),
      prisma.workout.deleteMany({ where: { profileId } }),
      prisma.personalRecord.deleteMany({ where: { profileId } }),
      prisma.mealFood.deleteMany({ where: { meal: { profileId } } }),
      prisma.meal.deleteMany({ where: { profileId } }),
      prisma.foodFavorite.deleteMany({ where: { profileId } }),
      prisma.recipeFood.deleteMany({ where: { recipe: { profileId } } }),
      prisma.recipe.deleteMany({ where: { profileId } }),
      prisma.food.deleteMany({ where: { profileId: profileId } }),
      prisma.measurement.deleteMany({ where: { profileId } }),
      prisma.progressPhoto.deleteMany({ where: { profileId } }),
      prisma.cardioSession.deleteMany({ where: { profileId } }),
      prisma.stepsEntry.deleteMany({ where: { profileId } }),
      prisma.waterEntry.deleteMany({ where: { profileId } }),
      prisma.sleepEntry.deleteMany({ where: { profileId } }),
      prisma.habitCompletion.deleteMany({ where: { habit: { profileId } } }),
      prisma.habit.deleteMany({ where: { profileId } }),
      prisma.creatineEntry.deleteMany({ where: { profileId } }),
      prisma.dailyCheckIn.deleteMany({ where: { profileId } }),
      prisma.socialMeal.deleteMany({ where: { profileId } }),
      prisma.exerciseConfig.deleteMany({ where: { profileId } }),
      prisma.settings.deleteMany({ where: { profileId } }),
    ]);
  }

  async getBackupInfo(profileId: string): Promise<{ lastBackup?: Date; backupCount: number; totalSize: string }> {
    // This would need a backup metadata table - for now return placeholder
    return { backupCount: 0, totalSize: '0 KB' };
  }
}

export { BackupService };