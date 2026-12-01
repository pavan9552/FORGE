'use client';

import { useState, useEffect, type ComponentProps } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui';
import { WorkoutRoutineBuilder } from '@/components/workout/WorkoutRoutineBuilder';

async function readJson(res: Response) {
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error || `Request failed (${res.status})`);
  return data;
}

export default function NewRoutinePage() {
  const router = useRouter();
  const [availableExercises, setAvailableExercises] = useState<ComponentProps<typeof WorkoutRoutineBuilder>['availableExercises']>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/exercises')
      .then(readJson)
      .then(setAvailableExercises)
      .catch((e: Error) => setLoadError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading || loadError) {
    return (
      <div className="p-4 md:p-6 lg:p-8 space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push('/workouts/routines')} aria-label="Back">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-3xl font-bold text-text-primary">Create Routine</h1>
        </div>
        {loadError ? (
          <div role="alert" className="flex items-start gap-2 p-3 rounded-xl border border-accent-red/40 bg-accent-red-bg/20 text-sm text-accent-red">
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>Could not load exercises: {loadError}</span>
          </div>
        ) : (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-accent-blue border-t-transparent" />
          </div>
        )}
      </div>
    );
  }

  return (
    <WorkoutRoutineBuilder
      availableExercises={availableExercises}
      onCancel={() => router.push('/workouts/routines')}
      onSave={async (data) => {
        await readJson(await fetch('/api/workout-routines', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...data, exercises: data.exercises.map(({ id: _id, ...ex }) => ex) }),
        }));
        router.push('/workouts/routines');
      }}
    />
  );
}
