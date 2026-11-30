import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { analyticsService } from '@/lib/services/analytics';
import { parseDateKey } from '@/lib/dates';

/** GET /api/analytics/dashboard?date=yyyy-mm-dd — real values for one local day (default today). */
export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const raw = new URL(request.url).searchParams.get('date');
    const day = raw ? parseDateKey(raw) : new Date();
    if (!day) return NextResponse.json({ error: 'date must be yyyy-mm-dd' }, { status: 400 });
    const data = await analyticsService.getDashboard(profileId, day);
    return NextResponse.json(data);
  });
}
