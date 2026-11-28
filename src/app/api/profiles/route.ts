import { NextRequest, NextResponse } from 'next/server';
import { withProfile, DEFAULT_PROFILE_ID } from '@/lib/api-utils';
import { prisma } from '@/lib/prisma';

const MAX_PROFILES = 10;

export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const user = await prisma.user.findFirst({
      where: { profiles: { some: { id: profileId } } },
      include: {
        profiles: {
          include: {
            settings: true,
            _count: {
              select: {
                workouts: true,
                meals: true,
                measurements: true,
                workoutSessions: true,
              },
            },
          },
          orderBy: { sortOrder: 'asc' },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const activeProfileId = user.activeProfileId;

    return NextResponse.json({
      profiles: user.profiles,
      activeProfileId,
    });
  });
}

export async function POST(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    try {
      const body = await request.json();
      const { name, avatar, age, height, weight, fitnessGoal, fitnessLevel, activityLevel, targetCalories, targetProtein, targetCarbs, targetFat, targetFiber, targetSteps, targetWater, targetSleep } = body;

      // Check profile limit
      const user = await prisma.user.findFirst({
        where: { profiles: { some: { id: profileId } } },
        include: { profiles: true },
      });

      if (!user) {
        return NextResponse.json({ error: 'User not found' }, { status: 404 });
      }

      if (user.profiles.length >= MAX_PROFILES) {
        return NextResponse.json(
          { error: `Maximum ${MAX_PROFILES} profiles allowed` },
          { status: 400 }
        );
      }

      // Create new profile
      const newProfile = await prisma.profile.create({
        data: {
          userId: user.id,
          name,
          avatar: avatar || '💪',
          age,
          height,
          weight,
          fitnessGoal,
          fitnessLevel,
          activityLevel: activityLevel || 'moderate',
          targetCalories,
          targetProtein,
          targetCarbs,
          targetFat,
          targetFiber,
          targetSteps: targetSteps || 10000,
          targetWater: targetWater || 3.0,
          targetSleep: targetSleep || 8.0,
          isActive: false,
          sortOrder: user.profiles.length,
        },
      });

      // Create default settings for new profile
      await prisma.settings.create({
        data: {
          profileId: newProfile.id,
          theme: 'dark',
          units: 'metric',
          language: 'en',
          notifications: true,
        },
      });

      return NextResponse.json(newProfile, { status: 201 });
    } catch (error) {
      console.error('Error creating profile:', error);
      return NextResponse.json({ error: 'Failed to create profile' }, { status: 500 });
    }
  });
}