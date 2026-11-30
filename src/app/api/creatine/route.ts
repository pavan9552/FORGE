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
  parseLifestyleBool,
} from '@/lib/services/lifestyle';

export async function GET(request: NextRequest) {
  return withProfile(request, (profileId) => lifestyleGuard(async () => {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get('date');

    if (date) {
      const entry = await lifestyleService.getTodayCreatine(profileId, parseLifestyleDay(date));
      return NextResponse.json(entry);
    }

    const entries = await lifestyleService.getCreatine(profileId, {
      take: parseLifestyleLimit(searchParams.get('limit')),
      startDate: parseLifestyleRange(searchParams.get('startDate'), 'start'),
      endDate: parseLifestyleRange(searchParams.get('endDate'), 'end'),
    });
    return NextResponse.json(entries);
  }));
}

/** POST { date: yyyy-mm-dd, amount? (g, default 5), taken? (default true) } */
export async function POST(request: NextRequest) {
  return withProfile(request, (profileId) => lifestyleGuard(async () => {
    const input = asLifestyleBody(await readLifestyleJson(request));
    const date = parseLifestyleDay(input.date);
    const amount = parseLifestyleNumber(input, 'amount', { min: 0, max: 50 }) ?? 5;
    const taken = parseLifestyleBool(input, 'taken') ?? true;
    const entry = await lifestyleService.upsertCreatine(profileId, date, amount, taken);
    return NextResponse.json(entry, { status: 201 });
  }));
}
