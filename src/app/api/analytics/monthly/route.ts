import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { analyticsService } from '@/lib/services/analytics';
import { parseRangeParams } from '../_params';

export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const parsed = parseRangeParams(new URL(request.url).searchParams, '30d');
    if (parsed instanceof NextResponse) return parsed;
    const report = await analyticsService.generateMonthlyReport(profileId, parsed.range, parsed.start, parsed.end);
    return NextResponse.json(report);
  });
}
