import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { cardioService } from '@/lib/services';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const session = await cardioService.getById(id);
    if (!session || session.profileId !== profileId) {
      return NextResponse.json({ error: 'Cardio session not found' }, { status: 404 });
    }
    return NextResponse.json(session);
  });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const body = await request.json();
    const session = await cardioService.getById(id);
    if (!session || session.profileId !== profileId) {
      return NextResponse.json({ error: 'Cardio session not found' }, { status: 404 });
    }
    const updated = await cardioService.update(id, body);
    return NextResponse.json(updated);
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const session = await cardioService.getById(id);
    if (!session || session.profileId !== profileId) {
      return NextResponse.json({ error: 'Cardio session not found' }, { status: 404 });
    }
    await cardioService.delete(id);
    return NextResponse.json({ success: true });
  });
}