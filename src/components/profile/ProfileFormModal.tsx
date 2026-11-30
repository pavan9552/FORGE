'use client';

import { useEffect, useState } from 'react';
import { readApiError, type ProfileSummary } from './useProfiles';

const INPUT =
  'w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500';

const NUMBER_FIELDS: Array<{ name: keyof ProfileSummary; label: string; step?: string; int?: boolean; min: number; max: number }> = [
  { name: 'age', label: 'Age', int: true, min: 1, max: 120 },
  { name: 'height', label: 'Height (cm)', step: '0.1', min: 50, max: 300 },
  { name: 'weight', label: 'Weight (kg)', step: '0.1', min: 20, max: 500 },
];

const TARGET_FIELDS: Array<{ name: keyof ProfileSummary; label: string; step?: string; int?: boolean; min: number; max: number }> = [
  { name: 'targetCalories', label: 'Calories', int: true, min: 0, max: 20000 },
  { name: 'targetProtein', label: 'Protein (g)', step: '0.1', min: 0, max: 2000 },
  { name: 'targetCarbs', label: 'Carbs (g)', step: '0.1', min: 0, max: 3000 },
  { name: 'targetFat', label: 'Fat (g)', step: '0.1', min: 0, max: 1000 },
  { name: 'targetFiber', label: 'Fiber (g)', step: '0.1', min: 0, max: 500 },
  { name: 'targetSteps', label: 'Steps', int: true, min: 0, max: 200000 },
  { name: 'targetWater', label: 'Water (L)', step: '0.1', min: 0, max: 20 },
  { name: 'targetSleep', label: 'Sleep (h)', step: '0.1', min: 0, max: 24 },
];

const SELECTS: Array<{ name: keyof ProfileSummary; label: string; options: Array<[string, string]> }> = [
  { name: 'fitnessGoal', label: 'Fitness Goal', options: [['muscle_gain', 'Muscle Gain'], ['fat_loss', 'Fat Loss'], ['maintenance', 'Maintenance'], ['strength', 'Strength'], ['endurance', 'Endurance']] },
  { name: 'fitnessLevel', label: 'Fitness Level', options: [['beginner', 'Beginner'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced']] },
  { name: 'activityLevel', label: 'Activity Level', options: [['sedentary', 'Sedentary'], ['light', 'Light'], ['moderate', 'Moderate'], ['very_active', 'Very Active'], ['extra_active', 'Extra Active']] },
];

/**
 * Create / edit a profile. In edit mode empty fields are sent as null (clears them);
 * in create mode empty fields are omitted. Server errors are shown verbatim.
 */
export function ProfileFormModal({
  mode,
  profile,
  onClose,
  onSaved,
}: {
  mode: 'create' | 'edit';
  profile?: ProfileSummary | null;
  onClose: () => void;
  onSaved: (saved: { id: string }) => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose, saving]);

  const handleSubmit = async (form: HTMLFormElement) => {
    setError(null);
    const fd = new FormData(form);
    const body: Record<string, string | number | null> = {};
    const name = String(fd.get('name') ?? '').trim();
    if (!name) {
      setError('Name is required');
      return;
    }
    body.name = name;
    const avatar = String(fd.get('avatar') ?? '').trim();
    if (avatar) body.avatar = avatar;
    else if (mode === 'edit') body.avatar = null;

    for (const f of [...NUMBER_FIELDS, ...TARGET_FIELDS]) {
      const raw = String(fd.get(f.name) ?? '').trim();
      if (mode === 'edit' && raw === val(f.name)) continue; // unchanged
      if (raw === '') {
        if (mode === 'edit') body[f.name] = null;
        continue;
      }
      const n = Number(raw);
      if (!Number.isFinite(n) || n < f.min || n > f.max) {
        setError(`${f.label} must be between ${f.min} and ${f.max}`);
        return;
      }
      body[f.name] = f.int ? Math.round(n) : n;
    }
    for (const s of SELECTS) {
      const raw = String(fd.get(s.name) ?? '');
      if (mode === 'edit' && raw === val(s.name)) continue; // unchanged (keeps legacy values intact)
      if (raw) body[s.name] = raw;
      else if (mode === 'edit') body[s.name] = null;
    }

    setSaving(true);
    try {
      const res = await fetch(mode === 'create' ? '/api/profiles' : `/api/profiles/${profile!.id}`, {
        method: mode === 'create' ? 'POST' : 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(await readApiError(res));
      const saved = await res.json();
      onSaved(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const val = (key: keyof ProfileSummary) => {
    const v = profile?.[key];
    return v === null || v === undefined || typeof v === 'object' ? '' : String(v);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget && !saving) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-labelledby="profile-form-title" className="w-full max-w-md bg-slate-900 rounded-xl border border-slate-700 p-6 max-h-[90vh] overflow-y-auto">
        <h2 id="profile-form-title" className="text-xl font-semibold text-white mb-6">{mode === 'create' ? 'Create New Profile' : `Edit ${profile?.name ?? 'Profile'}`}</h2>
        <form onSubmit={(e) => { e.preventDefault(); void handleSubmit(e.currentTarget); }}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Name *</label>
              <input name="name" type="text" required maxLength={50} defaultValue={val('name')} placeholder="e.g., Main, Cutting, Bulking" className={INPUT} />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Avatar (emoji)</label>
              <input name="avatar" type="text" maxLength={8} defaultValue={val('avatar')} placeholder="💪" className={INPUT} />
            </div>
            <div className="grid grid-cols-3 gap-3">
              {NUMBER_FIELDS.map((f) => (
                <div key={f.name}>
                  <label className="block text-sm font-medium text-slate-300 mb-1">{f.label}</label>
                  <input name={f.name} type="number" step={f.step ?? '1'} min={f.min} max={f.max} defaultValue={val(f.name)} className={INPUT} />
                </div>
              ))}
            </div>
            {SELECTS.map((s) => (
              <div key={s.name}>
                <label className="block text-sm font-medium text-slate-300 mb-1">{s.label}</label>
                <select name={s.name} defaultValue={val(s.name) || (mode === 'create' && s.name === 'activityLevel' ? 'moderate' : '')} className={INPUT}>
                  <option value="">Not set</option>
                  {val(s.name) && !s.options.some(([v]) => v === val(s.name)) && (
                    <option value={val(s.name)}>{val(s.name)} (old value)</option>
                  )}
                  {s.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </div>
            ))}
            <div className="pt-4 border-t border-slate-700">
              <p className="text-xs text-slate-400 mb-3">Daily targets (optional — leave empty for no target)</p>
              <div className="grid grid-cols-2 gap-2">
                {TARGET_FIELDS.map((f) => (
                  <input key={f.name} name={f.name} type="number" step={f.step ?? '1'} min={f.min} max={f.max} placeholder={f.label} aria-label={f.label} defaultValue={val(f.name)} className={INPUT} />
                ))}
              </div>
            </div>
          </div>
          {error && <p className="mt-4 text-sm text-red-400" role="alert">{error}</p>}
          <div className="flex gap-3 mt-6">
            <button type="button" onClick={onClose} disabled={saving} className="flex-1 px-4 py-2 text-slate-300 bg-slate-800 border border-slate-700 rounded-lg hover:bg-slate-700 transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="flex-1 px-4 py-2 text-slate-900 bg-emerald-500 border border-emerald-500 rounded-lg hover:bg-emerald-400 transition-colors disabled:opacity-50">
              {saving ? 'Saving…' : mode === 'create' ? 'Create Profile' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
