import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { BackupService, validateBackupData, type ExportData, type BackupOptions, type RestoreOptions } from '@/lib/services/backup';

const EXPORT_TYPES = ['full', 'workouts', 'nutrition', 'measurements', 'lifestyle', 'settings'] as const;

/** GET /api/backup?type=full|workouts|...&includePhotos=true — JSON backup of the ACTIVE profile. */
export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    const { searchParams } = new URL(request.url);
    const type = (searchParams.get('type') || 'full') as (typeof EXPORT_TYPES)[number];
    if (!EXPORT_TYPES.includes(type)) {
      return NextResponse.json({ error: `Invalid export type. Valid: ${EXPORT_TYPES.join(', ')}` }, { status: 400 });
    }
    // Photo metadata is opt-in (image files themselves are not part of the backup).
    const includePhotos = searchParams.get('includePhotos') === 'true';

    const only = (key: keyof BackupOptions): BackupOptions => ({
      includePhotos,
      includeWorkouts: key === 'includeWorkouts',
      includeNutrition: key === 'includeNutrition',
      includeMeasurements: key === 'includeMeasurements',
      includeLifestyle: key === 'includeLifestyle',
      includeSettings: key === 'includeSettings',
    });
    const options: BackupOptions =
      type === 'full'
        ? { includePhotos, includeWorkouts: true, includeNutrition: true, includeMeasurements: true, includeLifestyle: true, includeSettings: true }
        : only(({
            workouts: 'includeWorkouts',
            nutrition: 'includeNutrition',
            measurements: 'includeMeasurements',
            lifestyle: 'includeLifestyle',
            settings: 'includeSettings',
          } as const)[type]);

    const data: ExportData = await new BackupService(profileId).exportFull(options);
    return NextResponse.json(data);
  });
}

/**
 * POST /api/backup  { data: ExportData, options?: RestoreOptions }
 * Restores into the ACTIVE profile in merge mode. `options.dryRun: true` validates and
 * returns what would be created/skipped without writing anything.
 */
export async function POST(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ success: false, error: 'Invalid JSON body', errors: ['Invalid JSON body'] }, { status: 400 });
    }
    const { data, options } = (body ?? {}) as { data?: unknown; options?: Record<string, unknown> };

    const validation = validateBackupData(data);
    if (!validation.ok) {
      return NextResponse.json({ success: false, error: validation.error, errors: [validation.error] }, { status: 400 });
    }
    if (options?.clearExisting) {
      return NextResponse.json(
        { success: false, error: 'Replace mode is not supported; restore merges into the active profile.', errors: ['clearExisting is not supported'] },
        { status: 400 }
      );
    }

    const bool = (v: unknown, fallback: boolean) => (typeof v === 'boolean' ? v : fallback);
    const restoreOptions: RestoreOptions = {
      dryRun: bool(options?.dryRun, false),
      includePhotos: bool(options?.includePhotos, false),
      includeWorkouts: bool(options?.includeWorkouts, true),
      includeNutrition: bool(options?.includeNutrition, true),
      includeMeasurements: bool(options?.includeMeasurements, true),
      includeLifestyle: bool(options?.includeLifestyle, true),
      includeSettings: bool(options?.includeSettings, true),
    };

    const result = await new BackupService(profileId).restoreFull(validation.data, restoreOptions);
    return NextResponse.json(
      { ...result, error: result.success ? undefined : result.errors[result.errors.length - 1] },
      { status: result.success ? 200 : 500 }
    );
  });
}
