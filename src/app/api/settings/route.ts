import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { settingsService } from '@/lib/services';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const settings = await settingsService.get(profileId);
    return NextResponse.json(settings);
  });
}

export async function PUT(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    try {
      const body = await request.json();

      // Build update data with proper JSON stringification for special fields
      const updateData: any = {};

      // Copy over regular fields
      const regularFields = ['theme', 'units', 'language', 'notifications', 'autoBackup', 'backupFrequency', 'dataRetention', 'targetCalories', 'targetProtein', 'targetCarbs', 'targetFat', 'targetFiber'];
      for (const field of regularFields) {
        if (body[field] !== undefined) {
          updateData[field] = body[field];
        }
      }

      // Handle JSON fields
      if (body.profile) {
        updateData.profile = JSON.stringify(body.profile);
      }
      if (body.unitsPrefs) {
        updateData.unitsPrefs = JSON.stringify(body.unitsPrefs);
      }
      if (body.notificationPrefs) {
        updateData.notificationPrefs = JSON.stringify(body.notificationPrefs);
      }
      if (body.appearance) {
        updateData.appearance = JSON.stringify(body.appearance);
      }

      const settings = await settingsService.upsert(profileId, updateData);
      return NextResponse.json(settings);
    } catch (error) {
      console.error('Error updating settings:', error);
      return NextResponse.json({ error: 'Failed to update settings' }, { status: 500 });
    }
  });
}