'use client';

import { useState } from 'react';
import { X, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui';
import { Input } from '@/components/ui';

const CATEGORIES = ['chest', 'back', 'legs', 'shoulders', 'arms', 'core', 'cardio'];
const EQUIPMENT = ['barbell', 'dumbbell', 'machine', 'cable', 'bodyweight', 'kettlebell', 'band', 'other'];

export interface ExerciseFormValues {
  name: string;
  category: string;
  muscleGroup: string[];
  equipment: string | null;
  instructions: string | null;
  videoUrl: string | null;
}

interface ExerciseFormModalProps {
  title: string;
  initial?: Partial<ExerciseFormValues>;
  submitLabel: string;
  /** Should throw an Error with a readable message on failure. */
  onSubmit: (values: ExerciseFormValues) => Promise<void>;
  onClose: () => void;
}

/** Create / edit a custom exercise. */
export function ExerciseFormModal({ title, initial, submitLabel, onSubmit, onClose }: ExerciseFormModalProps) {
  const [name, setName] = useState(initial?.name ?? '');
  const [category, setCategory] = useState(initial?.category ?? 'chest');
  const [muscles, setMuscles] = useState((initial?.muscleGroup ?? []).join(', '));
  const [equipment, setEquipment] = useState(initial?.equipment ?? 'barbell');
  const [instructions, setInstructions] = useState(initial?.instructions ?? '');
  const [videoUrl, setVideoUrl] = useState(initial?.videoUrl ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Name is required');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        name: name.trim(),
        category,
        muscleGroup: muscles.split(',').map(m => m.trim()).filter(Boolean),
        equipment: equipment || null,
        instructions: instructions.trim() || null,
        videoUrl: videoUrl.trim() || null,
      });
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  };

  const fieldClass = 'w-full px-3 py-2 bg-bg-tertiary border border-border-primary rounded-xl text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-blue';

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="bg-bg-primary border border-border-primary rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-4"
        role="dialog"
        aria-label={title}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-text-primary">{title}</h2>
          <Button type="button" variant="ghost" size="icon" onClick={onClose} aria-label="Close"><X className="w-5 h-5" /></Button>
        </div>

        {error && (
          <div role="alert" className="flex items-start gap-2 p-3 rounded-xl border border-accent-red/40 bg-accent-red-bg/20 text-sm text-accent-red">
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Name</label>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Landmine Press" autoFocus />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className={fieldClass}>
              {CATEGORIES.map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">Equipment</label>
            <select value={equipment ?? ''} onChange={(e) => setEquipment(e.target.value)} className={fieldClass}>
              {EQUIPMENT.map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Muscles worked (comma separated)</label>
          <Input value={muscles} onChange={(e) => setMuscles(e.target.value)} placeholder="chest, triceps, front delts" />
        </div>
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Instructions (optional)</label>
          <textarea value={instructions} onChange={(e) => setInstructions(e.target.value)} rows={3} className={fieldClass} />
        </div>
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Video URL (optional)</label>
          <Input value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="https://..." />
        </div>
        <div className="flex gap-2 pt-2">
          <Button type="button" variant="ghost" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" className="flex-1" disabled={saving}>{saving ? 'Saving…' : submitLabel}</Button>
        </div>
      </form>
    </div>
  );
}
