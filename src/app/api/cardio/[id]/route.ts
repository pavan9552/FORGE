import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { cardioService } from '@/lib/services';
import { CardioValidationError, parseCardioInput } from '@/lib/services/cardio';
import { prisma } from '@/lib/prisma';

const notFound = () => NextResponse.json({ error: 'Cardio session not found' }, { status: 404 });

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const session = await cardioService.getById(id);
    if (!session || session.profileId !== profileId) return notFound();
    return NextResponse.json(session);
  });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const session = await cardioService.getById(id);
    if (!session || session.profileId !== profileId) return notFound();

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }
    try {
      const input = parseCardioInput(body, true);
      const profile = await prisma.profile.findUnique({ where: { id: profileId }, select: { weight: true } });
      const updated = await cardioService.update(id, input, profile?.weight);
      return NextResponse.json(updated);
    } catch (error) {
      if (error instanceof CardioValidationError) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      throw error;
    }
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const session = await cardioService.getById(id);
    if (!session || session.profileId !== profileId) return notFound();
    await cardioService.delete(id);
    return NextResponse.json({ success: true });
  });
}
