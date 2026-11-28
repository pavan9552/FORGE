import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { photoService } from '@/lib/services';
import { prisma } from '@/lib/prisma';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';

const UPLOAD_DIR = join(process.cwd(), 'public', 'uploads', 'photos');

async function ensureUploadDir() {
  if (!existsSync(UPLOAD_DIR)) {
    await mkdir(UPLOAD_DIR, { recursive: true });
  }
}

export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') ?? undefined;
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : undefined;
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const timeline = searchParams.get('timeline');
    const comparison = searchParams.get('comparison');
    const types = searchParams.get('types');
    const fromDate = searchParams.get('fromDate');
    const toDate = searchParams.get('toDate');

    if (timeline === 'true') {
      const data = await photoService.getTimeline(profileId, startDate ? new Date(startDate) : undefined, endDate ? new Date(endDate) : undefined);
      return NextResponse.json(data);
    }

    if (comparison === 'true' && type && fromDate && toDate) {
      const data = await photoService.getComparisonPhotos(profileId, type, new Date(fromDate), new Date(toDate));
      return NextResponse.json(data);
    }

    if (types === 'true') {
      const data = await photoService.getAvailableTypes(profileId);
      return NextResponse.json(data);
    }

    const photos = await photoService.getAll(profileId, { type, take: limit, startDate: startDate ? new Date(startDate) : undefined, endDate: endDate ? new Date(endDate) : undefined });
    return NextResponse.json(photos);
  });
}

export async function POST(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    try {
      await ensureUploadDir();

      const formData = await request.formData();
      const files = formData.getAll('files') as File[];
      const type = formData.get('type') as string || 'custom';
      const label = formData.get('label') as string || 'Progress Photo';
      const notes = formData.get('notes') as string || '';
      const tags = formData.get('tags') as string || '';

      if (!files.length) {
        return NextResponse.json({ error: 'No files provided' }, { status: 400 });
      }

      const createdPhotos = [];

      for (const file of files) {
        // Generate unique filename
        const timestamp = Date.now();
        const random = Math.random().toString(36).substring(2, 8);
        const extension = file.name.split('.').pop() || 'jpg';
        const filename = `${timestamp}-${random}.${extension}`;
        const filepath = join(UPLOAD_DIR, filename);

        // Save file
        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);
        await writeFile(filepath, buffer);

        // Generate thumbnail (simple resize would require sharp, for now use same image)
        const thumbnailUrl = `/uploads/photos/${filename}`;
        const url = `/uploads/photos/${filename}`;

        // Create database record
        const photo = await photoService.create(profileId, {
          type,
          date: new Date(),
          label,
          notes,
          tags: tags.split(',').map(t => t.trim()).filter(Boolean).join(', '),
          url,
          thumbnailUrl,
          path: `/uploads/photos/${filename}`,
          width: 0,
          height: 0,
          profileId,
        } as any);

        createdPhotos.push(photo);
      }

      return NextResponse.json(createdPhotos, { status: 201 });
    } catch (error) {
      console.error('Error creating photo:', error);
      return NextResponse.json({ error: 'Failed to create photo' }, { status: 500 });
    }
  });
}