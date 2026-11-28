import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { measurementService } from '@/lib/services';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const measurement = await measurementService.getById(id);
    if (!measurement || measurement.profileId !== profileId) {
      return NextResponse.json({ error: 'Measurement not found' }, { status: 404 });
    }
    return NextResponse.json(measurement);
  });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const body = await request.json();
    const measurement = await measurementService.getById(id);
    if (!measurement || measurement.profileId !== profileId) {
      return NextResponse.json({ error: 'Measurement not found' }, { status: 404 });
    }
    const updated = await measurementService.update(id, body);
    return NextResponse.json(updated);
  });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const measurement = await measurementService.getById(id);
    if (!measurement || measurement.profileId !== profileId) {
      return NextResponse.json({ error: 'Measurement not found' }, { status: 404 });
    }
    await measurementService.delete(id);
    return NextResponse.json({ success: true });
  });
}