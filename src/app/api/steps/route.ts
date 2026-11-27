import { NextRequest, NextResponse } from 'next/server';
import { withUser } from '@/lib/api-utils';
import { lifestyleService } from '@/lib/services';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  return withUser(request, async (userId) => {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get('date');
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : undefined;
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const stats = searchParams.get('stats');
    const typeBreakdown = searchParams.get('typeBreakdown');

    if (stats === 'weekly') {
      const data = await lifestyleService.getWeeklySteps(userId);
      return NextResponse.json(data);
    }

    if (stats === 'monthly') {
      const data = await lifestyleService.getMonthlySteps(userId);
      return NextResponse.json(data);
    }

    if (date) {
      const entry = await lifestyleService.getTodaySteps(userId, new Date(date));
      return NextResponse.json(entry);
    }

    const entries = await lifestyleService.getSteps(userId, {
      take: limit,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
    });
    return NextResponse.json(entries);
  });
}

export async function POST(request: NextRequest) {
  return withUser(request, async (userId) => {
    try {
      const body = await request.json();
      const { date, steps, goal } = body;
      const entry = await lifestyleService.upsertSteps(userId, new Date(date), steps, goal);
      return NextResponse.json(entry, { status: 201 });
    } catch (error) {
      console.error('Error creating steps entry:', error);
      return NextResponse.json({ error: 'Failed to create steps entry' }, { status: 500 });
    }
  });
}