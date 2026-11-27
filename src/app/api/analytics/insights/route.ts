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
      const range = (searchParams.get('range') as '7d' | '30d' | '90d' | '6m' | '1y' | 'custom') || '30d';
      const customStart = searchParams.get('start') ? new Date(searchParams.get('start')!) : undefined;
      const customEnd = searchParams.get('end') ? new Date(searchParams.get('end')!) : undefined;

      const period = analyticsService.getDateRange(range, customStart, customEnd);

      // Generate both weekly and monthly reports to get comprehensive insights
      const [weekly, monthly] = await Promise.all([
        analyticsService.generateWeeklyReport(userId, range, customStart, customEnd),
        analyticsService.generateMonthlyReport(userId, range, customStart, customEnd),
      ]);

      const allInsights = [...weekly.insights, ...monthly.insights];

      // Categorize insights
      const facts = allInsights.filter(i => i.type === 'fact');
      const trends = allInsights.filter(i => i.type === 'trend');
      const estimates = allInsights.filter(i => i.type === 'estimate');
      const recommendations = allInsights.filter(i => i.type === 'recommendation');

      // Sort recommendations by priority
      const priorityOrder = { high: 0, medium: 1, low: 2 };
      recommendations.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);

      return NextResponse.json({
        period,
        facts,
        trends,
        estimates,
        recommendations,
        all: allInsights,
      });
    } catch (error) {
      console.error('Error generating insights:', error);
      return NextResponse.json(
        { error: 'Failed to generate insights' },
        { status: 500 }
      );
    }
  });
}