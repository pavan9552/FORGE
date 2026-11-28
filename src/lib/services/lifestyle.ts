import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';

export const lifestyleService = {
  // Steps
  async getSteps(profileId: string, options?: {
    startDate?: Date;
    endDate?: Date;
    take?: number;
  }) {
    const where: Prisma.StepsEntryWhereInput = { profileId };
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

  async getTodaySteps(profileId: string, date = new Date()) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);

    return prisma.stepsEntry.findFirst({
      where: { profileId, date: { gte: start, lte: end } },
    });
  },

  async upsertSteps(profileId: string, date: Date, steps: number, goal = 10000) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);

    return prisma.stepsEntry.upsert({
      where: { profileId_date: { profileId, date: start } },
      update: { steps, goal },
      create: { profileId, date: start, steps, goal },
    });
  },

  async getStepsStats(profileId: string, startDate?: Date, endDate?: Date) {
    const where: Prisma.StepsEntryWhereInput = { profileId };
    if (startDate || endDate) {
      where.date = {
        ...(startDate ? { gte: startDate } : {}),
        ...(endDate ? { lte: endDate } : {}),
      };
    }

    const entries = await prisma.stepsEntry.findMany({
      where,
      orderBy: { date: 'asc' },
      select: { date: true, steps: true, goal: true },
    });

    if (entries.length === 0) {
      return {
        totalSteps: 0,
        avgSteps: 0,
        totalDays: 0,
        daysOverGoal: 0,
        bestDay: null,
        weeklyAvg: 0,
        trend: 'stable' as 'up' | 'down' | 'stable',
      };
    }

    const totalSteps = entries.reduce((a, e) => a + e.steps, 0);
    const avgSteps = Math.round(totalSteps / entries.length);
    const daysOverGoal = entries.filter(e => e.steps >= e.goal).length;
    const bestDay = entries.reduce((a, e) => e.steps > (a?.steps ?? 0) ? e : a, entries[0]);

    // Weekly average (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const lastWeek = entries.filter(e => e.date >= sevenDaysAgo);
    const weeklyAvg = lastWeek.length > 0
      ? Math.round(lastWeek.reduce((a, e) => a + e.steps, 0) / lastWeek.length)
      : 0;

    // Trend analysis (compare first half vs second half)
    const mid = Math.floor(entries.length / 2);
    const firstHalf = entries.slice(0, mid);
    const secondHalf = entries.slice(mid);
    const firstAvg = firstHalf.length > 0
      ? firstHalf.reduce((a, e) => a + e.steps, 0) / firstHalf.length
      : 0;
    const secondAvg = secondHalf.length > 0
      ? secondHalf.reduce((a, e) => a + e.steps, 0) / secondHalf.length
      : 0;

    let trend: 'up' | 'down' | 'stable' = 'stable';
    if (secondAvg > firstAvg * 1.05) trend = 'up';
    else if (secondAvg < firstAvg * 0.95) trend = 'down';

    return {
      totalSteps,
      avgSteps,
      totalDays: entries.length,
      daysOverGoal,
      bestDay: bestDay ? { date: bestDay.date, steps: bestDay.steps } : null,
      weeklyAvg,
      trend,
    };
  },

  async getWeeklySteps(profileId: string) {
    const startOfWeek = new Date();
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
    startOfWeek.setHours(0, 0, 0, 0);
    return this.getStepsStats(profileId, startOfWeek);
  },

  async getMonthlySteps(profileId: string) {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    return this.getStepsStats(profileId, startOfMonth);
  },

  // Water
  async getWater(profileId: string, options?: {
    startDate?: Date;
    endDate?: Date;
    take?: number;
  }) {
    const where: Prisma.WaterEntryWhereInput = { profileId };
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

  async getTodayWater(profileId: string, date = new Date()) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);

    return prisma.waterEntry.findFirst({
      where: { profileId, date: { gte: start, lte: end } },
    });
  },

  async upsertWater(profileId: string, date: Date, amount: number, goal = 3.0) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);

    return prisma.waterEntry.upsert({
      where: { profileId_date: { profileId, date: start } },
      update: { amount, goal },
      create: { profileId, date: start, amount, goal },
    });
  },

  async addWater(profileId: string, date: Date, amount: number) {
    const existing = await this.getTodayWater(profileId, date);
    const newAmount = (existing?.amount ?? 0) + amount;
    return this.upsertWater(profileId, date, newAmount, existing?.goal ?? 3.0);
  },

  // Sleep
  async getSleep(profileId: string, options?: {
    startDate?: Date;
    endDate?: Date;
    take?: number;
  }) {
    const where: Prisma.SleepEntryWhereInput = { profileId };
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

  async getTodaySleep(profileId: string, date = new Date()) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);

    return prisma.sleepEntry.findFirst({
      where: { profileId, date: { gte: start, lte: end } },
    });
  },

  async upsertSleep(profileId: string, data: Prisma.SleepEntryUncheckedCreateInput) {
    const start = new Date(data.date ?? new Date());
    start.setHours(0, 0, 0, 0);

    const { profileId: _, ...rest } = data;
    return prisma.sleepEntry.upsert({
      where: { profileId_date: { profileId, date: start } },
      update: rest,
      create: { profileId, ...rest, date: start },
    });
  },

  // Habits
  async getHabits(profileId: string, activeOnly = true) {
    return prisma.habit.findMany({
      where: { profileId, ...(activeOnly ? { isActive: true } : {}) },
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

  async createHabit(profileId: string, data: Prisma.HabitUncheckedCreateInput) {
    return prisma.habit.create({ data: { ...data, profileId } });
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
  async getCreatine(profileId: string, options?: {
    startDate?: Date;
    endDate?: Date;
    take?: number;
  }) {
    const where: Prisma.CreatineEntryWhereInput = { profileId };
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

  async getTodayCreatine(profileId: string, date = new Date()) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);

    return prisma.creatineEntry.findFirst({
      where: { profileId, date: { gte: start, lte: end } },
    });
  },

  async upsertCreatine(profileId: string, date: Date, amount = 5, taken = true) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);

    return prisma.creatineEntry.upsert({
      where: { profileId_date: { profileId, date: start } },
      update: { amount, taken },
      create: { profileId, date: start, amount, taken },
    });
  },

  // Daily Check-in
  async getDailyCheckIns(profileId: string, options?: {
    startDate?: Date;
    endDate?: Date;
    take?: number;
  }) {
    const where: Prisma.DailyCheckInWhereInput = { profileId };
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

  async getTodayCheckIn(profileId: string, date = new Date()) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);

    return prisma.dailyCheckIn.findFirst({
      where: { profileId, date: { gte: start, lte: end } },
    });
  },

  async upsertCheckIn(profileId: string, data: Prisma.DailyCheckInUncheckedCreateInput) {
    const start = new Date(data.date ?? new Date());
    start.setHours(0, 0, 0, 0);

    // Calculate readiness score
    const fields = ['mood', 'energy', 'stress', 'soreness', 'motivation', 'appetite', 'digestion'];
    const values = fields.map(f => data[f as keyof typeof data] as number | undefined).filter(v => v !== undefined);
    const readinessScore = values.length > 0
      ? Math.round((values.reduce((a, b) => a + b, 0) / values.length / 10) * 100)
      : null;

    const { profileId: _, ...rest } = data;
    return prisma.dailyCheckIn.upsert({
      where: { profileId_date: { profileId, date: start } },
      update: { ...rest, readinessScore },
      create: { profileId, ...rest, date: start, readinessScore },
    });
  },

  // Social Meals
  async getSocialMeals(profileId: string, options?: {
    startDate?: Date;
    endDate?: Date;
    take?: number;
  }) {
    const where: Prisma.SocialMealWhereInput = { profileId };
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

  async createSocialMeal(profileId: string, data: Prisma.SocialMealUncheckedCreateInput) {
    const { date, ...rest } = data;
    return prisma.socialMeal.create({
      data: {
        ...rest,
        profileId,
        date: date ? new Date(date) : new Date()
      }
    });
  },

  async updateSocialMeal(id: string, data: Prisma.SocialMealUpdateInput) {
    return prisma.socialMeal.update({ where: { id }, data });
  },

  async deleteSocialMeal(id: string) {
    return prisma.socialMeal.delete({ where: { id } });
  },
};