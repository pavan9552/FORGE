import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { photoService } from '@/lib/services';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const photo = await photoService.getById(id);
    if (!photo || photo.profileId !== profileId) {
      return NextResponse.json({ error: 'Photo not found' }, { status: 404 });
    }
    return NextResponse.json(photo);
  });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const body = await request.json();
    const photo = await photoService.getById(id);
    if (!photo || photo.profileId !== profileId) {
      return NextResponse.json({ error: 'Photo not found' }, { status: 404 });
    }
    const updated = await photoService.update(id, body);
    return NextResponse.json(updated);
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const photo = await photoService.getById(id);
    if (!photo || photo.profileId !== profileId) {
      return NextResponse.json({ error: 'Photo not found' }, { status: 404 });
    }
    await photoService.delete(id);
    return NextResponse.json({ success: true });
  });
}