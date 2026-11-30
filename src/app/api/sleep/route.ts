import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import {
  lifestyleService,
  lifestyleGuard,
  readLifestyleJson,
  parseLifestyleDay,
  parseLifestyleRange,
  parseLifestyleLimit,
  parseSleepInput,
} from '@/lib/services/lifestyle';

export async function GET(request: NextRequest) {
  return withProfile(request, (profileId) => lifestyleGuard(async () => {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get('date');

    if (date) {
      const entry = await lifestyleService.getTodaySleep(profileId, parseLifestyleDay(date));
      return NextResponse.json(entry);
    }

    const entries = await lifestyleService.getSleep(profileId, {
      take: parseLifestyleLimit(searchParams.get('limit')),
      startDate: parseLifestyleRange(searchParams.get('startDate'), 'start'),
      endDate: parseLifestyleRange(searchParams.get('endDate'), 'end'),
    });
    return NextResponse.json(entries);
  }));
}

/**
 * POST { date: yyyy-mm-dd (wake-up day), bedTime: ISO, wakeTime: ISO, quality?, hrv?, rhr?, deepSleep?, remSleep?, lightSleep?, awakeTime?, notes? }
 * Upserts the entry for that day; duration is computed server-side.
 */
export async function POST(request: NextRequest) {
  return withProfile(request, (profileId) => lifestyleGuard(async () => {
    const { data, date } = parseSleepInput(await readLifestyleJson(request), false);
    const entry = await lifestyleService.upsertSleep(profileId, date!, {
      ...data,
      bedTime: data.bedTime!,
      wakeTime: data.wakeTime!,
    });
    return NextResponse.json(entry, { status: 201 });
  }));
}
