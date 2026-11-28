import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { nutritionService } from '@/lib/services';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const { searchParams } = new URL(request.url);
    const dateParam = searchParams.get('date');
    const startDate = dateParam ? new Date(dateParam) : new Date();
    // Start of week (Sunday)
    startDate.setDate(startDate.getDate() - startDate.getDay());
    startDate.setHours(0, 0, 0, 0);

    const weeklyTotalsMap = await nutritionService.getWeeklyTotals(profileId);

    // Get settings for targets
    const settings = await prisma.settings.findUnique({ where: { profileId } });
    const targets = {
      calories: settings?.targetCalories ?? 2500,
      protein: settings?.targetProtein ?? 180,
      carbs: settings?.targetCarbs ?? 250,
      fat: settings?.targetFat ?? 85,
      fiber: settings?.targetFiber ?? 30,
    };

    // Get daily totals for the week
    const dailyTotals = await nutritionService.getDailyTotals(profileId, startDate, new Date(startDate.getTime() + 6 * 24 * 60 * 60 * 1000));

    // Convert to array for last 7 days
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(startDate);
      d.setDate(d.getDate() + i);
      const key = d.toISOString().split('T')[0];
      const data = dailyTotals.find(dt => dt.date.toISOString().split('T')[0] === key) || { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };
      days.push({
        date: key,
        ...data,
        targets,
        adherence: targets.calories > 0 ? Math.round((data.calories / targets.calories) * 100) : 0,
      });
    }

    // Weekly averages
    const avgCalories = Math.round(days.reduce((sum, d) => sum + d.calories, 0) / 7);
    const avgProtein = Math.round((days.reduce((sum, d) => sum + d.protein, 0) / 7) * 10) / 10;
    const avgCarbs = Math.round((days.reduce((sum, d) => sum + d.carbs, 0) / 7) * 10) / 10;
    const avgFat = Math.round((days.reduce((sum, d) => sum + d.fat, 0) / 7) * 10) / 10;
    const avgFiber = Math.round((days.reduce((sum, d) => sum + (d.fiber ?? 0), 0) / 7) * 10) / 10;

    return NextResponse.json({
      weekStart: startDate.toISOString().split('T')[0],
      days,
      averages: { calories: avgCalories, protein: avgProtein, carbs: avgCarbs, fat: avgFat, fiber: avgFiber },
      targets,
    });
  });
}