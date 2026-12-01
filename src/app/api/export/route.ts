import { NextRequest, NextResponse } from 'next/server';
import { unstable_rethrow } from 'next/navigation';
import { withProfile } from '@/lib/api-utils';
import { BackupService, type CSVExportResult } from '@/lib/services/backup';

export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    try {
      const { searchParams } = new URL(request.url);
      const type = searchParams.get('type') || 'nutrition';

      const backupService = new BackupService(profileId);
      let result: CSVExportResult;

      switch (type) {
        case 'nutrition':
          result = await backupService.exportNutritionCSV(profileId);
          break;
        case 'workouts':
          result = await backupService.exportWorkoutsCSV(profileId);
          break;
        case 'weight':
          result = await backupService.exportWeightHistoryCSV(profileId);
          break;
        case 'measurements':
          result = await backupService.exportMeasurementsCSV(profileId);
          break;
        case 'full': {
          const includePhotos = searchParams.get('includePhotos') === 'true';
          const fullData = await backupService.exportFullJSON({ includePhotos });
          const day = new Date();
          const key = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
          return new NextResponse(JSON.stringify(fullData, null, 2), {
            headers: {
              'Content-Type': 'application/json',
              'Content-Disposition': `attachment; filename="forge-backup-${key}.json"`,
            },
          });
        }
        default:
          return NextResponse.json({ error: 'Invalid export type' }, { status: 400 });
      }

      return new NextResponse(result.content, {
        headers: {
          'Content-Type': result.mimeType,
          'Content-Disposition': `attachment; filename="${result.filename}"`,
        },
      });
    } catch (error) {
      unstable_rethrow(error);
      console.error('Error exporting CSV:', error);
      return NextResponse.json({ error: 'Failed to export CSV' }, { status: 500 });
    }
  });
}