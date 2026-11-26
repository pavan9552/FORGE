import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';

export const lifestyleService = {
  // Steps
  async getSteps(userId: string, options?: {
    startDate?: Date;
    endDate?: Date;
    take?: number;
  }) {
    const where: Prisma.StepsEntryWhereInput = { userId };
    if (options?.startDate || options?.endDate) {
      where.date = {
        ...(options.startDate ? { gte: options.startDate } : {}),
        ...(options.endDate ? { lte: options.endDate } : {}),
      };
    }

    return prisma.stepsEntry.findMany({
      where,
      take: options?.take,
      orderBy: { date: 'desc' },
    });
  },

  async getTodaySteps(userId: string, date = new Date()) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);

    return prisma.stepsEntry.findFirst({
      where: { userId, date: { gte: start, lte: end } },
    });
  },

  async upsertSteps(userId: string, date: Date, steps: number, goal = 10000) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);

    return prisma.stepsEntry.upsert({
      where: { userId_date: { userId, date: start } },
      update: { steps, goal },
      create: { userId, date: start, steps, goal },
    });
  },

  // Water
  async getWater(userId: string, options?: {
    startDate?: Date;
    endDate?: Date;
    take?: number;
  }) {
    const where: Prisma.WaterEntryWhereInput = { userId };
    if (options?.startDate || options?.endDate) {
      where.date = {
        ...(options.startDate ? { gte: options.startDate } : {}),
        ...(options.endDate ? { lte: options.endDate } : {}),
      };
    }

    return prisma.waterEntry.findMany({
      where,
      take: options?.take,
      orderBy: { date: 'desc' },
    });
  },

  async getTodayWater(userId: string, date = new Date()) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);

    return prisma.waterEntry.findFirst({
      where: { userId, date: { gte: start, lte: end } },
    });
  },

  async upsertWater(userId: string, date: Date, amount: number, goal = 3.0) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);

    return prisma.waterEntry.upsert({
      where: { userId_date: { userId, date: start } },
      update: { amount, goal },
      create: { userId, date: start, amount, goal },
    });
  },

  async addWater(userId: string, date: Date, amount: number) {
    const existing = await this.getTodayWater(userId, date);
    const newAmount = (existing?.amount ?? 0) + amount;
    return this.upsertWater(userId, date, newAmount, existing?.goal ?? 3.0);
  },

  // Sleep
  async getSleep(userId: string, options?: {
    startDate?: Date;
    endDate?: Date;
    take?: number;
  }) {
    const where: Prisma.SleepEntryWhereInput = { userId };
    if (options?.startDate || options?.endDate) {
      where.date = {
        ...(options.startDate ? { gte: options.startDate } : {}),
        ...(options.endDate ? { lte: options.endDate } : {}),
      };
    }

    return prisma.sleepEntry.findMany({
      where,
      take: options?.take,
      orderBy: { date: 'desc' },
    });
  },

  async getTodaySleep(userId: string, date = new Date()) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);

    return prisma.sleepEntry.findFirst({
      where: { userId, date: { gte: start, lte: end } },
    });
  },

  async upsertSleep(userId: string, data: Prisma.SleepEntryUncheckedCreateInput) {
    const start = new Date(data.date ?? new Date());
    start.setHours(0, 0, 0, 0);

    const { userId: _, ...rest } = data;
    return prisma.sleepEntry.upsert({
      where: { userId_date: { userId, date: start } },
      update: rest,
      create: { userId, ...rest, date: start },
    });
  },

  // Habits
  async getHabits(userId: string, activeOnly = true) {
    return prisma.habit.findMany({
      where: { userId, ...(activeOnly ? { isActive: true } : {}) },
      orderBy: { createdAt: 'asc' },
      include: {
        completions: {
          where: {
            date: {
              gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
            },
          },
        },
      },
    });
  },

  async getHabitById(id: string) {
    return prisma.habit.findUnique({
      where: { id },
      include: { completions: { orderBy: { date: 'desc' } } },
    });
  },

  async createHabit(userId: string, data: Prisma.HabitUncheckedCreateInput) {
    return prisma.habit.create({ data: { ...data, userId } });
  },

  async updateHabit(id: string, data: Prisma.HabitUpdateInput) {
    return prisma.habit.update({ where: { id }, data });
  },

  async deleteHabit(id: string) {
    return prisma.habit.delete({ where: { id } });
  },

  async completeHabit(habitId: string, date: Date, count = 1, notes?: string) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);

    return prisma.habitCompletion.upsert({
      where: { habitId_date: { habitId, date: start } },
      update: { count, notes },
      create: { habitId, date: start, count, notes },
    });
  },

  async uncompleteHabit(habitId: string, date: Date) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);

    return prisma.habitCompletion.delete({
      where: { habitId_date: { habitId, date: start } },
    });
  },

  async getHabitStreak(habitId: string) {
    const completions = await prisma.habitCompletion.findMany({
      where: { habitId },
      orderBy: { date: 'desc' },
      select: { date: true },
    });

    let streak = 0;
    let currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);

    for (const completion of completions) {
      const completionDate = new Date(completion.date);
      completionDate.setHours(0, 0, 0, 0);
      const diffDays = Math.floor((currentDate.getTime() - completionDate.getTime()) / (1000 * 60 * 60 * 24));

      if (diffDays === streak) {
        streak++;
        currentDate.setDate(currentDate.getDate() - 1);
      } else if (diffDays > streak) {
        break;
      }
    }

    return streak;
  },

  // Creatine
  async getCreatine(userId: string, options?: {
    startDate?: Date;
    endDate?: Date;
    take?: number;
  }) {
    const where: Prisma.CreatineEntryWhereInput = { userId };
    if (options?.startDate || options?.endDate) {
      where.date = {
        ...(options.startDate ? { gte: options.startDate } : {}),
        ...(options.endDate ? { lte: options.endDate } : {}),
      };
    }

    return prisma.creatineEntry.findMany({
      where,
      take: options?.take,
      orderBy: { date: 'desc' },
    });
  },

  async getTodayCreatine(userId: string, date = new Date()) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);

    return prisma.creatineEntry.findFirst({
      where: { userId, date: { gte: start, lte: end } },
    });
  },

  async upsertCreatine(userId: string, date: Date, amount = 5, taken = true) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);

    return prisma.creatineEntry.upsert({
      where: { userId_date: { userId, date: start } },
      update: { amount, taken },
      create: { userId, date: start, amount, taken },
    });
  },

  // Daily Check-in
  async getDailyCheckIns(userId: string, options?: {
    startDate?: Date;
    endDate?: Date;
    take?: number;
  }) {
    const where: Prisma.DailyCheckInWhereInput = { userId };
    if (options?.startDate || options?.endDate) {
      where.date = {
        ...(options.startDate ? { gte: options.startDate } : {}),
        ...(options.endDate ? { lte: options.endDate } : {}),
      };
    }

    return prisma.dailyCheckIn.findMany({
      where,
      take: options?.take,
      orderBy: { date: 'desc' },
    });
  },

  async getTodayCheckIn(userId: string, date = new Date()) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);

    return prisma.dailyCheckIn.findFirst({
      where: { userId, date: { gte: start, lte: end } },
    });
  },

  async upsertCheckIn(userId: string, data: Prisma.DailyCheckInUncheckedCreateInput) {
    const start = new Date(data.date ?? new Date());
    start.setHours(0, 0, 0, 0);

    // Calculate readiness score
    const fields = ['mood', 'energy', 'stress', 'soreness', 'motivation', 'appetite', 'digestion'];
    const values = fields.map(f => data[f as keyof typeof data] as number | undefined).filter(v => v !== undefined);
    const readinessScore = values.length > 0
      ? Math.round((values.reduce((a, b) => a + b, 0) / values.length / 10) * 100)
      : null;

    const { userId: _, ...rest } = data;
    return prisma.dailyCheckIn.upsert({
      where: { userId_date: { userId, date: start } },
      update: { ...rest, readinessScore },
      create: { userId, ...rest, date: start, readinessScore },
    });
  },

  // Social Meals
  async getSocialMeals(userId: string, options?: {
    startDate?: Date;
    endDate?: Date;
    take?: number;
  }) {
    const where: Prisma.SocialMealWhereInput = { userId };
    if (options?.startDate || options?.endDate) {
      where.date = {
        ...(options.startDate ? { gte: options.startDate } : {}),
        ...(options.endDate ? { lte: options.endDate } : {}),
      };
    }

    return prisma.socialMeal.findMany({
      where,
      take: options?.take,
      orderBy: { date: 'desc' },
    });
  },

  async createSocialMeal(userId: string, data: Prisma.SocialMealUncheckedCreateInput) {
    return prisma.socialMeal.create({ data: { ...data, userId } });
  },

  async updateSocialMeal(id: string, data: Prisma.SocialMealUpdateInput) {
    return prisma.socialMeal.update({ where: { id }, data });
  },

  async deleteSocialMeal(id: string) {
    return prisma.socialMeal.delete({ where: { id } });
  },
};