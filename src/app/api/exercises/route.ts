import { NextRequest, NextResponse } from 'next/server';
import { withUser } from '@/lib/api-utils';
import { exerciseService } from '@/lib/services';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  return withUser(request, async (userId) => {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category') ?? undefined;
    const search = searchParams.get('search') ?? undefined;
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : undefined;

    const where: any = {
      ...(userId ? { OR: [{ userId }, { userId: null }] } : { userId: null }),
      ...(category ? { category } : {}),
      ...(search ? { name: { contains: search } } : {}),
    };

    const exercises = await prisma.exercise.findMany({
      where,
      take: limit,
      orderBy: [{ isCustom: 'asc' }, { category: 'asc' }, { name: 'asc' }],
      include: {
        exerciseConfigs: userId ? { where: { userId } } : false,
        _count: {
          select: {
            workoutRoutineExercises: true,
            workoutSessionExercises: true,
          },
        },
      },
    });
    return NextResponse.json(exercises);
  });
}

export async function POST(request: NextRequest) {
  return withUser(request, async (userId) => {
    try {
      const body = await request.json();
      const exercise = await prisma.exercise.create({
        data: { ...body, userId },
      });
      return NextResponse.json(exercise, { status: 201 });
    } catch (error) {
      console.error('Error creating exercise:', error);
      return NextResponse.json({ error: 'Failed to create exercise' }, { status: 500 });
    }
  });
}