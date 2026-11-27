import { NextRequest, NextResponse } from 'next/server';
import { withUser } from '@/lib/api-utils';
import { prisma } from '@/lib/prisma';

export async function POST(request: NextRequest) {
  return withUser(request, async (userId) => {
    try {
      const body = await request.json();
      const { exerciseId } = body;

      if (!exerciseId) {
        return NextResponse.json({ error: 'exerciseId is required' }, { status: 400 });
      }

      // Check if exercise exists
      const exercise = await prisma.exercise.findUnique({ where: { id: exerciseId } });
      if (!exercise) {
        return NextResponse.json({ error: 'Exercise not found' }, { status: 404 });
      }

      // Create or update exercise config with favorite flag
      const config = await prisma.exerciseConfig.upsert({
        where: { userId_exerciseId: { userId, exerciseId } },
        update: { isFavorite: true },
        create: { userId, exerciseId, isFavorite: true },
      });

      return NextResponse.json(config, { status: 201 });
    } catch (error) {
      console.error('Error adding exercise favorite:', error);
      return NextResponse.json({ error: 'Failed to add favorite' }, { status: 500 });
    }
  });
}

export async function DELETE(request: NextRequest) {
  return withUser(request, async (userId) => {
    try {
      const { searchParams } = new URL(request.url);
      const exerciseId = searchParams.get('exerciseId');

      if (!exerciseId) {
        return NextResponse.json({ error: 'exerciseId is required' }, { status: 400 });
      }

      const config = await prisma.exerciseConfig.findUnique({
        where: { userId_exerciseId: { userId, exerciseId } },
      });

      if (!config) {
        return NextResponse.json({ error: 'Config not found' }, { status: 404 });
      }

      await prisma.exerciseConfig.update({
        where: { userId_exerciseId: { userId, exerciseId } },
        data: { isFavorite: false },
      });

      return NextResponse.json({ success: true });
    } catch (error) {
      console.error('Error removing exercise favorite:', error);
      return NextResponse.json({ error: 'Failed to remove favorite' }, { status: 500 });
    }
  });
}