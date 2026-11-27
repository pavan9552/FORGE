import { NextRequest, NextResponse } from 'next/server';
import { withUser } from '@/lib/api-utils';
import { fatlossService } from '@/lib/services';

export async function GET(request: NextRequest) {
  return withUser(request, async (userId) => {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type'); // dashboard, trend, weekly
    const days = searchParams.get('days') ? parseInt(searchParams.get('days')!) : 90;
    const weekOffset = searchParams.get('weekOffset') ? parseInt(searchParams.get('weekOffset')!) : 0;

    if (type === 'trend') {
      const data = await fatlossService.getTrendAnalysis(userId, days);
      return NextResponse.json(data);
    }

    if (type === 'weekly') {
      const data = await fatlossService.getWeeklyReport(userId, weekOffset);
      return NextResponse.json(data);
    }

    // Default: dashboard
    const data = await fatlossService.getDashboard(userId);
    return NextResponse.json(data);
  });
}