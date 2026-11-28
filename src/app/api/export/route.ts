import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { BackupService, type CSVExportResult } from '@/lib/services/backup';

export async function GET(request: NextRequest) {
  // Force dynamic by accessing request.url
  request.url;
  return withProfile(request, async (profileId) => {
    try {
      const { searchParams } = new URL(request.url);
      const type = searchParams.get('type') || 'nutrition';
      const format = searchParams.get('format') || 'csv';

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
        case 'full':
          const fullData = await backupService.exportFullJSON();
          return NextResponse.json(fullData);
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
      console.error('Error exporting CSV:', error);
      return NextResponse.json({ error: 'Failed to export CSV' }, { status: 500 });
    }
  });
}