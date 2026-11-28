import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { nutritionService } from '@/lib/services';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const { searchParams } = new URL(request.url);
    const dateParam = searchParams.get('date');
    const date = dateParam ? new Date(dateParam) : new Date();

    const totals = await nutritionService.getDailyTotals(profileId, date);

    // Also get settings for targets
    const settings = await prisma.settings.findUnique({ where: { profileId } });

    return NextResponse.json({
      date: date.toISOString().split('T')[0],
      totals,
      targets: settings ? {
        calories: settings.targetCalories ?? 2500,
        protein: settings.targetProtein ?? 180,
        carbs: settings.targetCarbs ?? 250,
        fat: settings.targetFat ?? 85,
        fiber: settings.targetFiber ?? 30,
      } : {
        calories: 2500,
        protein: 180,
        carbs: 250,
        fat: 85,
        fiber: 30,
      },
    });
  });
}