import { NextRequest, NextResponse } from 'next/server';
import { withUser } from '@/lib/api-utils';
import { settingsService } from '@/lib/services';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  return withUser(request, async (userId) => {
    const settings = await settingsService.get(userId);
    return NextResponse.json(settings);
  });
}

export async function PUT(request: NextRequest) {
  return withUser(request, async (userId) => {
    try {
      const body = await request.json();
      const settings = await settingsService.upsert(userId, body);
      return NextResponse.json(settings);
    } catch (error) {
      console.error('Error updating settings:', error);
      return NextResponse.json({ error: 'Failed to update settings' }, { status: 500 });
    }
  });
}