import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { recordService } from '@/lib/services';
import { prisma } from '@/lib/prisma';
import { ServiceError, validate, RECORD_TYPES } from '@/lib/services/workout-routine';

type Params = { params: Promise<{ id: string }> };

async function getOwnedRecord(id: string, profileId: string) {
  const record = await prisma.personalRecord.findUnique({ where: { id } });
  if (!record || record.profileId !== profileId) return null;
  return record;
}

export async function GET(request: NextRequest, { params }: Params) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const record = await getOwnedRecord(id, profileId);
    if (!record) {
      return NextResponse.json({ error: 'Record not found' }, { status: 404 });
    }
    return NextResponse.json(record);
  });
}

export async function PUT(request: NextRequest, { params }: Params) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    try {
      const record = await getOwnedRecord(id, profileId);
      if (!record) {
        return NextResponse.json({ error: 'Record not found' }, { status: 404 });
      }
      const body = await validate.json(request);
      const data: { type?: string; value?: number; unit?: string; date?: Date; notes?: string | null } = {};
      if (body.type !== undefined) data.type = validate.oneOf(body.type, 'type', RECORD_TYPES);
      const value = validate.num(body.value, 'value', { min: 0, max: 1e6 });
      if (value !== undefined && value !== null) data.value = value;
      if (body.unit !== undefined) data.unit = validate.reqString(body.unit, 'unit', 20);
      const date = validate.optDate(body.date, 'date');
      if (date) data.date = date;
      const notes = validate.optString(body.notes, 'notes', 1000);
      if (notes !== undefined) data.notes = notes;
      if (Object.keys(data).length === 0) throw new ServiceError('Nothing to update', 400);

      const updated = await recordService.update(id, data);
      return NextResponse.json(updated);
    } catch (error) {
      if (error instanceof ServiceError) {
        return NextResponse.json({ error: error.message }, { status: error.status });
      }
      throw error;
    }
  });
}

export async function DELETE(request: NextRequest, { params }: Params) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const record = await getOwnedRecord(id, profileId);
    if (!record) {
      return NextResponse.json({ error: 'Record not found' }, { status: 404 });
    }
    await recordService.delete(id);
    return NextResponse.json({ success: true });
  });
}
