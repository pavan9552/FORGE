import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { lifestyleService } from '@/lib/services';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get('date');
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : undefined;
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    if (date) {
      const entry = await lifestyleService.getTodayWater(profileId, new Date(date));
      return NextResponse.json(entry);
    }

    const entries = await lifestyleService.getWater(profileId, {
      take: limit,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
    });
    return NextResponse.json(entries);
  });
}

export async function POST(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    try {
      const body = await request.json();
      const { date, amount, goal } = body;
      const entry = await lifestyleService.upsertWater(profileId, new Date(date), amount, goal);
      return NextResponse.json(entry, { status: 201 });
    } catch (error) {
      console.error('Error creating water entry:', error);
      return NextResponse.json({ error: 'Failed to create water entry' }, { status: 500 });
    }
  });
}