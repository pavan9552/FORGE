import { NextResponse } from 'next/server';
import { parseDateKey } from '@/lib/dates';
import { parseTimeRange, type TimeRange } from '@/lib/services/analytics';

/**
 * Parses `range`, `start`, `end` (yyyy-mm-dd local day keys).
 * - Presets (7d, 30d, ...) end at `end` (default today); `start` is ignored.
 * - `custom` requires `start` and `end`, start <= end.
 */
export function parseRangeParams(
  searchParams: URLSearchParams,
  fallback: TimeRange
): { range: TimeRange; start?: Date; end?: Date } | NextResponse {
  const range = parseTimeRange(searchParams.get('range'), fallback);
  const startRaw = searchParams.get('start');
  const endRaw = searchParams.get('end');
  const start = startRaw ? parseDateKey(startRaw) : null;
  const end = endRaw ? parseDateKey(endRaw) : null;
  if (startRaw && !start) return NextResponse.json({ error: 'start must be yyyy-mm-dd' }, { status: 400 });
  if (endRaw && !end) return NextResponse.json({ error: 'end must be yyyy-mm-dd' }, { status: 400 });
  if (range === 'custom') {
    if (!start || !end) return NextResponse.json({ error: 'custom range requires start and end (yyyy-mm-dd)' }, { status: 400 });
    if (start > end) return NextResponse.json({ error: 'start must be on or before end' }, { status: 400 });
    return { range, start, end };
  }
  return { range, end: end ?? undefined };
}
