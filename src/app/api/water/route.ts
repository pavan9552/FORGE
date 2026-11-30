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
  LifestyleInputError,
} from '@/lib/services/lifestyle';

export async function GET(request: NextRequest) {
  return withProfile(request, (profileId) => lifestyleGuard(async () => {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get('date');

    if (date) {
      const entry = await lifestyleService.getTodayWater(profileId, parseLifestyleDay(date));
      return NextResponse.json(entry);
    }

    const entries = await lifestyleService.getWater(profileId, {
      take: parseLifestyleLimit(searchParams.get('limit')),
      startDate: parseLifestyleRange(searchParams.get('startDate'), 'start'),
      endDate: parseLifestyleRange(searchParams.get('endDate'), 'end'),
    });
    return NextResponse.json(entries);
  }));
}

/**
 * POST { date: 'yyyy-mm-dd', delta: liters }          -> atomically add (negative = undo/remove)
 * POST { date: 'yyyy-mm-dd', amount?: liters, goal?: liters } -> set day total and/or goal
 */
export async function POST(request: NextRequest) {
  return withProfile(request, (profileId) => lifestyleGuard(async () => {
    const input = asLifestyleBody(await readLifestyleJson(request));
    const date = parseLifestyleDay(input.date);
    const delta = parseLifestyleNumber(input, 'delta', { min: -20, max: 20 });
    const amount = parseLifestyleNumber(input, 'amount', { min: 0, max: 20 });
    const goal = parseLifestyleNumber(input, 'goal', { min: 0.1, max: 20 });

    if (delta !== undefined && delta !== null) {
      if (amount !== undefined) throw new LifestyleInputError('Send either delta or amount, not both');
      if (delta === 0) throw new LifestyleInputError('delta must not be 0');
      let entry = await lifestyleService.addWater(profileId, date, delta);
      if (goal != null) entry = await lifestyleService.upsertWater(profileId, date, undefined, goal);
      return NextResponse.json(entry, { status: 201 });
    }
    if (amount == null && goal == null) {
      throw new LifestyleInputError('Provide delta, amount or goal');
    }
    const entry = await lifestyleService.upsertWater(profileId, date, amount ?? undefined, goal ?? undefined);
    return NextResponse.json(entry, { status: 201 });
  }));
}
