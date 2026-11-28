import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { cardioService } from '@/lib/services';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : undefined;
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const stats = searchParams.get('stats');
    const typeBreakdown = searchParams.get('typeBreakdown');

    if (stats === 'weekly') {
      const data = await cardioService.getWeeklyStats(profileId);
      return NextResponse.json(data);
    }

    if (stats === 'monthly') {
      const data = await cardioService.getMonthlyStats(profileId);
      return NextResponse.json(data);
    }

    if (typeBreakdown === 'true') {
      const data = await cardioService.getTypeBreakdown(profileId, startDate ? new Date(startDate) : undefined, endDate ? new Date(endDate) : undefined);
      return NextResponse.json(data);
    }

    const sessions = await cardioService.getAll(profileId, {
      type: type ?? undefined,
      take: limit,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
    });
    return NextResponse.json(sessions);
  });
}

export async function POST(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    try {
      const body = await request.json();
      // Get profile weight for calorie estimation
      const profile = await prisma.profile.findUnique({ where: { id: profileId } });
      const session = await cardioService.create(profileId, { ...body, userWeight: profile?.weight ?? undefined });
      return NextResponse.json(session, { status: 201 });
    } catch (error) {
      console.error('Error creating cardio session:', error);
      return NextResponse.json({ error: 'Failed to create cardio session' }, { status: 500 });
    }
  });
}