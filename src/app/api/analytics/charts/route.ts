import { NextRequest, NextResponse } from 'next/server';
import { withUser } from '@/lib/api-utils';
import { analyticsService } from '@/lib/services/analytics';
import { headers } from 'next/headers';

export async function GET(request: NextRequest) {
  // Force dynamic by reading headers
  headers();
  return withUser(request, async (userId) => {
    try {
      const { searchParams } = new URL(request.url);
      const metric = searchParams.get('metric') || 'weight';
      const range = (searchParams.get('range') as '7d' | '30d' | '90d' | '6m' | '1y' | 'custom') || '30d';
      const customStart = searchParams.get('start') ? new Date(searchParams.get('start')!) : undefined;
      const customEnd = searchParams.get('end') ? new Date(searchParams.get('end')!) : undefined;

      const validMetrics = ['weight', 'bodyFat', 'workouts', 'volume', 'calories', 'protein', 'steps', 'sleep', 'water'];
      if (!validMetrics.includes(metric)) {
        return NextResponse.json(
          { error: `Invalid metric. Valid metrics: ${validMetrics.join(', ')}` },
          { status: 400 }
        );
      }

      const data = await analyticsService.getChartData(userId, metric, range, customStart, customEnd);
      return NextResponse.json({ metric, range, data });
    } catch (error) {
      console.error('Error fetching chart data:', error);
      return NextResponse.json(
        { error: 'Failed to fetch chart data' },
        { status: 500 }
      );
    }
  });
}