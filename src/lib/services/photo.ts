import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';

export const photoService = {
  async getAll(userId: string, options?: {
    type?: string;
    startDate?: Date;
    endDate?: Date;
    take?: number;
    skip?: number;
  }) {
    const where: Prisma.ProgressPhotoWhereInput = { userId };
    if (options?.type) where.type = options.type;
    if (options?.startDate || options?.endDate) {
      where.date = {
        ...(options.startDate ? { gte: options.startDate } : {}),
        ...(options.endDate ? { lte: options.endDate } : {}),
      };
    }

    return prisma.progressPhoto.findMany({
      where,
      take: options?.take,
      skip: options?.skip,
      orderBy: { date: 'desc' },
    });
  },

  async getById(id: string) {
    return prisma.progressPhoto.findUnique({ where: { id } });
  },

  async getLatestByType(userId: string, type: string) {
    return prisma.progressPhoto.findFirst({
      where: { userId, type },
      orderBy: { date: 'desc' },
    });
  },

  async create(userId: string, data: Prisma.ProgressPhotoUncheckedCreateInput) {
    return prisma.progressPhoto.create({ data: { ...data, userId } });
  },

  async update(id: string, data: Prisma.ProgressPhotoUpdateInput) {
    return prisma.progressPhoto.update({ where: { id }, data });
  },

  async delete(id: string) {
    return prisma.progressPhoto.delete({ where: { id } });
  },

  async getComparisonPair(userId: string, type: string, date1: Date, date2: Date) {
    const [photo1, photo2] = await Promise.all([
      prisma.progressPhoto.findFirst({
        where: { userId, type, date: { lte: date1 } },
        orderBy: { date: 'desc' },
      }),
      prisma.progressPhoto.findFirst({
        where: { userId, type, date: { lte: date2 } },
        orderBy: { date: 'desc' },
      }),
    ]);
    return { photo1, photo2 };
  },

  async getStats(userId: string) {
    const [total, byType] = await Promise.all([
      prisma.progressPhoto.count({ where: { userId } }),
      prisma.progressPhoto.groupBy({
        by: ['type'],
        where: { userId },
        _count: { type: true },
      }),
    ]);

    return {
      total,
      byType: byType.reduce((acc, t) => ({ ...acc, [t.type]: t._count.type }), {}),
    };
  },
};