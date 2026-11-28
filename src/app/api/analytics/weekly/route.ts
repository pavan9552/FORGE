import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { analyticsService } from '@/lib/services/analytics';

export async function GET(request: NextRequest) {
  // Force dynamic by accessing request.url
  request.url;
  return withProfile(request, async (profileId) => {
    try {
      const { searchParams } = new URL(request.url);
      const range = (searchParams.get('range') as '7d' | '30d' | '90d' | '6m' | '1y' | 'custom') || '7d';
      const customStart = searchParams.get('start') ? new Date(searchParams.get('start')!) : undefined;
      const customEnd = searchParams.get('end') ? new Date(searchParams.get('end')!) : undefined;

      const report = await analyticsService.generateWeeklyReport(profileId, range, customStart, customEnd);
      return NextResponse.json(report);
    } catch (error) {
      console.error('Error generating weekly report:', error);
      return NextResponse.json(
        { error: 'Failed to generate weekly report' },
        { status: 500 }
      );
    }
  });
}