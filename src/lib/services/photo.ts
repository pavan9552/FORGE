import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';
import { toDateKey } from '@/lib/dates';

export const photoService = {
  async getAll(profileId: string, options?: {
    type?: string;
    startDate?: Date;
    endDate?: Date;
    take?: number;
    skip?: number;
  }) {
    const where: Prisma.ProgressPhotoWhereInput = { profileId };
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

  async getLatestByType(profileId: string, type: string) {
    return prisma.progressPhoto.findFirst({
      where: { profileId, type },
      orderBy: { date: 'desc' },
    });
  },

  async create(profileId: string, data: Prisma.ProgressPhotoUncheckedCreateInput) {
    return prisma.progressPhoto.create({ data: { ...data, profileId } });
  },

  async update(id: string, data: Prisma.ProgressPhotoUpdateInput) {
    return prisma.progressPhoto.update({ where: { id }, data });
  },

  async delete(id: string) {
    return prisma.progressPhoto.delete({ where: { id } });
  },

  async getComparisonPair(profileId: string, type: string, date1: Date, date2: Date) {
    const [photo1, photo2] = await Promise.all([
      prisma.progressPhoto.findFirst({
        where: { profileId, type, date: { lte: date1 } },
        orderBy: { date: 'desc' },
      }),
      prisma.progressPhoto.findFirst({
        where: { profileId, type, date: { lte: date2 } },
        orderBy: { date: 'desc' },
      }),
    ]);
    return { photo1, photo2 };
  },

  async getStats(profileId: string) {
    const [total, byType] = await Promise.all([
      prisma.progressPhoto.count({ where: { profileId } }),
      prisma.progressPhoto.groupBy({
        by: ['type'],
        where: { profileId },
        _count: { type: true },
      }),
    ]);

    return {
      total,
      byType: byType.reduce((acc, t) => ({ ...acc, [t.type]: t._count.type }), {}),
    };
  },

  // Body Transformation Dashboard
  async getTimeline(profileId: string, startDate?: Date, endDate?: Date) {
    const where: Prisma.ProgressPhotoWhereInput = { profileId };
    if (startDate || endDate) {
      where.date = {
        ...(startDate ? { gte: startDate } : {}),
        ...(endDate ? { lte: endDate } : {}),
      };
    }

    const photos = await prisma.progressPhoto.findMany({
      where,
      orderBy: { date: 'asc' },
      select: {
        id: true,
        type: true,
        label: true,
        url: true,
        thumbnailUrl: true,
        date: true,
        weight: true,
        bodyFat: true,
        tags: true,
      },
    });

    // Group by date
    const grouped: Record<string, typeof photos> = {};
    for (const photo of photos) {
      const dateKey = toDateKey(photo.date);
      if (!grouped[dateKey]) grouped[dateKey] = [];
      grouped[dateKey].push(photo);
    }

    return Object.entries(grouped)
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([date, photos]) => ({ date, photos }));
  },

  async getComparisonPhotos(profileId: string, type: string, fromDate: Date, toDate: Date) {
    const [fromPhoto, toPhoto] = await Promise.all([
      prisma.progressPhoto.findFirst({
        where: { profileId, type, date: { lte: fromDate } },
        orderBy: { date: 'desc' },
      }),
      prisma.progressPhoto.findFirst({
        where: { profileId, type, date: { lte: toDate } },
        orderBy: { date: 'desc' },
      }),
    ]);

    return { from: fromPhoto, to: toPhoto };
  },

  async getAvailableTypes(profileId: string) {
    const types = await prisma.progressPhoto.findMany({
      where: { profileId },
      distinct: ['type'],
      select: { type: true, label: true },
      orderBy: { type: 'asc' },
    });

    return types.map(t => ({ type: t.type, label: t.label || t.type.charAt(0).toUpperCase() + t.type.slice(1) }));
  },
};