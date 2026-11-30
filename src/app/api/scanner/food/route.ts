import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { scannerService } from '@/lib/services/scanner';

/**
 * POST /api/scanner/food
 *  - JSON { query }   -> search built-in + this profile's custom foods by name/brand
 *  - JSON { barcode } -> exact barcode lookup
 *  - multipart image  -> image recognition; no model is installed, so this always
 *                        reports that recognition is unavailable (never fabricated).
 */
export async function POST(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    try {
      const contentType = request.headers.get('content-type') ?? '';

      if (contentType.includes('multipart/form-data')) {
        const formData = await request.formData();
        const file = formData.get('image');
        if (!(file instanceof File)) {
          return NextResponse.json({ success: false, error: 'No image provided' }, { status: 400 });
        }
        const result = await scannerService.scanFood(file);
        return NextResponse.json({ ...result, success: result.data !== undefined && result.data.length > 0 });
      }

      let body: Record<string, unknown>;
      try {
        body = await request.json();
      } catch {
        return NextResponse.json({ success: false, error: 'Request body must be JSON { query } or { barcode }' }, { status: 400 });
      }
      const query = typeof body?.query === 'string' ? body.query.trim() : '';
      const barcode = typeof body?.barcode === 'string' ? body.barcode.trim() : '';

      if (barcode) {
        if (!/^[0-9A-Za-z-]{4,64}$/.test(barcode)) {
          return NextResponse.json({ success: false, error: 'Barcode must be 4-64 letters/digits' }, { status: 400 });
        }
        const data = await scannerService.lookupBarcode(profileId, barcode);
        return NextResponse.json({
          success: true,
          data,
          source: 'barcode-lookup',
          ...(data.length === 0 ? { message: `No food with barcode ${barcode} in the local database` } : {}),
        });
      }
      if (query) {
        if (query.length > 100) {
          return NextResponse.json({ success: false, error: 'Query is too long' }, { status: 400 });
        }
        const data = await scannerService.searchFoodDatabase(profileId, query);
        return NextResponse.json({ success: true, data, source: 'database-search' });
      }
      return NextResponse.json({ success: false, error: 'Provide a query or barcode' }, { status: 400 });
    } catch (error) {
      console.error('Food scanner error:', error);
      return NextResponse.json({ success: false, error: 'Failed to search foods' }, { status: 500 });
    }
  });
}
