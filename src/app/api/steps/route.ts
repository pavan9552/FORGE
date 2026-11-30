import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import {
  lifestyleService,
  lifestyleGuard,
  readLifestyleJson,
  asLifestyleBody,
  parseLifestyleDay,
  parseLifestyleRange,
  parseLifestyleLimit,
  parseLifestyleNumber,
} from '@/lib/services/lifestyle';

export async function GET(request: NextRequest) {
  return withProfile(request, (profileId) => lifestyleGuard(async () => {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get('date');
    const stats = searchParams.get('stats');

    if (stats === 'weekly') return NextResponse.json(await lifestyleService.getWeeklySteps(profileId));
    if (stats === 'monthly') return NextResponse.json(await lifestyleService.getMonthlySteps(profileId));

    if (date) {
      const entry = await lifestyleService.getTodaySteps(profileId, parseLifestyleDay(date));
      return NextResponse.json(entry);
    }

    const entries = await lifestyleService.getSteps(profileId, {
      take: parseLifestyleLimit(searchParams.get('limit')),
      startDate: parseLifestyleRange(searchParams.get('startDate'), 'start'),
      endDate: parseLifestyleRange(searchParams.get('endDate'), 'end'),
    });
    return NextResponse.json(entries);
  }));
}

/** POST { date: yyyy-mm-dd, steps, goal? } sets the day's step count (goal defaults to profile targetSteps). */
export async function POST(request: NextRequest) {
  return withProfile(request, (profileId) => lifestyleGuard(async () => {
    const input = asLifestyleBody(await readLifestyleJson(request));
    const date = parseLifestyleDay(input.date);
    const steps = parseLifestyleNumber(input, 'steps', { min: 0, max: 200000, int: true, required: true })!;
    const goal = parseLifestyleNumber(input, 'goal', { min: 1, max: 200000, int: true }) ?? undefined;
    const entry = await lifestyleService.upsertSteps(profileId, date, steps, goal);
    return NextResponse.json(entry, { status: 201 });
  }));
}
