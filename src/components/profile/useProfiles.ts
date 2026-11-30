'use client';

import { useCallback, useEffect, useState } from 'react';

export interface ProfileSummary {
  id: string;
  name: string;
  avatar?: string | null;
  age?: number | null;
  height?: number | null;
  weight?: number | null;
  gender?: string | null;
  fitnessGoal?: string | null;
  fitnessLevel?: string | null;
  activityLevel?: string | null;
  targetCalories?: number | null;
  targetProtein?: number | null;
  targetCarbs?: number | null;
  targetFat?: number | null;
  targetFiber?: number | null;
  targetSteps?: number | null;
  targetWater?: number | null;
  targetSleep?: number | null;
  sortOrder: number;
  _count: {
    workouts: number;
    meals: number;
    measurements: number;
    workoutSessions: number;
  };
}

export async function readApiError(res: Response): Promise<string> {
  try {
    const body = await res.json();
    if (body && typeof body.error === 'string') return body.error;
  } catch {
    /* non-JSON */
  }
  return `Request failed (${res.status})`;
}

/** Profiles of the current user. Active state comes from User.activeProfileId (via the API). */
export function useProfiles() {
  const [profiles, setProfiles] = useState<ProfileSummary[]>([]);
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null);
  const [maxProfiles, setMaxProfiles] = useState(10);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch('/api/profiles', { cache: 'no-store' });
      if (!res.ok) throw new Error(await readApiError(res));
      const data = await res.json();
      setProfiles(Array.isArray(data.profiles) ? data.profiles : []);
      setActiveProfileId(typeof data.activeProfileId === 'string' ? data.activeProfileId : null);
      if (typeof data.maxProfiles === 'number') setMaxProfiles(data.maxProfiles);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load profiles');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  /** Switches the active profile. Throws with the server's message on failure. */
  const switchTo = useCallback(async (id: string) => {
    const res = await fetch(`/api/profiles/${id}/switch`, { method: 'POST' });
    if (!res.ok) throw new Error(await readApiError(res));
    setActiveProfileId(id);
  }, []);

  /** Deletes a profile (and all its data). Returns the new active profile id. */
  const remove = useCallback(async (id: string): Promise<string | null> => {
    const res = await fetch(`/api/profiles/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error(await readApiError(res));
    const data = await res.json().catch(() => ({}));
    return typeof data.activeProfileId === 'string' ? data.activeProfileId : null;
  }, []);

  const activeProfile = profiles.find((p) => p.id === activeProfileId) ?? null;

  return { profiles, activeProfileId, activeProfile, maxProfiles, loading, error, reload, switchTo, remove };
}
