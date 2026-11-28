import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { recordService } from '@/lib/services';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const record = await prisma.personalRecord.findUnique({ where: { id } });
    if (!record || record.profileId !== profileId) {
      return NextResponse.json({ error: 'Record not found' }, { status: 404 });
    }
    return NextResponse.json(record);
  });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const body = await request.json();
    const record = await prisma.personalRecord.findUnique({ where: { id } });
    if (!record || record.profileId !== profileId) {
      return NextResponse.json({ error: 'Record not found' }, { status: 404 });
    }
    const updated = await recordService.update(id, body);
    return NextResponse.json(updated);
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const record = await prisma.personalRecord.findUnique({ where: { id } });
    if (!record || record.profileId !== profileId) {
      return NextResponse.json({ error: 'Record not found' }, { status: 404 });
    }
    await recordService.delete(id);
    return NextResponse.json({ success: true });
  });
}