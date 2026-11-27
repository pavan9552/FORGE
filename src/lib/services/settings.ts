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

  async updateProfile(userId: string, profile: any) {
    return prisma.settings.upsert({
      where: { userId },
      update: { profile: JSON.stringify(profile) },
      create: { userId, profile: JSON.stringify(profile) },
    });
  },

  async updateUnitsPrefs(userId: string, units: any) {
    return prisma.settings.upsert({
      where: { userId },
      update: { unitsPrefs: JSON.stringify(units) },
      create: { userId, unitsPrefs: JSON.stringify(units) },
    });
  },

  async updateNotificationPrefs(userId: string, notifications: any) {
    return prisma.settings.upsert({
      where: { userId },
      update: { notificationPrefs: JSON.stringify(notifications) },
      create: { userId, notificationPrefs: JSON.stringify(notifications) },
    });
  },

  async updateAppearance(userId: string, appearance: any) {
    return prisma.settings.upsert({
      where: { userId },
      update: { appearance: JSON.stringify(appearance) },
      create: { userId, appearance: JSON.stringify(appearance) },
    });
  },
};