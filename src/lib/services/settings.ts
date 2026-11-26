import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';

export const settingsService = {
  async get(userId: string) {
    return prisma.settings.findUnique({ where: { userId } });
  },

  async upsert(userId: string, data: Prisma.SettingsUpdateInput) {
    return prisma.settings.upsert({
      where: { userId },
      update: data,
      create: { userId, ...data } as Prisma.SettingsUncheckedCreateInput,
    });
  },

  async updateTheme(userId: string, theme: string) {
    return prisma.settings.upsert({
      where: { userId },
      update: { theme },
      create: { userId, theme },
    });
  },

  async updateUnits(userId: string, units: string) {
    return prisma.settings.upsert({
      where: { userId },
      update: { units },
      create: { userId, units },
    });
  },

  async updateNotifications(userId: string, notifications: boolean) {
    return prisma.settings.upsert({
      where: { userId },
      update: { notifications },
      create: { userId, notifications },
    });
  },
};