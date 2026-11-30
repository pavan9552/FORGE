import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { cardioService } from '@/lib/services';
import { CARDIO_TYPES, CardioValidationError, parseCardioInput } from '@/lib/services/cardio';
import { parseDateKey, endOfLocalDay, isDateKey } from '@/lib/dates';
import { prisma } from '@/lib/prisma';

function parseRangeDate(value: string | null, end: boolean): Date | undefined {
  if (!value) return undefined;
  const d = parseDateKey(value);
  if (!d) return undefined;
  return end && isDateKey(value) ? endOfLocalDay(d) : d;
}

export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const limitRaw = searchParams.get('limit');
    const limit = limitRaw ? Math.min(500, Math.max(1, parseInt(limitRaw, 10) || 50)) : undefined;
    const startDate = parseRangeDate(searchParams.get('startDate'), false);
    const endDate = parseRangeDate(searchParams.get('endDate'), true);
    const stats = searchParams.get('stats');

    if (stats === 'weekly') {
      return NextResponse.json(await cardioService.getWeeklyStats(profileId));
    }
    if (stats === 'monthly') {
      return NextResponse.json(await cardioService.getMonthlyStats(profileId));
    }
    if (stats === 'all') {
      return NextResponse.json(await cardioService.getStats(profileId));
    }
    if (searchParams.get('typeBreakdown') === 'true') {
      return NextResponse.json(await cardioService.getTypeBreakdown(profileId, startDate, endDate));
    }

    if (type && !(CARDIO_TYPES as readonly string[]).includes(type)) {
      return NextResponse.json({ error: 'Unknown cardio type' }, { status: 400 });
    }

    const sessions = await cardioService.getAll(profileId, {
      type: type ?? undefined,
      take: limit,
      startDate,
      endDate,
    });
    return NextResponse.json(sessions);
  });
}

export async function POST(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }
    try {
      const input = parseCardioInput(body, false);
      const profile = await prisma.profile.findUnique({ where: { id: profileId }, select: { weight: true } });
      const session = await cardioService.create(profileId, input, profile?.weight);
      return NextResponse.json(session, { status: 201 });
    } catch (error) {
      if (error instanceof CardioValidationError) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      throw error;
    }
  });
}
