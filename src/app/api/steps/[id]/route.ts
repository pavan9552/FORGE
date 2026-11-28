import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { lifestyleService } from '@/lib/services';
import { prisma } from '@/lib/prisma';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const body = await request.json();
    const entry = await prisma.stepsEntry.findUnique({ where: { id } });
    if (!entry || entry.profileId !== profileId) {
      return NextResponse.json({ error: 'Steps entry not found' }, { status: 404 });
    }
    const updated = await prisma.stepsEntry.update({ where: { id }, data: body });
    return NextResponse.json(updated);
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const entry = await prisma.stepsEntry.findUnique({ where: { id } });
    if (!entry || entry.profileId !== profileId) {
      return NextResponse.json({ error: 'Steps entry not found' }, { status: 404 });
    }
    await prisma.stepsEntry.delete({ where: { id } });
    return NextResponse.json({ success: true });
  });
}