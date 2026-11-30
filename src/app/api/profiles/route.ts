import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { prisma } from '@/lib/prisma';
import { validateProfileInput } from './_validate';

const MAX_PROFILES = 10;

const COUNT_SELECT = {
  select: {
    workouts: true,
    meals: true,
    measurements: true,
    workoutSessions: true,
  },
} as const;

export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const owner = await prisma.profile.findUnique({ where: { id: profileId }, select: { userId: true } });
    if (!owner) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }
    const user = await prisma.user.findUnique({
      where: { id: owner.userId },
      include: {
        profiles: {
          include: { _count: COUNT_SELECT },
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Active state derives from User.activeProfileId (Profile.isActive may be stale).
    const activeProfileId = user.activeProfileId ?? profileId;
    const profiles = user.profiles.map((p) => ({ ...p, isActive: p.id === activeProfileId }));

    return NextResponse.json({ profiles, activeProfileId, maxProfiles: MAX_PROFILES });
  });
}

export async function POST(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const { data, errors } = validateProfileInput(body, { requireName: true });
    if (errors.length) {
      return NextResponse.json({ error: errors.join('; '), errors }, { status: 400 });
    }

    const owner = await prisma.profile.findUnique({ where: { id: profileId }, select: { userId: true } });
    if (!owner) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }
    const count = await prisma.profile.count({ where: { userId: owner.userId } });
    if (count >= MAX_PROFILES) {
      return NextResponse.json(
        { error: `Maximum ${MAX_PROFILES} profiles allowed. Delete a profile to create a new one.` },
        { status: 400 }
      );
    }

    const newProfile = await prisma.profile.create({
      data: {
        ...data,
        name: data.name as string,
        avatar: (data.avatar as string | null | undefined) ?? '💪',
        activityLevel: (data.activityLevel as string | null | undefined) ?? 'moderate',
        targetSteps: (data.targetSteps as number | null | undefined) ?? 10000,
        targetWater: (data.targetWater as number | null | undefined) ?? 3.0,
        targetSleep: (data.targetSleep as number | null | undefined) ?? 8.0,
        userId: owner.userId,
        isActive: false,
        sortOrder: count,
      } as Parameters<typeof prisma.profile.create>[0]['data'],
    });

    // Default settings row for the new profile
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
  });
}
