import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';

export const userService = {
  async getById(id: string) {
    return prisma.profile.findUnique({
      where: { id },
      include: {
        settings: true,
        _count: {
          select: {
            workouts: true,
            meals: true,
            measurements: true,
            progressPhotos: true,
          },
        },
      },
    });
  },

  async getDefault() {
    return prisma.profile.findFirst({
      where: { isActive: true },
      include: {
        settings: true,
      },
    });
  },

  async create(data: Prisma.ProfileCreateInput) {
    return prisma.profile.create({ data });
  },

  async update(id: string, data: Prisma.ProfileUpdateInput) {
    return prisma.profile.update({ where: { id }, data });
  },

  async upsertDefault(data: Prisma.ProfileCreateInput) {
    return prisma.profile.upsert({
      where: { id: 'default-profile' },
      update: data,
      create: { id: 'default-profile', ...data },
    });
  },
};