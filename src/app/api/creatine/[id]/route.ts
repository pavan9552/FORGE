import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { prisma } from '@/lib/prisma';
import {
  lifestyleGuard,
  readLifestyleJson,
  asLifestyleBody,
  parseLifestyleNumber,
  parseLifestyleBool,
  LifestyleInputError,
} from '@/lib/services/lifestyle';

type Ctx = { params: Promise<{ id: string }> };

async function findOwned(id: string, profileId: string) {
  const entry = await prisma.creatineEntry.findUnique({ where: { id } });
  return entry && entry.profileId === profileId ? entry : null;
}

/** PUT { amount?, taken? } */
export async function PUT(request: NextRequest, { params }: Ctx) {
  return withProfile(request, (profileId) => lifestyleGuard(async () => {
    const { id } = await params;
    if (!(await findOwned(id, profileId))) {
      return NextResponse.json({ error: 'Creatine entry not found' }, { status: 404 });
    }
    const input = asLifestyleBody(await readLifestyleJson(request));
    const amount = parseLifestyleNumber(input, 'amount', { min: 0, max: 50 });
    const taken = parseLifestyleBool(input, 'taken');
    if (amount == null && taken === undefined) throw new LifestyleInputError('Provide amount or taken');
    const updated = await prisma.creatineEntry.update({
      where: { id },
      data: { ...(amount != null ? { amount } : {}), ...(taken !== undefined ? { taken } : {}) },
    });
    return NextResponse.json(updated);
  }));
}

export async function DELETE(request: NextRequest, { params }: Ctx) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    if (!(await findOwned(id, profileId))) {
      return NextResponse.json({ error: 'Creatine entry not found' }, { status: 404 });
    }
    await prisma.creatineEntry.delete({ where: { id } });
    return NextResponse.json({ success: true });
  });
}
