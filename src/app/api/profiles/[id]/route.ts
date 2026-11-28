import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const profile = await prisma.profile.findUnique({
      where: { id },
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
    });

    if (!profile) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
    }

    return NextResponse.json(profile);
  });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    try {
      const { id } = await params;
      const body = await request.json();
      const { name, avatar, age, height, weight, fitnessGoal, fitnessLevel, activityLevel, targetCalories, targetProtein, targetCarbs, targetFat, targetFiber, targetSteps, targetWater, targetSleep, isActive, sortOrder } = body;

      // Verify profile belongs to current user
      const user = await prisma.user.findFirst({
        where: { profiles: { some: { id: profileId } } },
        include: { profiles: true },
      });

      if (!user || !user.profiles.some(p => p.id === id)) {
        return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
      }

      const updatedProfile = await prisma.profile.update({
        where: { id },
        data: {
          ...(name && { name }),
          ...(avatar && { avatar }),
          ...(age !== undefined && { age }),
          ...(height !== undefined && { height }),
          ...(weight !== undefined && { weight }),
          ...(fitnessGoal && { fitnessGoal }),
          ...(fitnessLevel && { fitnessLevel }),
          ...(activityLevel && { activityLevel }),
          ...(targetCalories !== undefined && { targetCalories }),
          ...(targetProtein !== undefined && { targetProtein }),
          ...(targetCarbs !== undefined && { targetCarbs }),
          ...(targetFat !== undefined && { targetFat }),
          ...(targetFiber !== undefined && { targetFiber }),
          ...(targetSteps !== undefined && { targetSteps }),
          ...(targetWater !== undefined && { targetWater }),
          ...(targetSleep !== undefined && { targetSleep }),
          ...(isActive !== undefined && { isActive }),
          ...(sortOrder !== undefined && { sortOrder }),
        },
      });

      return NextResponse.json(updatedProfile);
    } catch (error) {
      console.error('Error updating profile:', error);
      return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 });
    }
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    try {
      const { id } = await params;

      // Verify profile belongs to current user
      const user = await prisma.user.findFirst({
        where: { profiles: { some: { id: profileId } } },
        include: { profiles: true },
      });

      if (!user || !user.profiles.some(p => p.id === id)) {
        return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
      }

      // Prevent deleting the last profile
      if (user.profiles.length <= 1) {
        return NextResponse.json(
          { error: 'Cannot delete the only profile' },
          { status: 400 }
        );
      }

      // Check if this is the active profile
      const isActive = user.activeProfileId === id;

      // Delete the profile (cascade will handle related data)
      await prisma.profile.delete({ where: { id } });

      // If deleted profile was active, set another as active
      if (isActive) {
        const remainingProfile = user.profiles.find(p => p.id !== id);
        if (remainingProfile) {
          await prisma.user.update({
            where: { id: user.id },
            data: { activeProfileId: remainingProfile.id },
          });
        }
      }

      return NextResponse.json({ success: true });
    } catch (error) {
      console.error('Error deleting profile:', error);
      return NextResponse.json({ error: 'Failed to delete profile' }, { status: 500 });
    }
  });
}