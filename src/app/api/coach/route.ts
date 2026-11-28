import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { generateCoachInsights, getWeeklySummary } from '@/lib/services/coach';
import { headers } from 'next/headers';

export async function GET(request: NextRequest) {
  // Force dynamic by reading headers
  headers();
  return withProfile(request, async (profileId) => {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || 'insights';
    const days = searchParams.get('days') ? parseInt(searchParams.get('days')!) : 30;
    const includeProgressions = searchParams.get('includeProgressions') !== 'false';

    try {
      if (type === 'summary') {
        const summary = await getWeeklySummary(profileId);
        return NextResponse.json(summary);
      }

      const result = await generateCoachInsights(profileId, { days, includeProgressions });
      return NextResponse.json(result);
    } catch (error) {
      console.error('Error generating coach insights:', error);
      return NextResponse.json(
        { error: 'Failed to generate coach insights' },
        { status: 500 }
      );
    }
  });
}