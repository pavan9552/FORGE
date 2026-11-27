import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';

export const exerciseService = {
  async getAll(userId?: string, options?: {
    category?: string;
    search?: string;
    take?: number;
    skip?: number;
  }) {
    const where: Prisma.ExerciseWhereInput = {
      ...(userId ? { OR: [{ userId }, { userId: null }] } : { userId: null }),
      ...(options?.category ? { category: options.category } : {}),
      ...(options?.search ? {
        name: { contains: options.search },
      } : {}),
    };

    return prisma.exercise.findMany({
      where,
      take: options?.take,
      skip: options?.skip,
      orderBy: [{ isCustom: 'asc' }, { category: 'asc' }, { name: 'asc' }],
      include: {
        exerciseConfigs: userId ? { where: { userId } } : false,
      },
    });
  },

  async getById(id: string) {
    return prisma.exercise.findUnique({
      where: { id },
      include: {
        exerciseConfigs: true,
        personalRecords: { orderBy: { date: 'desc' }, take: 5 },
      },
    });
  },

  async getCategories() {
    return prisma.exercise.groupBy({
      by: ['category'],
      _count: { category: true },
      orderBy: { _count: { category: 'desc' } },
    });
  },

  async create(data: Prisma.ExerciseCreateInput) {
    return prisma.exercise.create({ data });
  },

  async update(id: string, data: Prisma.ExerciseUpdateInput) {
    return prisma.exercise.update({ where: { id }, data });
  },

  async delete(id: string) {
    return prisma.exercise.delete({ where: { id } });
  },

  async getConfig(userId: string, exerciseId: string) {
    return prisma.exerciseConfig.findUnique({
      where: { userId_exerciseId: { userId, exerciseId } },
    });
  },

  async upsertConfig(userId: string, exerciseId: string, data: Prisma.ExerciseConfigUncheckedCreateInput) {
    const { userId: _, exerciseId: __, ...rest } = data;
    return prisma.exerciseConfig.upsert({
      where: { userId_exerciseId: { userId, exerciseId } },
      update: rest,
      create: { userId, exerciseId, ...rest },
    });
  },

  async getAllConfigs(userId: string) {
    return prisma.exerciseConfig.findMany({
      where: { userId },
      include: { exercise: true },
      orderBy: { sortOrder: 'asc' },
    });
  },

  async search(userId: string, query: string, options?: {
    category?: string;
    equipment?: string;
    limit?: number;
  }) {
    return prisma.exercise.findMany({
      where: {
        OR: [
          { userId: null }, // Built-in exercises
          { userId }, // User's custom exercises
        ],
        AND: [
          query ? { name: { contains: query } } : {},
          options?.category ? { category: options.category } : {},
          options?.equipment ? { equipment: options.equipment } : {},
        ],
      },
      take: options?.limit ?? 20,
      orderBy: [
        { isCustom: 'asc' }, // Built-in first
        { name: 'asc' },
      ],
      include: {
        exerciseConfigs: { where: { userId } },
      },
    });
  },

  async getByCategory(userId: string, category: string) {
    return prisma.exercise.findMany({
      where: {
        category,
        OR: [{ userId: null }, { userId }],
      },
      orderBy: { name: 'asc' },
      include: {
        exerciseConfigs: { where: { userId } },
      },
    });
  },

  async getFavorites(userId: string) {
    return prisma.exerciseConfig.findMany({
      where: { userId, isFavorite: true },
      include: { exercise: true },
      orderBy: { sortOrder: 'asc' },
    });
  },

  async toggleFavorite(userId: string, exerciseId: string, isFavorite: boolean) {
    return prisma.exerciseConfig.upsert({
      where: { userId_exerciseId: { userId, exerciseId } },
      update: { isFavorite },
      create: { userId, exerciseId, isFavorite },
    });
  },
};