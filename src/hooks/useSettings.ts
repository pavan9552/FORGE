'use client';

import { useState, useEffect, useCallback } from 'react';

interface ProfileSettings {
  name: string;
  email: string;
  height: number;
  weight: number;
  age: number;
  gender: string;
  activityLevel: string;
  goal: string;
}

interface UnitsSettings {
  weight: string;
  height: string;
  distance: string;
  energy: string;
  temperature: string;
}

interface NotificationSettings {
  workoutReminders: boolean;
  mealReminders: boolean;
  progressUpdates: boolean;
  weeklyReport: boolean;
  streakAlerts: boolean;
  coachInsights: boolean;
}

interface AppearanceSettings {
  theme: string;
  accentColor: string;
}

interface SettingsData {
  profile: ProfileSettings;
  units: UnitsSettings;
  notifications: NotificationSettings;
  appearance: AppearanceSettings;
  theme: string;
  units_: string;
  notifications_: boolean;
  targetCalories?: number;
  targetProtein?: number;
  targetCarbs?: number;
  targetFat?: number;
  targetFiber?: number;
}

const defaultSettings: SettingsData = {
  profile: {
    name: 'Athlete',
    email: '',
    height: 178,
    weight: 82.5,
    age: 28,
    gender: 'male',
    activityLevel: 'moderately_active',
    goal: 'recomp',
  },
  units: {
    weight: 'kg',
    height: 'cm',
    distance: 'km',
    energy: 'kcal',
    temperature: '°C',
  },
  notifications: {
    workoutReminders: true,
    mealReminders: true,
    progressUpdates: true,
    weeklyReport: true,
    streakAlerts: true,
    coachInsights: true,
  },
  appearance: {
    theme: 'system',
    accentColor: 'green',
  },
  theme: 'system',
  units_: 'metric',
  notifications_: true,
};

export function useSettings() {
  const [settings, setSettings] = useState<SettingsData>(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSettings = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/settings');
      if (res.ok) {
        const data = await res.json();
        if (data) {
          // Parse JSON fields
          const profile = data.profile ? JSON.parse(data.profile) : null;
          const unitsPrefs = data.unitsPrefs ? JSON.parse(data.unitsPrefs) : null;
          const notificationPrefs = data.notificationPrefs ? JSON.parse(data.notificationPrefs) : null;
          const appearance = data.appearance ? JSON.parse(data.appearance) : null;

          setSettings(prev => ({
            ...prev,
            profile: { ...prev.profile, ...profile },
            units: { ...prev.units, ...unitsPrefs },
            notifications: { ...prev.notifications, ...notificationPrefs },
            appearance: { ...prev.appearance, ...appearance },
            theme: data.theme || appearance?.theme || 'system',
            units_: data.units || 'metric',
            notifications_: data.notifications || true,
            targetCalories: data.targetCalories,
            targetProtein: data.targetProtein,
            targetCarbs: data.targetCarbs,
            targetFat: data.targetFat,
            targetFiber: data.targetFiber,
          }));
        }
      }
    } catch (err) {
      console.error('Failed to fetch settings:', err);
      setError('Failed to load settings');
    } finally {
      setLoading(false);
    }
  }, []);

  const saveSettings = useCallback(async (section: 'profile' | 'units' | 'notifications' | 'appearance', data: Partial<ProfileSettings | UnitsSettings | NotificationSettings | AppearanceSettings>) => {
    setSaving(true);
    setError(null);
    try {
      // Map section names to API field names
      const fieldMap: Record<string, string> = {
        profile: 'profile',
        units: 'unitsPrefs',
        notifications: 'notificationPrefs',
        appearance: 'appearance',
      };

      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [fieldMap[section]]: data }),
      });
      if (!res.ok) throw new Error('Failed to save');

      setSettings(prev => {
        const newSection = { ...(prev[section] as object), ...data } as SettingsData[keyof SettingsData];
        return { ...prev, [section]: newSection };
      });
      return true;
    } catch (err) {
      console.error('Failed to save settings:', err);
      setError('Failed to save settings');
      return false;
    } finally {
      setSaving(false);
    }
  }, []);

  const saveProfile = useCallback(async (data: Partial<ProfileSettings>) => {
    return saveSettings('profile', data);
  }, [saveSettings]);

  const saveUnits = useCallback(async (data: Partial<UnitsSettings>) => {
    const result = await saveSettings('units', data);
    if (result) {
      // Also save units format to settings table
      const unitsFormat = data.weight === 'lbs' ? 'imperial' : 'metric';
      await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ units: unitsFormat }),
      });
    }
    return result;
  }, [saveSettings]);

  const saveNotifications = useCallback(async (data: Partial<NotificationSettings>) => {
    const result = await saveSettings('notifications', data);
    if (result && data.workoutReminders !== undefined) {
      await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notifications: data.workoutReminders }),
      });
    }
    return result;
  }, [saveSettings]);

  const saveAppearance = useCallback(async (data: Partial<AppearanceSettings>) => {
    const result = await saveSettings('appearance', data);
    if (result && data.theme) {
      await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ theme: data.theme }),
      });
    }
    return result;
  }, [saveSettings]);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  return {
    settings,
    loading,
    saving,
    error,
    saveProfile,
    saveUnits,
    saveNotifications,
    saveAppearance,
    refetch: fetchSettings,
  };
}