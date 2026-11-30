import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import {
  lifestyleService,
  lifestyleGuard,
  readLifestyleJson,
  parseLifestyleDay,
  parseLifestyleRange,
  parseLifestyleLimit,
  parseCheckInInput,
  LifestyleInputError,
} from '@/lib/services/lifestyle';

export async function GET(request: NextRequest) {
  return withProfile(request, (profileId) => lifestyleGuard(async () => {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get('date');

    if (date) {
      const entry = await lifestyleService.getTodayCheckIn(profileId, parseLifestyleDay(date));
      return NextResponse.json(entry);
    }

    const entries = await lifestyleService.getDailyCheckIns(profileId, {
      take: parseLifestyleLimit(searchParams.get('limit')),
      startDate: parseLifestyleRange(searchParams.get('startDate'), 'start'),
      endDate: parseLifestyleRange(searchParams.get('endDate'), 'end'),
    });
    return NextResponse.json(entries);
  }));
}

/** POST { date: yyyy-mm-dd, mood?, energy?, stress?, soreness?, motivation?, appetite?, digestion? (1-10), notes? } */
export async function POST(request: NextRequest) {
  return withProfile(request, (profileId) => lifestyleGuard(async () => {
    const { data, date } = parseCheckInInput(await readLifestyleJson(request));
    if (Object.keys(data).length === 0) throw new LifestyleInputError('Provide at least one rating');
    const entry = await lifestyleService.upsertCheckIn(profileId, date ?? parseLifestyleDay(undefined), data);
    return NextResponse.json(entry, { status: 201 });
  }));
}
