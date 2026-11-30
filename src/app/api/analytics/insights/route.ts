import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { analyticsService, type Insight } from '@/lib/services/analytics';
import { parseRangeParams } from '../_params';

export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const parsed = parseRangeParams(new URL(request.url).searchParams, '30d');
    if (parsed instanceof NextResponse) return parsed;

    // Both generators run over the SAME selected range; they overlap (e.g. weight trend),
    // so merge and de-duplicate by type + label.
    const [periodReport, longReport] = await Promise.all([
      analyticsService.generateWeeklyReport(profileId, parsed.range, parsed.start, parsed.end),
      analyticsService.generateMonthlyReport(profileId, parsed.range, parsed.start, parsed.end),
    ]);

    const seen = new Set<string>();
    const all: Insight[] = [];
    for (const insight of [...periodReport.insights, ...longReport.insights]) {
      const key = `${insight.type}:${insight.label.toLowerCase()}`;
      if (seen.has(key)) continue;
      seen.add(key);
      all.push(insight);
    }

    const facts = all.filter((i) => i.type === 'fact');
    const trends = all.filter((i) => i.type === 'trend');
    const estimates = all.filter((i) => i.type === 'estimate');
    const recommendations = all.filter((i) => i.type === 'recommendation');
    const priorityOrder = { high: 0, medium: 1, low: 2 } as const;
    recommendations.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);

    return NextResponse.json({ period: periodReport.period, facts, trends, estimates, recommendations, all });
  });
}
