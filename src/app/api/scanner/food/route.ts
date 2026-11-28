import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { scannerService } from '@/lib/services/scanner';

export async function POST(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    try {
      const formData = await request.formData();
      const file = formData.get('image') as File;
      const manualQuery = formData.get('query') as string;

      if (!file && !manualQuery) {
        return NextResponse.json(
          { error: 'No image or query provided' },
          { status: 400 }
        );
      }

      // If manual query provided, search database
      if (manualQuery && !file) {
        const results = await scannerService.searchFoodDatabase(manualQuery);
        return NextResponse.json({
          success: true,
          data: results,
          fallbackUsed: true,
          modelUsed: 'database-search',
        });
      }

      // If file provided, try to scan
      if (file) {
        // Convert file to base64 for processing
        const bytes = await file.arrayBuffer();
        const base64 = Buffer.from(bytes).toString('base64');
        const imageData = `data:${file.type};base64,${base64}`;

        const result = await scannerService.scanFood(imageData);

        // If fallback used and we have a manual query, also search database
        if (result.fallbackUsed && manualQuery) {
          const dbResults = await scannerService.searchFoodDatabase(manualQuery);
          return NextResponse.json({
            ...result,
            data: dbResults,
            fallbackUsed: true,
          });
        }

        return NextResponse.json(result);
      }

      return NextResponse.json({
        success: false,
        error: 'Invalid request',
      });
    } catch (error) {
      console.error('Food scanner error:', error);
      return NextResponse.json(
        { error: 'Failed to process food scan' },
        { status: 500 }
      );
    }
  });
}