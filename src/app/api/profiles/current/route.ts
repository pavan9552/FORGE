import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { prisma } from '@/lib/prisma';

/** GET /api/profiles/current — the active profile (User.activeProfileId) with record counts. */
export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const profile = await prisma.profile.findUnique({
      where: { id: profileId },
      include: {
        _count: {
          select: {
            workouts: true,
            workoutSessions: true,
            meals: true,
            measurements: true,
          },
        },
      },
    });
    if (!profile) {
      return NextResponse.json({ error: 'Active profile not found' }, { status: 404 });
    }
    return NextResponse.json({ ...profile, isActive: true });
  });
}
