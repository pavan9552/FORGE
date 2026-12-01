import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';

export const exerciseService = {
  async getAll(profileId?: string, options?: {
    category?: string;
    search?: string;
    take?: number;
    skip?: number;
  }) {
    const where: Prisma.ExerciseWhereInput = {
      ...(profileId ? { OR: [{ profileId }, { profileId: null }] } : { profileId: null }),
      ...(options?.category ? { category: options.category } : {}),
      ...(options?.search ? {
        name: { contains: options.search, mode: 'insensitive' },
      } : {}),
    };

    return prisma.exercise.findMany({
      where,
      take: options?.take,
      skip: options?.skip,
      orderBy: [{ isCustom: 'asc' }, { category: 'asc' }, { name: 'asc' }],
      include: {
        exerciseConfigs: profileId ? { where: { profileId } } : false,
      },
    });
  },

  /**
   * Fetch an exercise visible to `profileId` (built-in or owned), including only
   * that profile's config and personal records. Returns null if not visible.
   */
  async getById(id: string, profileId: string) {
    const exercise = await prisma.exercise.findUnique({
      where: { id },
      include: {
        exerciseConfigs: { where: { profileId } },
        personalRecords: { where: { profileId }, orderBy: { date: 'desc' }, take: 5 },
      },
    });
    if (!exercise || (exercise.profileId !== null && exercise.profileId !== profileId)) return null;
    return exercise;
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

  async getConfig(profileId: string, exerciseId: string) {
    return prisma.exerciseConfig.findUnique({
      where: { profileId_exerciseId: { profileId, exerciseId } },
    });
  },

  async upsertConfig(profileId: string, exerciseId: string, data: Prisma.ExerciseConfigUncheckedCreateInput) {
    const { profileId: _, exerciseId: __, ...rest } = data;
    return prisma.exerciseConfig.upsert({
      where: { profileId_exerciseId: { profileId, exerciseId } },
      update: rest,
      create: { profileId, exerciseId, ...rest },
    });
  },

  async getAllConfigs(profileId: string) {
    return prisma.exerciseConfig.findMany({
      where: { profileId },
      include: { exercise: true },
      orderBy: { sortOrder: 'asc' },
    });
  },

  async search(profileId: string, query: string, options?: {
    category?: string;
    equipment?: string;
    limit?: number;
  }) {
    return prisma.exercise.findMany({
      where: {
        OR: [
          { profileId: null }, // Built-in exercises
          { profileId }, // User's custom exercises
        ],
        AND: [
          query ? { name: { contains: query, mode: 'insensitive' } } : {},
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
        exerciseConfigs: { where: { profileId } },
      },
    });
  },

  async getByCategory(profileId: string, category: string) {
    return prisma.exercise.findMany({
      where: {
        category,
        OR: [{ profileId: null }, { profileId }],
      },
      orderBy: { name: 'asc' },
      include: {
        exerciseConfigs: { where: { profileId } },
      },
    });
  },

  async getFavorites(profileId: string) {
    return prisma.exerciseConfig.findMany({
      where: { profileId, isFavorite: true },
      include: { exercise: true },
      orderBy: { sortOrder: 'asc' },
    });
  },

  async toggleFavorite(profileId: string, exerciseId: string, isFavorite: boolean) {
    return prisma.exerciseConfig.upsert({
      where: { profileId_exerciseId: { profileId, exerciseId } },
      update: { isFavorite },
      create: { profileId, exerciseId, isFavorite },
    });
  },
};