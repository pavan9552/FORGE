import { NextRequest, NextResponse } from 'next/server';
import { withUser } from '@/lib/api-utils';
import { measurementService } from '@/lib/services';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withUser(request, async (userId) => {
    const { id } = await params;
    const measurement = await measurementService.getById(id);
    if (!measurement || measurement.userId !== userId) {
      return NextResponse.json({ error: 'Measurement not found' }, { status: 404 });
    }
    return NextResponse.json(measurement);
  });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withUser(request, async (userId) => {
    const { id } = await params;
    const body = await request.json();
    const measurement = await measurementService.getById(id);
    if (!measurement || measurement.userId !== userId) {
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
  return withUser(request, async (userId) => {
    const { id } = await params;
    const measurement = await measurementService.getById(id);
    if (!measurement || measurement.userId !== userId) {
      return NextResponse.json({ error: 'Measurement not found' }, { status: 404 });
    }
    await measurementService.delete(id);
    return NextResponse.json({ success: true });
  });
}