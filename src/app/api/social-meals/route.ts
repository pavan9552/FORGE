import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { lifestyleService } from '@/lib/services';
import { readJsonObject, parseSocialMealInput, nutritionErrorResponse } from '@/lib/services/nutrition';
import { endOfLocalDay } from '@/lib/dates';
import { parseDayKey } from '@/lib/services/nutrition';

export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const { searchParams } = new URL(request.url);
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : undefined;
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    const meals = await lifestyleService.getSocialMeals(profileId, {
      take: limit,
      startDate: startDate ? parseDayKey(startDate) ?? undefined : undefined,
      endDate: endDate ? (() => { const d = parseDayKey(endDate); return d ? endOfLocalDay(d) : undefined; })() : undefined,
    });
    return NextResponse.json(meals);
  });
}

export async function POST(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    try {
      const body = await readJsonObject(request);
      const data = parseSocialMealInput(body, false);
      const meal = await lifestyleService.createSocialMeal(profileId, { ...data, name: data.name!, profileId });
      return NextResponse.json(meal, { status: 201 });
    } catch (error) {
      const { body, status } = nutritionErrorResponse(error, 'Failed to create social meal');
      return NextResponse.json(body, { status });
    }
  });
}