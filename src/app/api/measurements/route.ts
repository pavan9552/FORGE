import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { measurementService, parseMeasurementInput } from '@/lib/services/measurement';
import { parseDateKey, startOfLocalDay, endOfLocalDay } from '@/lib/dates';

function parseRange(searchParams: URLSearchParams) {
  const s = searchParams.get('startDate');
  const e = searchParams.get('endDate');
  const start = s ? parseDateKey(s) : null;
  const end = e ? parseDateKey(e) : null;
  return {
    startDate: start ? startOfLocalDay(start) : undefined,
    endDate: end ? endOfLocalDay(end) : undefined,
  };
}

function parsePositiveInt(value: string | null, fallback: number | undefined, max: number) {
  if (value === null) return fallback;
  const n = parseInt(value, 10);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.min(n, max);
}

export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const { searchParams } = new URL(request.url);
    const limit = parsePositiveInt(searchParams.get('limit'), undefined, 1000);
    const { startDate, endDate } = parseRange(searchParams);
    const stats = searchParams.get('stats');
    const type = searchParams.get('type'); // rollingAvg

    if (stats === 'weight') {
      return NextResponse.json(await measurementService.getWeightStats(profileId, startDate, endDate));
    }

    if (stats === 'bodyFat') {
      return NextResponse.json(await measurementService.getBodyFatStats(profileId, startDate, endDate));
    }

    if (type === 'rollingAvg') {
      const days = parsePositiveInt(searchParams.get('days'), 7, 365)!;
      const data = await measurementService.getWeightRollingAverage(profileId, days);
      return NextResponse.json({ rollingAvg: data });
    }

    // Newest first.
    const measurements = await measurementService.getAll(profileId, { take: limit, startDate, endDate });
    return NextResponse.json(measurements);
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
    const parsed = parseMeasurementInput(body, false);
    if ('error' in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });
    const measurement = await measurementService.create(profileId, parsed.data);
    return NextResponse.json(measurement, { status: 201 });
  });
}
