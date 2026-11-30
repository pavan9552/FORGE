import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { fatlossService } from '@/lib/services';

export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type'); // dashboard, trend, weekly
    const days = searchParams.get('days') ? parseInt(searchParams.get('days')!, 10) : 90;
    const weekOffset = searchParams.get('weekOffset') ? parseInt(searchParams.get('weekOffset')!, 10) : 0; // 0 = this week, -1 = last week

    if (type === 'trend') {
      const data = await fatlossService.getTrendAnalysis(profileId, days);
      return NextResponse.json(data);
    }

    if (type === 'weekly') {
      const data = await fatlossService.getWeeklyReport(profileId, weekOffset);
      return NextResponse.json(data);
    }

    // Default: dashboard
    const data = await fatlossService.getDashboard(profileId);
    return NextResponse.json(data);
  });
}