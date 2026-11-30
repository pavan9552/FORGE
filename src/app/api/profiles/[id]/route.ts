import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { prisma } from '@/lib/prisma';
import { validateProfileInput } from '../_validate';

/** Returns the owning user of the active profile, with ids of all their profiles. */
async function getOwner(activeProfileId: string) {
  const active = await prisma.profile.findUnique({ where: { id: activeProfileId }, select: { userId: true } });
  if (!active) return null;
  return prisma.user.findUnique({
    where: { id: active.userId },
    include: { profiles: { select: { id: true }, orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] } },
  });
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const user = await getOwner(profileId);
    if (!user || !user.profiles.some((p) => p.id === id)) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
    }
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

    return NextResponse.json({ ...profile, isActive: user.activeProfileId === id });
  });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const user = await getOwner(profileId);
    if (!user || !user.profiles.some((p) => p.id === id)) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
    }

    const { data, errors } = validateProfileInput(body, { requireName: false });
    if (errors.length) {
      return NextResponse.json({ error: errors.join('; '), errors }, { status: 400 });
    }
    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: 'No updatable fields provided' }, { status: 400 });
    }

    const updatedProfile = await prisma.profile.update({
      where: { id },
      data,
    });

    // Mirror nutrition targets to the legacy Settings row for backward compatibility.
    const legacy: Record<string, number | null> = {};
    for (const key of ['targetCalories', 'targetProtein', 'targetCarbs', 'targetFat', 'targetFiber'] as const) {
      if (key in data) legacy[key] = data[key] as number | null;
    }
    if (Object.keys(legacy).length) {
      await prisma.settings.updateMany({ where: { profileId: id }, data: legacy });
    }

    return NextResponse.json({ ...updatedProfile, isActive: user.activeProfileId === id });
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;

    const user = await getOwner(profileId);
    if (!user || !user.profiles.some((p) => p.id === id)) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
    }

    if (user.profiles.length <= 1) {
      return NextResponse.json({ error: 'Cannot delete the only profile' }, { status: 400 });
    }

    const wasActive = (user.activeProfileId ?? profileId) === id;
    const nextActiveId = wasActive
      ? user.profiles.find((p) => p.id !== id)!.id
      : user.activeProfileId ?? profileId;

    await prisma.$transaction(async (tx) => {
      if (wasActive) {
        // Move the active pointer first (activeProfileId is a unique FK).
        await tx.user.update({ where: { id: user.id }, data: { activeProfileId: nextActiveId } });
      }
      await tx.profile.delete({ where: { id } });
      // Keep Profile.isActive in sync with User.activeProfileId.
      await tx.profile.updateMany({ where: { userId: user.id }, data: { isActive: false } });
      await tx.profile.update({ where: { id: nextActiveId }, data: { isActive: true } });
    });

    return NextResponse.json({ success: true, activeProfileId: nextActiveId });
  });
}
