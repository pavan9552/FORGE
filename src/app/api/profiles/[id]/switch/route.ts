import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { prisma } from '@/lib/prisma';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;

    const active = await prisma.profile.findUnique({ where: { id: profileId }, select: { userId: true } });
    const target = await prisma.profile.findUnique({ where: { id }, select: { userId: true } });
    if (!active || !target || target.userId !== active.userId) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
    }

    // User.activeProfileId is the source of truth; keep Profile.isActive in sync.
    await prisma.$transaction(async (tx) => {
      await tx.profile.updateMany({ where: { userId: active.userId }, data: { isActive: false } });
      await tx.profile.update({ where: { id }, data: { isActive: true } });
      await tx.user.update({ where: { id: active.userId }, data: { activeProfileId: id } });
    });

    const newProfile = await prisma.profile.findUnique({ where: { id } });
    return NextResponse.json({ profile: { ...newProfile, isActive: true }, activeProfileId: id });
  });
}
