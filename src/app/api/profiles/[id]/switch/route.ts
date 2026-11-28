import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { prisma } from '@/lib/prisma';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    try {
      const { id } = await params;
      console.log('[SWITCH] Starting profile switch:', { profileId, targetId: id });

      // Verify profile belongs to current user
      const user = await prisma.user.findFirst({
        where: { profiles: { some: { id: profileId } } },
        include: { profiles: true },
      });

      console.log('[SWITCH] User found:', user ? { id: user.id, activeProfileId: user.activeProfileId, profileCount: user.profiles.length } : 'null');

      if (!user || !user.profiles.some(p => p.id === id)) {
        console.log('[SWITCH] Profile not found or not owned');
        return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
      }

      // Use transaction - first deactivate all, then activate target
      await prisma.$transaction(async (tx) => {
        // First deactivate all profiles
        await tx.profile.updateMany({
          where: { userId: user.id },
          data: { isActive: false },
        });

        // Then activate the target profile
        await tx.profile.update({
          where: { id },
          data: { isActive: true },
        });

        // Update user's active profile
        await tx.user.update({
          where: { id: user.id },
          data: { activeProfileId: id },
        });
      });

      console.log('[SWITCH] Transaction completed');

      const newProfile = await prisma.profile.findUnique({
        where: { id },
        include: { settings: true },
      });

      return NextResponse.json({ profile: newProfile });
    } catch (error) {
      console.error('[SWITCH] Error switching profile:', error);
      return NextResponse.json({ error: 'Failed to switch profile', details: error instanceof Error ? error.message : String(error) }, { status: 500 });
    }
  });
}