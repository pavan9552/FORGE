import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { scannerService } from '@/lib/services/scanner';

/**
 * POST /api/scanner/equipment
 *  - JSON { query }  -> search the static equipment reference list (not detection)
 *  - multipart image -> image recognition; no model is installed, so this always
 *                       reports that recognition is unavailable.
 */
export async function POST(request: NextRequest) {
  return withProfile(request, async () => {
    try {
      const contentType = request.headers.get('content-type') ?? '';

      if (contentType.includes('multipart/form-data')) {
        const formData = await request.formData();
        const file = formData.get('image');
        if (!(file instanceof File)) {
          return NextResponse.json({ success: false, error: 'No image provided' }, { status: 400 });
        }
        const result = await scannerService.scanEquipment(file);
        return NextResponse.json({ ...result, success: result.data !== undefined && result.data.length > 0 });
      }

      let body: Record<string, unknown>;
      try {
        body = await request.json();
      } catch {
        return NextResponse.json({ success: false, error: 'Request body must be JSON { query }' }, { status: 400 });
      }
      const query = typeof body?.query === 'string' ? body.query.trim() : '';
      if (!query) return NextResponse.json({ success: false, error: 'Provide a query' }, { status: 400 });
      if (query.length > 100) return NextResponse.json({ success: false, error: 'Query is too long' }, { status: 400 });

      const data = await scannerService.searchEquipmentDatabase(query);
      return NextResponse.json({ success: true, data, source: 'static-reference-list' });
    } catch (error) {
      console.error('Equipment scanner error:', error);
      return NextResponse.json({ success: false, error: 'Failed to search equipment' }, { status: 500 });
    }
  });
}
