import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import {
  nutritionService, readJsonObject, optString, nutritionErrorResponse, NutritionError,
} from '@/lib/services/nutrition';

export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    return NextResponse.json(await nutritionService.getCategories(profileId));
  });
}

export async function POST(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    try {
      const body = await readJsonObject(request);
      const name = optString(body, 'name', 100);
      if (!name) throw new NutritionError('name is required', 400);
      const category = await nutritionService.createCategory(profileId, {
        name,
        icon: optString(body, 'icon', 16) || null,
        color: optString(body, 'color', 32) || null,
      });
      return NextResponse.json(category, { status: 201 });
    } catch (error) {
      if ((error as { code?: string })?.code === 'P2002') {
        return NextResponse.json({ error: 'A category with this name already exists' }, { status: 409 });
      }
      const { body, status } = nutritionErrorResponse(error, 'Failed to create food category');
      return NextResponse.json(body, { status });
    }
  });
}
