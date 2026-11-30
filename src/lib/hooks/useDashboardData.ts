'use client';

import { useCallback, useEffect, useState } from 'react';
import { toDateKey } from '@/lib/dates';
import type { DashboardData } from '@/lib/services/analytics';

export type { DashboardData };

async function readError(res: Response): Promise<string> {
  try {
    const body = await res.json();
    if (body && typeof body.error === 'string') return body.error;
  } catch {
    /* ignore non-JSON bodies */
  }
  return `Request failed (${res.status})`;
}

/**
 * Loads the dashboard snapshot for the user's LOCAL today from /api/analytics/dashboard:
 * today's steps/water/sleep/nutrition, yesterday for comparison, Profile targets,
 * recent workouts (WorkoutSession + legacy) and a 7-day series.
 */
export function useDashboardData() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/analytics/dashboard?date=${toDateKey(new Date())}`, { cache: 'no-store' });
      if (!res.ok) throw new Error(await readError(res));
      setData((await res.json()) as DashboardData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { data, loading, error, reload: load };
}
