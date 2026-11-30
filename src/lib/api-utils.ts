import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { unstable_rethrow } from 'next/navigation';

// Default profile ID for local-first app
export const DEFAULT_PROFILE_ID = 'default-profile';

export async function getDefaultProfile() {
  let profile = await prisma.profile.findUnique({ where: { id: DEFAULT_PROFILE_ID } });
  if (!profile) {
    // Create default user first
    let user = await prisma.user.findFirst();
    if (!user) {
      user = await prisma.user.create({
        data: {
          id: 'default-user',
          name: 'Athlete',
          email: 'athlete@forge.local',
          height: 180,
          weight: 82.5,
          activityLevel: 'active',
          goal: 'muscle_gain',
        },
      });
    }

    profile = await prisma.profile.create({
      data: {
        id: DEFAULT_PROFILE_ID,
        userId: user.id,
        name: 'Main',
        age: 30,
        height: 180,
        weight: 82.5,
        fitnessGoal: 'muscle_gain',
        fitnessLevel: 'intermediate',
        activityLevel: 'active',
        targetCalories: 2500,
        targetProtein: 180,
        targetCarbs: 250,
        targetFat: 85,
        targetFiber: 30,
        targetSteps: 10000,
        targetWater: 3.0,
        targetSleep: 8.0,
        isActive: true,
      },
    });

    // Set as active profile
    await prisma.user.update({
      where: { id: user.id },
      data: { activeProfileId: profile.id },
    });
  }
  return profile;
}

export async function getActiveProfile() {
  const user = await prisma.user.findFirst({
    include: { activeProfile: true },
  });

  if (user?.activeProfile) {
    return user.activeProfile;
  }

  // Fallback to default profile
  return getDefaultProfile();
}

export function handleError(error: unknown) {
  console.error('API Error:', error);
  if (error instanceof Error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
  return NextResponse.json(
    { error: 'An unknown error occurred' },
    { status: 500 }
  );
}

export async function withProfile<T>(
  request: NextRequest,
  handler: (profileId: string) => Promise<NextResponse>
) {
  try {
    const profile = await getActiveProfile();
    // `await` is required so async errors thrown by the handler reach handleError.
    return await handler(profile.id);
  } catch (error) {
    // Let Next.js control-flow signals (prerender bail-out, notFound, redirect)
    // propagate instead of turning them into 500 responses.
    unstable_rethrow(error);
    return handleError(error);
  }
}