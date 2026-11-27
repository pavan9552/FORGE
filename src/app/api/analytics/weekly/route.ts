import { NextRequest, NextResponse } from 'next/server';
import { withUser } from '@/lib/api-utils';
import { analyticsService } from '@/lib/services/analytics';
import { headers } from 'next/headers';

export async function GET(request: NextRequest) {
  return withUser(request, async (userId) => {
    // Force dynamic by reading headers
    headers();
    try {
      const { searchParams } = new URL(request.url);
      const range = (searchParams.get('range') as '7d' | '30d' | '90d' | '6m' | '1y' | 'custom') || '7d';
      const customStart = searchParams.get('start') ? new Date(searchParams.get('start')!) : undefined;
      const customEnd = searchParams.get('end') ? new Date(searchParams.get('end')!) : undefined;

      const report = await analyticsService.generateWeeklyReport(userId, range, customStart, customEnd);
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