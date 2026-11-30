import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { nutritionService, nutritionErrorResponse, NutritionError } from '@/lib/services/nutrition';
import { parseDayKey } from '@/lib/services/nutrition';

/** Duplicate one of the profile's meals. Optional body: { date: 'yyyy-mm-dd' }. */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    try {
      const { id } = await params;
      let date: Date | undefined;
      const text = await request.text();
      if (text.trim()) {
        let body: unknown;
        try {
          body = JSON.parse(text);
        } catch {
          throw new NutritionError('Request body must be valid JSON', 400);
        }
        const raw = body && typeof body === 'object' ? (body as Record<string, unknown>).date : undefined;
        if (raw !== undefined && raw !== null) {
          const parsed = parseDayKey(raw);
          if (!parsed) throw new NutritionError('date must be yyyy-mm-dd', 400);
          date = parsed;
        }
      }
      // duplicateMeal verifies the source meal belongs to this profile.
      const meal = await nutritionService.duplicateMeal(profileId, id, date);
      return NextResponse.json(meal, { status: 201 });
    } catch (error) {
      const { body, status } = nutritionErrorResponse(error, 'Failed to duplicate meal');
      return NextResponse.json(body, { status });
    }
  });
}
