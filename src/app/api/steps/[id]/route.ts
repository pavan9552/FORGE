import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { prisma } from '@/lib/prisma';
import {
  lifestyleGuard,
  readLifestyleJson,
  asLifestyleBody,
  parseLifestyleNumber,
  LifestyleInputError,
} from '@/lib/services/lifestyle';

type Ctx = { params: Promise<{ id: string }> };

async function findOwned(id: string, profileId: string) {
  const entry = await prisma.stepsEntry.findUnique({ where: { id } });
  return entry && entry.profileId === profileId ? entry : null;
}

/** PUT { steps?, goal? } */
export async function PUT(request: NextRequest, { params }: Ctx) {
  return withProfile(request, (profileId) => lifestyleGuard(async () => {
    const { id } = await params;
    if (!(await findOwned(id, profileId))) {
      return NextResponse.json({ error: 'Steps entry not found' }, { status: 404 });
    }
    const input = asLifestyleBody(await readLifestyleJson(request));
    const steps = parseLifestyleNumber(input, 'steps', { min: 0, max: 200000, int: true });
    const goal = parseLifestyleNumber(input, 'goal', { min: 1, max: 200000, int: true });
    if (steps == null && goal == null) throw new LifestyleInputError('Provide steps or goal');
    const updated = await prisma.stepsEntry.update({
      where: { id },
      data: { ...(steps != null ? { steps } : {}), ...(goal != null ? { goal } : {}) },
    });
    return NextResponse.json(updated);
  }));
}

export async function DELETE(request: NextRequest, { params }: Ctx) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    if (!(await findOwned(id, profileId))) {
      return NextResponse.json({ error: 'Steps entry not found' }, { status: 404 });
    }
    await prisma.stepsEntry.delete({ where: { id } });
    return NextResponse.json({ success: true });
  });
}
