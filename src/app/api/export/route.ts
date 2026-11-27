import { NextRequest, NextResponse } from 'next/server';
import { withUser } from '@/lib/api-utils';
import { backupService, type CSVExportResult } from '@/lib/services/backup';
import { headers } from 'next/headers';

export async function GET(request: NextRequest) {
  headers();
  return withUser(request, async (userId) => {
    try {
      const { searchParams } = new URL(request.url);
      const type = searchParams.get('type') || 'nutrition';
      const format = searchParams.get('format') || 'csv';

      let result: CSVExportResult;

      switch (type) {
        case 'nutrition':
          result = await backupService.exportNutritionCSV();
          break;
        case 'workouts':
          result = await backupService.exportWorkoutsCSV();
          break;
        case 'weight':
          result = await backupService.exportWeightHistoryCSV();
          break;
        case 'measurements':
          result = await backupService.exportMeasurementsCSV();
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