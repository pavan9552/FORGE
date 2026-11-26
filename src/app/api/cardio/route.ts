import { NextRequest, NextResponse } from 'next/server';
import { withUser } from '@/lib/api-utils';
import { cardioService } from '@/lib/services';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  return withUser(request, async (userId) => {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : undefined;
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    const sessions = await cardioService.getAll(userId, {
      type: type ?? undefined,
      take: limit,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
    });
    return NextResponse.json(sessions);
  });
}

export async function POST(request: NextRequest) {
  return withUser(request, async (userId) => {
    try {
      const body = await request.json();
      const session = await cardioService.create(userId, body);
      return NextResponse.json(session, { status: 201 });
    } catch (error) {
      console.error('Error creating cardio session:', error);
      return NextResponse.json({ error: 'Failed to create cardio session' }, { status: 500 });
    }
  });
}