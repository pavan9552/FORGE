import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { lifestyleService, lifestyleGuard, readLifestyleJson, parseHabitInput } from '@/lib/services/lifestyle';

export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const { searchParams } = new URL(request.url);
    const activeOnly = searchParams.get('activeOnly') !== 'false';
    const habits = await lifestyleService.getHabits(profileId, activeOnly);
    return NextResponse.json(habits);
  });
}

/** Returns the created habit including its (empty) `completions` array. */
export async function POST(request: NextRequest) {
  return withProfile(request, (profileId) => lifestyleGuard(async () => {
    const data = parseHabitInput(await readLifestyleJson(request), false);
    const habit = await lifestyleService.createHabit(profileId, data);
    return NextResponse.json(habit, { status: 201 });
  }));
}
