import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import {
  measurementService,
  parseMeasurementInput,
  MEASUREMENT_FIELD_NAMES,
} from '@/lib/services/measurement';

const notFound = () => NextResponse.json({ error: 'Measurement not found' }, { status: 404 });

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const measurement = await measurementService.getById(id);
    if (!measurement || measurement.profileId !== profileId) return notFound();
    return NextResponse.json(measurement);
  });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const measurement = await measurementService.getById(id);
    if (!measurement || measurement.profileId !== profileId) return notFound();

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }
    const parsed = parseMeasurementInput(body, true);
    if ('error' in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });

    // The entry must keep at least one measurement after the update.
    const merged = { ...measurement, ...parsed.data };
    if (!MEASUREMENT_FIELD_NAMES.some(f => typeof merged[f] === 'number')) {
      return NextResponse.json({ error: 'An entry must keep at least one measurement' }, { status: 400 });
    }

    const updated = await measurementService.update(id, parsed.data);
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
    if (!measurement || measurement.profileId !== profileId) return notFound();
    await measurementService.delete(id);
    return NextResponse.json({ success: true });
  });
}
