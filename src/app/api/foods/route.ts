import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import {
  nutritionService, readJsonObject, parseFoodInput, nutritionErrorResponse,
} from '@/lib/services/nutrition';
import type { Prisma } from '@prisma/client';

/** Built-in foods + this profile's custom foods (never other profiles' custom foods). */
export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search')?.trim() || undefined;
    const categoryId = searchParams.get('categoryId') || undefined;
    const isCustomParam = searchParams.get('isCustom');
    const limitParam = searchParams.get('limit');
    const limit = limitParam ? parseInt(limitParam, 10) : undefined;
    if (limit !== undefined && (!Number.isFinite(limit) || limit < 0)) {
      return NextResponse.json({ error: 'limit must be a non-negative integer' }, { status: 400 });
    }

    const foods = await nutritionService.getFoods(profileId, {
      search,
      categoryId,
      // Only filter when the param is present.
      isCustom: isCustomParam === null ? undefined : isCustomParam === 'true',
      take: limit,
    });
    return NextResponse.json(foods);
  });
}

export async function POST(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    try {
      const body = await readJsonObject(request);
      const data = await parseFoodInput(profileId, body, false);
      const food = await nutritionService.createFood(profileId, data as Prisma.FoodUncheckedCreateInput);
      return NextResponse.json(food, { status: 201 });
    } catch (error) {
      if ((error as { code?: string })?.code === 'P2002') {
        return NextResponse.json({ error: 'A food with this barcode already exists' }, { status: 409 });
      }
      const { body, status } = nutritionErrorResponse(error, 'Failed to create food');
      return NextResponse.json(body, { status });
    }
  });
}
