import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { analyticsService } from '@/lib/services/analytics';
import { parseRangeParams } from '../_params';
import { toDateKey } from '@/lib/dates';

const VALID_METRICS = ['weight', 'bodyFat', 'workouts', 'volume', 'calories', 'protein', 'steps', 'sleep', 'water'];

export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const searchParams = new URL(request.url).searchParams;
    const metric = searchParams.get('metric') || 'weight';
    if (!VALID_METRICS.includes(metric)) {
      return NextResponse.json(
        { error: `Invalid metric. Valid metrics: ${VALID_METRICS.join(', ')}` },
        { status: 400 }
      );
    }
    const parsed = parseRangeParams(searchParams, '30d');
    if (parsed instanceof NextResponse) return parsed;
    const period = analyticsService.getDateRange(parsed.range, parsed.start, parsed.end);
    const data = await analyticsService.getChartData(profileId, metric, parsed.range, parsed.start, parsed.end);
    return NextResponse.json({ metric, range: parsed.range, start: toDateKey(period.start), end: toDateKey(period.end), data });
  });
}
