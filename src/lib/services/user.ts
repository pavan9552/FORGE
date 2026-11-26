import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';

export const userService = {
  async getById(id: string) {
    return prisma.user.findUnique({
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
    return prisma.user.findFirst({
      include: {
        settings: true,
      },
    });
  },

  async create(data: Prisma.UserCreateInput) {
    return prisma.user.create({ data });
  },

  async update(id: string, data: Prisma.UserUpdateInput) {
    return prisma.user.update({ where: { id }, data });
  },

  async upsertDefault(data: Prisma.UserCreateInput) {
    return prisma.user.upsert({
      where: { id: 'default-user' },
      update: data,
      create: { id: 'default-user', ...data },
    });
  },
};