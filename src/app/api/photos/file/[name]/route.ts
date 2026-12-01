import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { prisma } from '@/lib/prisma';
import { EXT_TO_MIME, isSafePhotoName, readStoredFile } from '../../_storage';

// Streams an uploaded progress photo. Only files referenced by a photo row
// belonging to the active profile are served.
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ name: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { name: rawName } = await params;
    const name = decodeURIComponent(rawName);
    if (!isSafePhotoName(name)) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    const owner = await prisma.progressPhoto.findFirst({
      where: {
        profileId,
        OR: [
          { path: { endsWith: `/${name}` } },
          { url: { endsWith: `/${name}` } },
          { thumbnailUrl: { endsWith: `/${name}` } },
        ],
      },
      select: { id: true },
    });
    if (!owner) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    const file = await readStoredFile(name);
    if (!file) {
      return NextResponse.json({ error: 'File missing' }, { status: 404 });
    }

    const ext = name.split('.').pop()!.toLowerCase();
    const body = Buffer.isBuffer(file.body) ? new Uint8Array(file.body) : file.body;
    return new NextResponse(body, {
      status: 200,
      headers: {
        'Content-Type': EXT_TO_MIME[ext],
        ...(file.size !== null ? { 'Content-Length': String(file.size) } : {}),
        'Cache-Control': 'private, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'",
      },
    });
  });
}
