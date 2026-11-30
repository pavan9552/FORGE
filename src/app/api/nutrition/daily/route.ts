import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { nutritionService } from '@/lib/services/nutrition';
import { toDateKey } from '@/lib/dates';
import { parseDayKey } from '@/lib/services/nutrition';

/**
 * GET /api/nutrition/daily?date=yyyy-mm-dd (local day; defaults to today)
 * -> { date, totals: { calories, protein, carbs, fat, fiber }, mealCount, targets }
 * `totals` is a single object summed over every meal on that local day.
 */
export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const { searchParams } = new URL(request.url);
    const dateParam = searchParams.get('date');
    const date = dateParam ? parseDayKey(dateParam) : new Date();
    if (!date) return NextResponse.json({ error: 'date must be yyyy-mm-dd' }, { status: 400 });

    const [{ mealCount, ...totals }, targets] = await Promise.all([
      nutritionService.getDailyTotals(profileId, date),
      nutritionService.getTargets(profileId),
    ]);

    return NextResponse.json({ date: toDateKey(date), totals, mealCount, targets });
  });
}
