import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { photoService } from '@/lib/services';
import { prisma } from '@/lib/prisma';
import { writeFile } from 'fs/promises';
import { randomBytes } from 'crypto';
import { parseDateKey, endOfLocalDay } from '@/lib/dates';
import {
  ensureUploadDir,
  uploadPath,
  deleteUploadFile,
  sniffImageMime,
  servedUrl,
  withServedUrls,
  MIME_TO_EXT,
  MAX_PHOTO_BYTES,
  MAX_FILES_PER_UPLOAD,
  PHOTO_TYPES,
} from './_storage';

function optDate(value: string | null) {
  return value ? parseDateKey(value) ?? undefined : undefined;
}

export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || undefined;
    const limitRaw = searchParams.get('limit');
    const limit = limitRaw ? Number(limitRaw) : undefined;
    if (limit !== undefined && (!Number.isInteger(limit) || limit < 1 || limit > 1000)) {
      return NextResponse.json({ error: 'limit must be an integer between 1 and 1000' }, { status: 400 });
    }
    const startDate = optDate(searchParams.get('startDate'));
    const endDateRaw = optDate(searchParams.get('endDate'));
    const endDate = endDateRaw ? endOfLocalDay(endDateRaw) : undefined;
    const timeline = searchParams.get('timeline');
    const comparison = searchParams.get('comparison');
    const types = searchParams.get('types');
    const fromDate = optDate(searchParams.get('fromDate'));
    const toDate = optDate(searchParams.get('toDate'));

    if (timeline === 'true') {
      const data = await photoService.getTimeline(profileId, startDate, endDate);
      return NextResponse.json(
        data.map((g) => ({ ...g, photos: g.photos.map((p) => withServedUrls({ ...p, path: undefined })) }))
      );
    }

    if (comparison === 'true' && type && fromDate && toDate) {
      const data = await photoService.getComparisonPhotos(profileId, type, endOfLocalDay(fromDate), endOfLocalDay(toDate));
      return NextResponse.json({
        from: data.from ? withServedUrls(data.from) : null,
        to: data.to ? withServedUrls(data.to) : null,
      });
    }

    if (types === 'true') {
      const data = await photoService.getAvailableTypes(profileId);
      return NextResponse.json(data);
    }

    const photos = await photoService.getAll(profileId, { type, take: limit, startDate, endDate });
    return NextResponse.json(photos.map(withServedUrls));
  });
}

function str(value: FormDataEntryValue | null, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function optPositiveInt(value: FormDataEntryValue | null | undefined): number | null {
  if (typeof value !== 'string' || value === '') return null;
  const n = Number(value);
  return Number.isInteger(n) && n > 0 && n <= 20000 ? n : null;
}

export async function POST(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json({ error: 'Expected multipart/form-data' }, { status: 400 });
    }

    const files = formData.getAll('files').filter((f): f is File => typeof f !== 'string');
    if (!files.length) {
      return NextResponse.json({ error: 'No files provided' }, { status: 400 });
    }
    if (files.length > MAX_FILES_PER_UPLOAD) {
      return NextResponse.json({ error: `At most ${MAX_FILES_PER_UPLOAD} photos per upload` }, { status: 400 });
    }

    const type = (str(formData.get('type'), 32) || 'custom').toLowerCase();
    if (!(PHOTO_TYPES as readonly string[]).includes(type)) {
      return NextResponse.json({ error: `Invalid photo type. Allowed: ${PHOTO_TYPES.join(', ')}` }, { status: 400 });
    }
    const label = str(formData.get('label'), 120) || 'Progress Photo';
    const notes = str(formData.get('notes'), 2000);
    const tags = str(formData.get('tags'), 500)
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .join(', ');

    const dateRaw = str(formData.get('date'), 40);
    let date = new Date();
    if (dateRaw) {
      const parsed = parseDateKey(dateRaw);
      if (!parsed) return NextResponse.json({ error: 'Invalid date' }, { status: 400 });
      date = parsed;
    }

    const widths = formData.getAll('widths');
    const heights = formData.getAll('heights');

    // Validate every file before writing anything.
    const prepared: { buffer: Buffer; ext: string; width: number | null; height: number | null }[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!MIME_TO_EXT[file.type]) {
        return NextResponse.json(
          { error: `"${file.name}" is ${file.type || 'an unknown type'}; only JPEG, PNG and WebP are allowed` },
          { status: 415 }
        );
      }
      if (file.size === 0 || file.size > MAX_PHOTO_BYTES) {
        return NextResponse.json(
          { error: `"${file.name}" must be between 1 byte and ${MAX_PHOTO_BYTES / 1024 / 1024}MB` },
          { status: 413 }
        );
      }
      const buffer = Buffer.from(await file.arrayBuffer());
      const sniffed = sniffImageMime(buffer);
      if (sniffed !== file.type) {
        return NextResponse.json(
          { error: `"${file.name}" content does not match its declared type ${file.type}` },
          { status: 415 }
        );
      }
      prepared.push({
        buffer,
        ext: MIME_TO_EXT[sniffed],
        width: optPositiveInt(widths[i]),
        height: optPositiveInt(heights[i]),
      });
    }

    // Body stats at time of photo: latest measurement on or before the photo date.
    const [latestWeight, latestBodyFat] = await Promise.all([
      prisma.measurement.findFirst({
        where: { profileId, weight: { not: null }, date: { lte: endOfLocalDay(date) } },
        orderBy: { date: 'desc' },
        select: { weight: true },
      }),
      prisma.measurement.findFirst({
        where: { profileId, bodyFat: { not: null }, date: { lte: endOfLocalDay(date) } },
        orderBy: { date: 'desc' },
        select: { bodyFat: true },
      }),
    ]);

    await ensureUploadDir();
    const written: string[] = [];
    const created = [];
    try {
      for (const p of prepared) {
        const filename = `${Date.now()}-${randomBytes(6).toString('hex')}.${p.ext}`;
        await writeFile(uploadPath(filename), p.buffer, { flag: 'wx' });
        written.push(filename);

        const photo = await photoService.create(profileId, {
          type,
          date,
          label,
          notes: notes || null,
          tags,
          url: servedUrl(filename),
          thumbnailUrl: servedUrl(filename),
          path: `/uploads/photos/${filename}`,
          width: p.width,
          height: p.height,
          weight: latestWeight?.weight ?? null,
          bodyFat: latestBodyFat?.bodyFat ?? null,
          profileId,
        });
        created.push(photo);
      }
    } catch (error) {
      // Roll back anything written in this request.
      await Promise.all(created.map((p) => prisma.progressPhoto.delete({ where: { id: p.id } }).catch(() => {})));
      await Promise.all(written.map((f) => deleteUploadFile(f).catch(() => false)));
      throw error;
    }

    return NextResponse.json(created.map(withServedUrls), { status: 201 });
  });
}
