'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import type { AppPreferences, UnitsPrefs, NotificationPrefs, AppearancePrefs } from '@/lib/services/settings';

export type { AppPreferences, UnitsPrefs, NotificationPrefs, AppearancePrefs };

/** Editable Profile fields (stored on the Profile model via PUT /api/profiles/[id]). */
export interface ProfileFields {
  name: string;
  age: number | null;
  height: number | null;
  weight: number | null;
  gender: string | null;
  fitnessGoal: string | null;
  fitnessLevel: string | null;
  activityLevel: string | null;
  targetCalories: number | null;
  targetProtein: number | null;
  targetCarbs: number | null;
  targetFat: number | null;
  targetFiber: number | null;
  targetSteps: number | null;
  targetWater: number | null;
  targetSleep: number | null;
}

export interface ActiveProfile extends ProfileFields {
  id: string;
  avatar: string | null;
}

export type SaveStatus = { state: 'idle' | 'saving' | 'saved' | 'error'; message?: string };

const PROFILE_KEYS: Array<keyof ProfileFields> = [
  'name', 'age', 'height', 'weight', 'gender', 'fitnessGoal', 'fitnessLevel', 'activityLevel',
  'targetCalories', 'targetProtein', 'targetCarbs', 'targetFat', 'targetFiber', 'targetSteps', 'targetWater', 'targetSleep',
];

const DEBOUNCE_MS = 600;

async function readError(res: Response): Promise<string> {
  try {
    const body = await res.json();
    if (body && typeof body.error === 'string') return body.error;
  } catch {
    /* non-JSON */
  }
  return `Request failed (${res.status})`;
}

function pickProfile(raw: Record<string, unknown>): ActiveProfile {
  const out: Record<string, unknown> = { id: raw.id, avatar: raw.avatar ?? null };
  for (const k of PROFILE_KEYS) out[k] = raw[k] ?? (k === 'name' ? '' : null);
  return out as unknown as ActiveProfile;
}

export function useSettings() {
  const [profile, setProfile] = useState<ActiveProfile | null>(null);
  const [prefs, setPrefs] = useState<AppPreferences | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [profileStatus, setProfileStatus] = useState<SaveStatus>({ state: 'idle' });
  const [prefsStatus, setPrefsStatus] = useState<SaveStatus>({ state: 'idle' });

  const pending = useRef<Partial<ProfileFields>>({});
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const profileId = useRef<string | null>(null);
  const requestSeq = useRef(0);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [pRes, sRes] = await Promise.all([fetch('/api/profiles/current', { cache: 'no-store' }), fetch('/api/settings', { cache: 'no-store' })]);
      if (!pRes.ok) throw new Error(`Profile: ${await readError(pRes)}`);
      if (!sRes.ok) throw new Error(`Preferences: ${await readError(sRes)}`);
      const p = pickProfile(await pRes.json());
      profileId.current = p.id;
      setProfile(p);
      setPrefs(await sRes.json());
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load settings');
    } finally {
      setLoading(false);
    }
  }, []);

  const flushProfile = useCallback(async () => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    const changes = pending.current;
    pending.current = {};
    if (!profileId.current || Object.keys(changes).length === 0) return;
    const seq = ++requestSeq.current;
    setProfileStatus({ state: 'saving' });
    try {
      const res = await fetch(`/api/profiles/${profileId.current}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(changes),
      });
      if (!res.ok) throw new Error(await readError(res));
      // Only the latest request decides the visible status.
      if (seq === requestSeq.current && Object.keys(pending.current).length === 0) setProfileStatus({ state: 'saved' });
    } catch (err) {
      if (seq === requestSeq.current) setProfileStatus({ state: 'error', message: err instanceof Error ? err.message : 'Save failed' });
    }
  }, []);

  /** Updates local state immediately and saves to the Profile after a short pause in typing. */
  const updateProfile = useCallback(
    (changes: Partial<ProfileFields>) => {
      setProfile((prev) => (prev ? { ...prev, ...changes } : prev));
      pending.current = { ...pending.current, ...changes };
      setProfileStatus({ state: 'saving' });
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        void flushProfile();
      }, DEBOUNCE_MS);
    },
    [flushProfile]
  );

  const savePrefs = useCallback(async (patch: { units?: Partial<UnitsPrefs>; notifications?: Partial<NotificationPrefs>; appearance?: Partial<AppearancePrefs> }) => {
    setPrefs((prev) =>
      prev
        ? {
            ...prev,
            units: { ...prev.units, ...patch.units },
            notifications: { ...prev.notifications, ...patch.notifications },
            appearance: { ...prev.appearance, ...patch.appearance },
          }
        : prev
    );
    setPrefsStatus({ state: 'saving' });
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error(await readError(res));
      setPrefs(await res.json());
      setPrefsStatus({ state: 'saved' });
      return true;
    } catch (err) {
      setPrefsStatus({ state: 'error', message: err instanceof Error ? err.message : 'Save failed' });
      // Re-sync with the server so the UI never shows an unsaved value as saved.
      try {
        const res = await fetch('/api/settings', { cache: 'no-store' });
        if (res.ok) setPrefs(await res.json());
      } catch {
        /* keep error status */
      }
      return false;
    }
  }, []);

  const resetPrefs = useCallback(async () => {
    setPrefsStatus({ state: 'saving' });
    try {
      const res = await fetch('/api/settings', { method: 'DELETE' });
      if (!res.ok) throw new Error(await readError(res));
      setPrefs(await res.json());
      setPrefsStatus({ state: 'saved' });
      return true;
    } catch (err) {
      setPrefsStatus({ state: 'error', message: err instanceof Error ? err.message : 'Reset failed' });
      return false;
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Flush pending profile edits when leaving the page.
  useEffect(() => {
    return () => {
      if (timer.current && profileId.current && Object.keys(pending.current).length) {
        clearTimeout(timer.current);
        void fetch(`/api/profiles/${profileId.current}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(pending.current),
          keepalive: true,
        });
      }
    };
  }, []);

  return {
    profile,
    prefs,
    loading,
    loadError,
    profileStatus,
    prefsStatus,
    updateProfile,
    flushProfile,
    savePrefs,
    resetPrefs,
    reload: load,
  };
}
