import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { prisma } from '@/lib/prisma';
import { lifestyleService, lifestyleGuard, readLifestyleJson, parseSleepInput } from '@/lib/services/lifestyle';

type Ctx = { params: Promise<{ id: string }> };

async function findOwned(id: string, profileId: string) {
  const entry = await prisma.sleepEntry.findUnique({ where: { id } });
  return entry && entry.profileId === profileId ? entry : null;
}

export async function GET(request: NextRequest, { params }: Ctx) {
  return withProfile(request, async (profileId) => {
    const entry = await findOwned((await params).id, profileId);
    if (!entry) return NextResponse.json({ error: 'Sleep entry not found' }, { status: 404 });
    return NextResponse.json(entry);
  });
}

/** Partial update; duration recomputed from bed/wake times. */
export async function PUT(request: NextRequest, { params }: Ctx) {
  return withProfile(request, (profileId) => lifestyleGuard(async () => {
    const { id } = await params;
    if (!(await findOwned(id, profileId))) {
      return NextResponse.json({ error: 'Sleep entry not found' }, { status: 404 });
    }
    const { data, date } = parseSleepInput(await readLifestyleJson(request), true);
    try {
      const updated = await lifestyleService.updateSleep(id, data, date);
      return NextResponse.json(updated);
    } catch (e) {
      if (e && typeof e === 'object' && 'code' in e && e.code === 'P2002') {
        return NextResponse.json({ error: 'A sleep entry already exists for that date' }, { status: 409 });
      }
      throw e;
    }
  }));
}

export async function DELETE(request: NextRequest, { params }: Ctx) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    if (!(await findOwned(id, profileId))) {
      return NextResponse.json({ error: 'Sleep entry not found' }, { status: 404 });
    }
    await prisma.sleepEntry.delete({ where: { id } });
    return NextResponse.json({ success: true });
  });
}
