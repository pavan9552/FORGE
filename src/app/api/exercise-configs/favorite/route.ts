import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { prisma } from '@/lib/prisma';

export async function POST(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    try {
      const body = await request.json();
      const { exerciseId } = body;

      if (!exerciseId) {
        return NextResponse.json({ error: 'exerciseId is required' }, { status: 400 });
      }

      // Check if exercise exists
      const exercise = typeof exerciseId === 'string'
        ? await prisma.exercise.findFirst({ where: { id: exerciseId, OR: [{ profileId: null }, { profileId }] } })
        : null;
      if (!exercise) {
        return NextResponse.json({ error: 'Exercise not found' }, { status: 404 });
      }

      // Create or update exercise config with favorite flag
      const config = await prisma.exerciseConfig.upsert({
        where: { profileId_exerciseId: { profileId, exerciseId } },
        update: { isFavorite: true },
        create: { profileId, exerciseId, isFavorite: true },
      });

      return NextResponse.json(config, { status: 201 });
    } catch (error) {
      console.error('Error adding exercise favorite:', error);
      return NextResponse.json({ error: 'Failed to add favorite' }, { status: 500 });
    }
  });
}

export async function DELETE(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    try {
      // exerciseId may be sent as ?exerciseId= or in a JSON body.
      const { searchParams } = new URL(request.url);
      let exerciseId = searchParams.get('exerciseId');
      if (!exerciseId) {
        const body = await request.json().catch(() => null);
        if (body && typeof body.exerciseId === 'string') exerciseId = body.exerciseId;
      }

      if (!exerciseId) {
        return NextResponse.json({ error: 'exerciseId is required' }, { status: 400 });
      }

      const config = await prisma.exerciseConfig.findUnique({
        where: { profileId_exerciseId: { profileId, exerciseId } },
      });

      if (!config) {
        // Nothing stored means it is already not a favorite.
        return NextResponse.json({ success: true });
      }

      await prisma.exerciseConfig.update({
        where: { profileId_exerciseId: { profileId, exerciseId } },
        data: { isFavorite: false },
      });

      return NextResponse.json({ success: true });
    } catch (error) {
      console.error('Error removing exercise favorite:', error);
      return NextResponse.json({ error: 'Failed to remove favorite' }, { status: 500 });
    }
  });
}