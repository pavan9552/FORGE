import { prisma } from '@/lib/prisma';

/**
 * App preferences stored on the Settings row (one per profile).
 *
 * NOTE: nutrition/activity TARGETS live on the Profile model (source of truth).
 * Settings.target* columns are legacy and only mirrored for backward compatibility.
 */

export const THEMES = ['system', 'dark', 'light'] as const;
export const ACCENT_COLORS = ['green', 'blue', 'orange', 'red', 'purple'] as const;

export const UNIT_OPTIONS = {
  weight: ['kg', 'lbs'],
  height: ['cm', 'ft/in'],
  distance: ['km', 'mi'],
  energy: ['kcal', 'kJ'],
  temperature: ['°C', '°F'],
} as const;

export const NOTIFICATION_KEYS = [
  'workoutReminders',
  'mealReminders',
  'progressUpdates',
  'weeklyReport',
  'streakAlerts',
  'coachInsights',
] as const;

export type UnitsPrefs = { [K in keyof typeof UNIT_OPTIONS]: (typeof UNIT_OPTIONS)[K][number] };
export type NotificationPrefs = Record<(typeof NOTIFICATION_KEYS)[number], boolean>;
export interface AppearancePrefs {
  theme: (typeof THEMES)[number];
  accentColor: (typeof ACCENT_COLORS)[number];
}

export const DEFAULT_UNITS: UnitsPrefs = { weight: 'kg', height: 'cm', distance: 'km', energy: 'kcal', temperature: '°C' };
export const DEFAULT_NOTIFICATIONS: NotificationPrefs = {
  workoutReminders: true,
  mealReminders: true,
  progressUpdates: true,
  weeklyReport: true,
  streakAlerts: true,
  coachInsights: true,
};
export const DEFAULT_APPEARANCE: AppearancePrefs = { theme: 'dark', accentColor: 'green' };

export interface AppPreferences {
  units: UnitsPrefs;
  notifications: NotificationPrefs;
  appearance: AppearancePrefs;
  updatedAt: string | null;
}

function parseJson(value: string | null | undefined): Record<string, unknown> {
  if (!value) return {};
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function pickUnits(input: Record<string, unknown>, base: UnitsPrefs): UnitsPrefs {
  const out = { ...base } as Record<string, string>;
  for (const [key, options] of Object.entries(UNIT_OPTIONS)) {
    const v = input[key];
    if (typeof v === 'string' && (options as readonly string[]).includes(v)) out[key] = v;
  }
  return out as UnitsPrefs;
}

function pickNotifications(input: Record<string, unknown>, base: NotificationPrefs): NotificationPrefs {
  const out = { ...base };
  for (const key of NOTIFICATION_KEYS) if (typeof input[key] === 'boolean') out[key] = input[key] as boolean;
  return out;
}

function pickAppearance(input: Record<string, unknown>, base: AppearancePrefs): AppearancePrefs {
  const out = { ...base };
  if (typeof input.theme === 'string' && (THEMES as readonly string[]).includes(input.theme)) out.theme = input.theme as AppearancePrefs['theme'];
  if (typeof input.accentColor === 'string' && (ACCENT_COLORS as readonly string[]).includes(input.accentColor)) {
    out.accentColor = input.accentColor as AppearancePrefs['accentColor'];
  }
  return out;
}

type SettingsRow = Awaited<ReturnType<typeof prisma.settings.findUnique>>;

function toPreferences(row: SettingsRow): AppPreferences {
  return {
    units: pickUnits(parseJson(row?.unitsPrefs), DEFAULT_UNITS),
    notifications: pickNotifications(parseJson(row?.notificationPrefs), DEFAULT_NOTIFICATIONS),
    // The Settings.theme column is the fallback when the appearance JSON has no theme yet.
    appearance: pickAppearance(parseJson(row?.appearance), pickAppearance({ theme: row?.theme }, DEFAULT_APPEARANCE)),
    updatedAt: row?.updatedAt ? row.updatedAt.toISOString() : null,
  };
}

export type PreferencesPatch = {
  units?: Record<string, unknown>;
  notifications?: Record<string, unknown>;
  appearance?: Record<string, unknown>;
};

/** Validates a patch; returns errors for unknown sections/values (never silently writes junk). */
export function validatePreferencesPatch(body: unknown): { patch: PreferencesPatch; errors: string[] } {
  const errors: string[] = [];
  const patch: PreferencesPatch = {};
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { patch, errors: ['Body must be a JSON object'] };
  const b = body as Record<string, unknown>;
  const allowed = ['units', 'notifications', 'appearance'];
  for (const key of Object.keys(b)) if (!allowed.includes(key)) errors.push(`Unknown field "${key}"`);

  const section = (name: 'units' | 'notifications' | 'appearance', check: (k: string, v: unknown) => string | null) => {
    const v = b[name];
    if (v === undefined) return;
    if (!v || typeof v !== 'object' || Array.isArray(v)) {
      errors.push(`${name} must be an object`);
      return;
    }
    for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
      const err = check(k, val);
      if (err) errors.push(err);
    }
    patch[name] = v as Record<string, unknown>;
  };

  section('units', (k, v) => {
    const options = (UNIT_OPTIONS as Record<string, readonly string[]>)[k];
    if (!options) return `Unknown unit "${k}"`;
    return typeof v === 'string' && options.includes(v) ? null : `units.${k} must be one of ${options.join(', ')}`;
  });
  section('notifications', (k, v) => {
    if (!(NOTIFICATION_KEYS as readonly string[]).includes(k)) return `Unknown notification "${k}"`;
    return typeof v === 'boolean' ? null : `notifications.${k} must be true/false`;
  });
  section('appearance', (k, v) => {
    if (k === 'theme') {
      return typeof v === 'string' && (THEMES as readonly string[]).includes(v) ? null : `appearance.theme must be one of ${THEMES.join(', ')}`;
    }
    if (k === 'accentColor') {
      return typeof v === 'string' && (ACCENT_COLORS as readonly string[]).includes(v) ? null : `appearance.accentColor must be one of ${ACCENT_COLORS.join(', ')}`;
    }
    return `Unknown appearance field "${k}"`;
  });
  return { patch, errors };
}

export const settingsService = {
  async get(profileId: string) {
    return prisma.settings.findUnique({ where: { profileId } });
  },

  async getPreferences(profileId: string): Promise<AppPreferences> {
    return toPreferences(await prisma.settings.findUnique({ where: { profileId } }));
  },

  /** Merges the patch into the stored JSON (never drops unrelated keys, e.g. accentColor). */
  async updatePreferences(profileId: string, patch: PreferencesPatch): Promise<AppPreferences> {
    const current = toPreferences(await prisma.settings.findUnique({ where: { profileId } }));
    const units = patch.units ? pickUnits(patch.units, current.units) : current.units;
    const notifications = patch.notifications ? pickNotifications(patch.notifications, current.notifications) : current.notifications;
    const appearance = patch.appearance ? pickAppearance(patch.appearance, current.appearance) : current.appearance;

    const data = {
      unitsPrefs: JSON.stringify(units),
      units: units.weight === 'lbs' ? 'imperial' : 'metric',
      notificationPrefs: JSON.stringify(notifications),
      notifications: Object.values(notifications).some(Boolean),
      appearance: JSON.stringify(appearance),
      theme: appearance.theme,
    };
    const row = await prisma.settings.upsert({
      where: { profileId },
      update: data,
      create: { profileId, ...data },
    });
    return toPreferences(row);
  },

  /** Resets app preferences (units, notifications, appearance) of ONE profile to defaults. */
  async resetPreferences(profileId: string): Promise<AppPreferences> {
    return this.updatePreferences(profileId, {
      units: { ...DEFAULT_UNITS },
      notifications: { ...DEFAULT_NOTIFICATIONS },
      appearance: { ...DEFAULT_APPEARANCE },
    });
  },
};
