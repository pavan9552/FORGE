import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';

export const settingsService = {
  async get(profileId: string) {
    return prisma.settings.findUnique({ where: { profileId } });
  },

  async upsert(profileId: string, data: Prisma.SettingsUpdateInput) {
    return prisma.settings.upsert({
      where: { profileId },
      update: data,
      create: { profileId, ...data } as Prisma.SettingsUncheckedCreateInput,
    });
  },

  async updateTheme(profileId: string, theme: string) {
    return prisma.settings.upsert({
      where: { profileId },
      update: { theme },
      create: { profileId, theme },
    });
  },

  async updateUnits(profileId: string, units: string) {
    return prisma.settings.upsert({
      where: { profileId },
      update: { units },
      create: { profileId, units },
    });
  },

  async updateNotifications(profileId: string, notifications: boolean) {
    return prisma.settings.upsert({
      where: { profileId },
      update: { notifications },
      create: { profileId, notifications },
    });
  },

  async updateProfile(profileId: string, profile: any) {
    return prisma.settings.upsert({
      where: { profileId },
      update: { profileData: JSON.stringify(profile) },
      create: { profileId, profileData: JSON.stringify(profile) },
    });
  },

  async updateUnitsPrefs(profileId: string, units: any) {
    return prisma.settings.upsert({
      where: { profileId },
      update: { unitsPrefs: JSON.stringify(units) },
      create: { profileId, unitsPrefs: JSON.stringify(units) },
    });
  },

  async updateNotificationPrefs(profileId: string, notifications: any) {
    return prisma.settings.upsert({
      where: { profileId },
      update: { notificationPrefs: JSON.stringify(notifications) },
      create: { profileId, notificationPrefs: JSON.stringify(notifications) },
    });
  },

  async updateAppearance(profileId: string, appearance: any) {
    return prisma.settings.upsert({
      where: { profileId },
      update: { appearance: JSON.stringify(appearance) },
      create: { profileId, appearance: JSON.stringify(appearance) },
    });
  },
};