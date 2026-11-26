import { NextRequest, NextResponse } from 'next/server';
import { withUser } from '@/lib/api-utils';
import { photoService } from '@/lib/services';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  return withUser(request, async (userId) => {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') ?? undefined;
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : undefined;

    const photos = await photoService.getAll(userId, { type, take: limit });
    return NextResponse.json(photos);
  });
}

export async function POST(request: NextRequest) {
  return withUser(request, async (userId) => {
    try {
      const body = await request.json();
      const photo = await photoService.create(userId, body);
      return NextResponse.json(photo, { status: 201 });
    } catch (error) {
      console.error('Error creating photo:', error);
      return NextResponse.json({ error: 'Failed to create photo' }, { status: 500 });
    }
  });
}