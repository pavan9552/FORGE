import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { BackupService, type ExportData, type BackupOptions } from '@/lib/services/backup';
import { headers } from 'next/headers';

export async function GET(request: NextRequest) {
  headers();
  return withProfile(request, async (profileId) => {
    try {
      const { searchParams } = new URL(request.url);
      const type = searchParams.get('type') || 'full';
      const includePhotos = searchParams.get('includePhotos') !== 'false';

      const options: BackupOptions = {
        includePhotos,
        includeWorkouts: true,
        includeNutrition: true,
        includeMeasurements: true,
        includeLifestyle: true,
        includeSettings: true,
      };

      const backupService = new BackupService(profileId);
      let data: ExportData;

      switch (type) {
        case 'full':
          data = await backupService.exportFull(options);
          break;
        case 'workouts':
          data = await backupService.exportFull({ ...options, includeNutrition: false, includeMeasurements: false, includeLifestyle: false, includeSettings: false });
          break;
        case 'nutrition':
          data = await backupService.exportFull({ ...options, includeWorkouts: false, includeMeasurements: false, includeLifestyle: false, includeSettings: false });
          break;
        case 'measurements':
          data = await backupService.exportFull({ ...options, includeWorkouts: false, includeNutrition: false, includeLifestyle: false, includeSettings: false });
          break;
        case 'lifestyle':
          data = await backupService.exportFull({ ...options, includeWorkouts: false, includeNutrition: false, includeMeasurements: false, includeSettings: false });
          break;
        case 'settings':
          data = await backupService.exportFull({ ...options, includeWorkouts: false, includeNutrition: false, includeMeasurements: false, includeLifestyle: false });
          break;
        default:
          return NextResponse.json({ error: 'Invalid export type' }, { status: 400 });
      }

      return NextResponse.json(data);
    } catch (error) {
      console.error('Error exporting backup:', error);
      return NextResponse.json({ error: 'Failed to export backup' }, { status: 500 });
    }
  });
}

export async function POST(request: NextRequest) {
  headers();
  return withProfile(request, async (profileId) => {
    try {
      const body = await request.json();
      const { data, options } = body;

      if (!data || !data.version) {
        return NextResponse.json({ error: 'Invalid backup data' }, { status: 400 });
      }

      const backupService = new BackupService(profileId);
      const result = await backupService.restoreFull(data, options);
      return NextResponse.json(result);
    } catch (error) {
      console.error('Error restoring backup:', error);
      return NextResponse.json({ error: 'Failed to restore backup' }, { status: 500 });
    }
  });
}