import { NextRequest, NextResponse } from 'next/server';
import { readFile } from 'fs/promises';
import { withProfile } from '@/lib/api-utils';
import { prisma } from '@/lib/prisma';
import { EXT_TO_MIME, resolveUploadFile } from '../../_storage';

// Streams an uploaded progress photo. Only files referenced by a photo row
// belonging to the active profile are served.
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ name: string }> }
) {
  return withProfile(request, async (profileId) => {
    const { name: rawName } = await params;
    const name = decodeURIComponent(rawName);
    const full = resolveUploadFile(name);
    if (!full) {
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

    let data: Buffer;
    try {
      data = await readFile(full);
    } catch {
      return NextResponse.json({ error: 'File missing' }, { status: 404 });
    }

    const ext = name.split('.').pop()!.toLowerCase();
    return new NextResponse(new Uint8Array(data), {
      status: 200,
      headers: {
        'Content-Type': EXT_TO_MIME[ext],
        'Content-Length': String(data.length),
        'Cache-Control': 'private, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'",
      },
    });
  });
}
