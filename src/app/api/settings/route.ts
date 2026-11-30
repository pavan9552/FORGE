import { NextRequest, NextResponse } from 'next/server';
import { withProfile } from '@/lib/api-utils';
import { settingsService, validatePreferencesPatch } from '@/lib/services/settings';

/**
 * App preferences for the ACTIVE profile: { units, notifications, appearance }.
 * Profile attributes and targets are NOT stored here — use PUT /api/profiles/[id].
 */
export async function GET(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    return NextResponse.json(await settingsService.getPreferences(profileId));
  });
}

/** PUT { units?: {...}, notifications?: {...}, appearance?: {...} } — partial, merged server-side. */
export async function PUT(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }
    const { patch, errors } = validatePreferencesPatch(body);
    if (errors.length) return NextResponse.json({ error: errors.join('; '), errors }, { status: 400 });
    return NextResponse.json(await settingsService.updatePreferences(profileId, patch));
  });
}

/** DELETE — reset the active profile's app preferences to defaults (logged data is untouched). */
export async function DELETE(request: NextRequest) {
  return withProfile(request, async (profileId) => {
    return NextResponse.json(await settingsService.resetPreferences(profileId));
  });
}
