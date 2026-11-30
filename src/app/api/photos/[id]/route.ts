import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { photoService } from '@/lib/services';
import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';
import { parseDateKey } from '@/lib/dates';
import { withServedUrls, fileNameFromStored, deleteUploadFile, PHOTO_TYPES } from '../_storage';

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
    return NextResponse.json(withServedUrls(photo));
  });
}

function optNumber(v: unknown, min: number, max: number): number | null | undefined | 'invalid' {
  if (v === undefined) return undefined;
  if (v === null || v === '') return null;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) && n >= min && n <= max ? n : 'invalid';
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { id } = await params;
    const photo = await photoService.getById(id);
    if (!photo || photo.profileId !== profileId) {
      return NextResponse.json({ error: 'Photo not found' }, { status: 404 });
    }

    let body: Record<string, unknown>;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
    }

    // Whitelist editable fields only.
    const data: Prisma.ProgressPhotoUpdateInput = {};
    if (body.label !== undefined) {
      if (typeof body.label !== 'string' || !body.label.trim()) {
        return NextResponse.json({ error: 'label must be a non-empty string' }, { status: 400 });
      }
      data.label = body.label.trim().slice(0, 120);
    }
    if (body.notes !== undefined) {
      if (body.notes !== null && typeof body.notes !== 'string') {
        return NextResponse.json({ error: 'notes must be a string' }, { status: 400 });
      }
      data.notes = body.notes ? (body.notes as string).slice(0, 2000) : null;
    }
    if (body.tags !== undefined) {
      const raw = Array.isArray(body.tags) ? body.tags.join(',') : body.tags;
      if (typeof raw !== 'string') return NextResponse.json({ error: 'tags must be a string' }, { status: 400 });
      data.tags = raw.split(',').map((t) => t.trim()).filter(Boolean).join(', ').slice(0, 500);
    }
    if (body.type !== undefined) {
      if (typeof body.type !== 'string' || !(PHOTO_TYPES as readonly string[]).includes(body.type)) {
        return NextResponse.json({ error: `type must be one of ${PHOTO_TYPES.join(', ')}` }, { status: 400 });
      }
      data.type = body.type;
    }
    if (body.date !== undefined) {
      const d = parseDateKey(body.date);
      if (!d) return NextResponse.json({ error: 'Invalid date' }, { status: 400 });
      data.date = d;
    }
    const weight = optNumber(body.weight, 20, 400);
    if (weight === 'invalid') return NextResponse.json({ error: 'weight must be 20–400 kg' }, { status: 400 });
    if (weight !== undefined) data.weight = weight;
    const bodyFat = optNumber(body.bodyFat, 1, 75);
    if (bodyFat === 'invalid') return NextResponse.json({ error: 'bodyFat must be 1–75 %' }, { status: 400 });
    if (bodyFat !== undefined) data.bodyFat = bodyFat;

    const updated = await photoService.update(id, data);
    return NextResponse.json(withServedUrls(updated));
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

    // Remove the file(s) from disk unless another row still references them.
    const names = new Set(
      [fileNameFromStored(photo.path), fileNameFromStored(photo.url), fileNameFromStored(photo.thumbnailUrl)]
        .filter((n): n is string => !!n)
    );
    let fileDeleted = false;
    for (const name of names) {
      const stillUsed = await prisma.progressPhoto.count({
        where: {
          OR: [
            { path: { endsWith: `/${name}` } },
            { url: { endsWith: `/${name}` } },
            { thumbnailUrl: { endsWith: `/${name}` } },
          ],
        },
      });
      if (stillUsed === 0) {
        try {
          fileDeleted = (await deleteUploadFile(name)) || fileDeleted;
        } catch (err) {
          console.error('Failed to delete photo file', name, err);
        }
      }
    }
    return NextResponse.json({ success: true, fileDeleted });
  });
}
