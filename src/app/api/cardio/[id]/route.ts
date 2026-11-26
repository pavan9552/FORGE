import { NextRequest, NextResponse } from 'next/server';
import { withUser } from '@/lib/api-utils';
import { cardioService } from '@/lib/services';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withUser(request, async (userId) => {
    const { id } = await params;
    const session = await cardioService.getById(id);
    if (!session || session.userId !== userId) {
      return NextResponse.json({ error: 'Cardio session not found' }, { status: 404 });
    }
    return NextResponse.json(session);
  });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withUser(request, async (userId) => {
    const { id } = await params;
    const body = await request.json();
    const session = await cardioService.getById(id);
    if (!session || session.userId !== userId) {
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
  return withUser(request, async (userId) => {
    const { id } = await params;
    const session = await cardioService.getById(id);
    if (!session || session.userId !== userId) {
      return NextResponse.json({ error: 'Cardio session not found' }, { status: 404 });
    }
    await cardioService.delete(id);
    return NextResponse.json({ success: true });
  });
}