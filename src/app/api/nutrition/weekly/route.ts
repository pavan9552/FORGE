import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { nutritionService } from '@/lib/services/nutrition';
import { addDays, startOfLocalDay, toDateKey } from '@/lib/dates';
import { parseDayKey } from '@/lib/services/nutrition';

const r1 = (n: number) => Math.round(n * 10) / 10;

/**
 * GET /api/nutrition/weekly?date=yyyy-mm-dd
 * Returns the 7 local days of the week (Sunday..Saturday) containing `date`
 * (default today), each summing ALL meals of that day.
 */
export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const { searchParams } = new URL(request.url);
    const dateParam = searchParams.get('date');
    const anchor = dateParam ? parseDayKey(dateParam) : new Date();
    if (!anchor) return NextResponse.json({ error: 'date must be yyyy-mm-dd' }, { status: 400 });

    const weekStart = startOfLocalDay(addDays(anchor, -anchor.getDay()));
    const [series, targets] = await Promise.all([
      nutritionService.getDailySeries(profileId, weekStart, 7),
      nutritionService.getTargets(profileId),
    ]);

    const days = series.map(d => ({
      ...d,
      targets,
      adherence: targets.calories > 0 ? Math.round((d.calories / targets.calories) * 100) : 0,
    }));

    // Averages over days that have at least one meal logged (empty days would drag averages to 0).
    const logged = days.filter(d => d.mealCount > 0);
    const n = logged.length || 1;
    const avg = (k: 'calories' | 'protein' | 'carbs' | 'fat' | 'fiber') => logged.reduce((s, d) => s + d[k], 0) / n;

    return NextResponse.json({
      weekStart: toDateKey(weekStart),
      weekEnd: toDateKey(addDays(weekStart, 6)),
      days,
      loggedDays: logged.length,
      averages: {
        calories: Math.round(avg('calories')),
        protein: r1(avg('protein')),
        carbs: r1(avg('carbs')),
        fat: r1(avg('fat')),
        fiber: r1(avg('fiber')),
      },
      targets,
    });
  });
}
