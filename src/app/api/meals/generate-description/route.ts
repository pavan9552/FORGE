import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { generateMealDescription } from '@/lib/chat/tools';

/**
 * Generate AI-powered description for a meal or recipe.
 * Body: { foods: [{ name, amount, unit, calories, protein, carbs, fat }], name?, type? }
 */
export async function POST(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    try {
      const body = await request.json();

      if (!body.foods || !Array.isArray(body.foods) || body.foods.length === 0) {
        return NextResponse.json({ error: 'foods array is required with at least one item' }, { status: 400 });
      }

      const foods = body.foods.map((f: Record<string, unknown>) => ({
        name: typeof f.name === 'string' ? f.name : 'Unknown',
        amount: typeof f.amount === 'number' ? f.amount : 100,
        unit: typeof f.unit === 'string' ? f.unit : 'g',
        calories: typeof f.calories === 'number' ? f.calories : 0,
        protein: typeof f.protein === 'number' ? f.protein : 0,
        carbs: typeof f.carbs === 'number' ? f.carbs : 0,
        fat: typeof f.fat === 'number' ? f.fat : 0,
      }));

      const totalCalories = foods.reduce((sum: number, f: { calories: number }) => sum + f.calories, 0);
      const totalProtein = Math.round(foods.reduce((sum: number, f: { protein: number }) => sum + f.protein, 0) * 10) / 10;
      const totalCarbs = Math.round(foods.reduce((sum: number, f: { carbs: number }) => sum + f.carbs, 0) * 10) / 10;
      const totalFat = Math.round(foods.reduce((sum: number, f: { fat: number }) => sum + f.fat, 0) * 10) / 10;

      const description = await generateMealDescription(profileId, {
        name: typeof body.name === 'string' ? body.name : undefined,
        type: typeof body.type === 'string' ? body.type : undefined,
        foods,
        totalCalories,
        totalProtein,
        totalCarbs,
        totalFat,
      }, { signal: request.signal });

      return NextResponse.json({ description, totals: { calories: totalCalories, protein: totalProtein, carbs: totalCarbs, fat: totalFat } });
    } catch (error) {
      if (error instanceof Error && error.message.includes('Local AI')) {
        return NextResponse.json({ error: error.message, note: 'Local AI is not available — enable it in Settings → Local AI.' }, { status: 503 });
      }
      console.error('Generate description error:', error);
      return NextResponse.json({ error: error instanceof Error ? error.message : 'Failed to generate description' }, { status: 500 });
    }
  });
}