import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { lifestyleService } from '@/lib/services';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const { searchParams } = new URL(request.url);
    const activeOnly = searchParams.get('activeOnly') !== 'false';

    const habits = await lifestyleService.getHabits(profileId, activeOnly);
    return NextResponse.json(habits);
  });
}

export async function POST(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    try {
      const body = await request.json();
      const habit = await lifestyleService.createHabit(profileId, body);
      return NextResponse.json(habit, { status: 201 });
    } catch (error) {
      console.error('Error creating habit:', error);
      return NextResponse.json({ error: 'Failed to create habit' }, { status: 500 });
    }
  });
}