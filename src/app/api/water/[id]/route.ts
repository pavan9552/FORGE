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
  const entry = await prisma.waterEntry.findUnique({ where: { id } });
  return entry && entry.profileId === profileId ? entry : null;
}

export async function GET(request: NextRequest, { params }: Ctx) {
  return withProfile(request, async (profileId) => {
    const entry = await findOwned((await params).id, profileId);
    if (!entry) return NextResponse.json({ error: 'Water entry not found' }, { status: 404 });
    return NextResponse.json(entry);
  });
}

/** PUT { amount?, goal? } */
export async function PUT(request: NextRequest, { params }: Ctx) {
  return withProfile(request, (profileId) => lifestyleGuard(async () => {
    const { id } = await params;
    if (!(await findOwned(id, profileId))) {
      return NextResponse.json({ error: 'Water entry not found' }, { status: 404 });
    }
    const input = asLifestyleBody(await readLifestyleJson(request));
    const amount = parseLifestyleNumber(input, 'amount', { min: 0, max: 20 });
    const goal = parseLifestyleNumber(input, 'goal', { min: 0.1, max: 20 });
    if (amount == null && goal == null) throw new LifestyleInputError('Provide amount or goal');
    const updated = await prisma.waterEntry.update({
      where: { id },
      data: { ...(amount != null ? { amount } : {}), ...(goal != null ? { goal } : {}) },
    });
    return NextResponse.json(updated);
  }));
}

export async function DELETE(request: NextRequest, { params }: Ctx) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    if (!(await findOwned(id, profileId))) {
      return NextResponse.json({ error: 'Water entry not found' }, { status: 404 });
    }
    await prisma.waterEntry.delete({ where: { id } });
    return NextResponse.json({ success: true });
  });
}
