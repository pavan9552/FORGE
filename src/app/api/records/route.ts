import { NextRequest, NextResponse } from 'next/server';
import { withUser } from '@/lib/api-utils';
import { recordService } from '@/lib/services';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  return withUser(request, async (userId) => {
    const { searchParams } = new URL(request.url);
    const exerciseId = searchParams.get('exerciseId');

    const records = await recordService.getAll(userId, exerciseId ?? undefined);
    return NextResponse.json(records);
  });
}

export async function POST(request: NextRequest) {
  return withUser(request, async (userId) => {
    try {
      const body = await request.json();
      const record = await recordService.create(userId, body);
      return NextResponse.json(record, { status: 201 });
    } catch (error) {
      console.error('Error creating record:', error);
      return NextResponse.json({ error: 'Failed to create record' }, { status: 500 });
    }
  });
}