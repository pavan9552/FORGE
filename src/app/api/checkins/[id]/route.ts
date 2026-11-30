import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { prisma } from '@/lib/prisma';
import { lifestyleService, lifestyleGuard, readLifestyleJson, parseCheckInInput } from '@/lib/services/lifestyle';

type Ctx = { params: Promise<{ id: string }> };

async function findOwned(id: string, profileId: string) {
  const entry = await prisma.dailyCheckIn.findUnique({ where: { id } });
  return entry && entry.profileId === profileId ? entry : null;
}

export async function GET(request: NextRequest, { params }: Ctx) {
  return withProfile(request, async (profileId) => {
    const entry = await findOwned((await params).id, profileId);
    if (!entry) return NextResponse.json({ error: 'Check-in not found' }, { status: 404 });
    return NextResponse.json(entry);
  });
}

/** Partial update; readiness recomputed. */
export async function PUT(request: NextRequest, { params }: Ctx) {
  return withProfile(request, (profileId) => lifestyleGuard(async () => {
    const { id } = await params;
    if (!(await findOwned(id, profileId))) {
      return NextResponse.json({ error: 'Check-in not found' }, { status: 404 });
    }
    const { data, date } = parseCheckInInput(await readLifestyleJson(request));
    try {
      const updated = await lifestyleService.updateCheckIn(id, data, date);
      return NextResponse.json(updated);
    } catch (e) {
      if (e && typeof e === 'object' && 'code' in e && e.code === 'P2002') {
        return NextResponse.json({ error: 'A check-in already exists for that date' }, { status: 409 });
      }
      throw e;
    }
  }));
}

export async function DELETE(request: NextRequest, { params }: Ctx) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    if (!(await findOwned(id, profileId))) {
      return NextResponse.json({ error: 'Check-in not found' }, { status: 404 });
    }
    await prisma.dailyCheckIn.delete({ where: { id } });
    return NextResponse.json({ success: true });
  });
}
