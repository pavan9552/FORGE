'use client';

import { useState, useEffect, useCallback, useRef, Suspense } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Dumbbell } from 'lucide-react';
import { Card, CardContent } from '@/components/ui';
import { Button } from '@/components/ui';
import { WorkoutSession, type SessionData, type PreviousPerformance, type SetPatch } from '@/components/workout/WorkoutSession';
import { CompletedSessionView, type NewRecord } from '@/components/workout/CompletedSessionView';

async function readJson(res: Response) {
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error || `Request failed (${res.status})`);
  return data;
}

export default function WorkoutSessionPage() {
  return (
    <Suspense fallback={<FullPageSpinner />}>
      <WorkoutSessionContent />
    </Suspense>
  );
}

function FullPageSpinner() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-bg-primary">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-accent-blue border-t-transparent" />
    </div>
  );
}

function WorkoutSessionContent() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [session, setSession] = useState<SessionData | null>(null);
  const [previousPerformance, setPreviousPerformance] = useState<PreviousPerformance[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [newRecords, setNewRecords] = useState<NewRecord[] | null>(null);
  const [busy, setBusy] = useState(false);
  // All mutations run strictly in order so responses never overwrite newer edits.
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const enqueue = useCallback(<T,>(fn: () => Promise<T>): Promise<T> => {
    const next = queue.current.then(fn, fn);
    queue.current = next.catch(() => undefined);
    return next;
  }, []);

  const loadSession = useCallback(async () => {
    try {
      const data = await readJson(await fetch(`/api/workout-sessions/${id}`));
      setSession(data);
      setLoadError(null);
    } catch (e) {
      setLoadError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadSession();
    fetch(`/api/workout-sessions/${id}/previous-performance`)
      .then(readJson)
      .then(setPreviousPerformance)
      .catch((e: Error) => setError(`Couldn't load previous performance: ${e.message}`));
  }, [id, loadSession]);

  /** PUT an action; on success replace the session with the server's copy. */
  const runAction = useCallback(async (body: Record<string, unknown>): Promise<(SessionData & { newRecords?: NewRecord[] }) | null> => {
    try {
      const data = await enqueue(async () => readJson(await fetch(`/api/workout-sessions/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })));
      setSession(data);
      return data;
    } catch (e) {
      setError((e as Error).message);
      return null;
    }
  }, [enqueue, id]);

  const handleUpdateSet = useCallback((sessionExerciseId: string, setNumber: number, data: SetPatch) => {
    // Optimistic: apply locally now, persist in order; on failure show the error and reload truth.
    setSession(prev => prev && ({
      ...prev,
      exercises: prev.exercises.map(ex => ex.id === sessionExerciseId
        ? { ...ex, sets: ex.sets.map(s => s.setNumber === setNumber ? { ...s, ...data } : s) }
        : ex),
    }));
    enqueue(async () => readJson(await fetch(`/api/workout-sessions/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionExerciseId, setNumber, ...data }),
    }))).catch((e: Error) => {
      setError(`Set ${setNumber} was not saved: ${e.message}`);
      loadSession();
    });
  }, [enqueue, id, loadSession]);

  const handleUpdateExerciseNotes = useCallback((sessionExerciseId: string, notes: string) => {
    enqueue(async () => readJson(await fetch(`/api/workout-sessions/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'updateExerciseNotes', sessionExerciseId, notes }),
    })))
      .then((data: SessionData) => setSession(prev => prev && ({
        ...prev,
        exercises: prev.exercises.map(ex => ex.id === sessionExerciseId
          ? { ...ex, notes: data.exercises.find(e => e.id === sessionExerciseId)?.notes ?? notes }
          : ex),
      })))
      .catch((e: Error) => setError(`Exercise notes were not saved: ${e.message}`));
  }, [enqueue, id]);

  const handleUpdateSessionNotes = useCallback((notes: string) => {
    enqueue(async () => readJson(await fetch(`/api/workout-sessions/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notes }),
    })))
      .then(() => setSession(prev => prev && ({ ...prev, notes })))
      .catch((e: Error) => setError(`Session notes were not saved: ${e.message}`));
  }, [enqueue, id]);

  const handleFinish = async () => {
    const result = await runAction({ action: 'complete' });
    if (result) {
      setNewRecords(result.newRecords ?? []);
      setEditing(false);
    }
  };

  const handleDiscard = async () => {
    try {
      await enqueue(async () => readJson(await fetch(`/api/workout-sessions/${id}`, { method: 'DELETE' })));
      router.push('/workouts');
    } catch (e) {
      setError(`Could not discard workout: ${(e as Error).message}`);
    }
  };

  const handleRepeat = async () => {
    setBusy(true);
    try {
      const created = await readJson(await fetch('/api/workout-sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ repeatSessionId: id }),
      }));
      router.push(`/workouts/session/${created.id}`);
    } catch (e) {
      setError(`Could not start repeat workout: ${(e as Error).message}`);
      setBusy(false);
    }
  };

  if (loading) {
    return <FullPageSpinner />;
  }

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg-primary">
        <Card variant="default" className="max-w-md w-full mx-4">
          <CardContent className="py-12 text-center">
            <Dumbbell className="w-12 h-12 text-text-muted mx-auto mb-4" />
            <h2 className="text-xl font-bold text-text-primary mb-2">Session could not be loaded</h2>
            <p className="text-text-secondary mb-4">{loadError ?? 'Unknown error'}</p>
            <div className="flex justify-center gap-2">
              <Button variant="secondary" onClick={() => { setLoading(true); loadSession(); }}>Retry</Button>
              <Button variant="ghost" onClick={() => router.push('/workouts')}>Back to Workouts</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isCompleted = session.status === 'completed' || session.completed;

  if (isCompleted && !editing) {
    return (
      <CompletedSessionView
        session={session}
        newRecords={newRecords}
        error={error}
        onDismissError={() => setError(null)}
        busy={busy}
        onEdit={() => { setNewRecords(null); setEditing(true); }}
        onRepeat={handleRepeat}
        onDelete={async () => {
          setBusy(true);
          try {
            await readJson(await fetch(`/api/workout-sessions/${id}`, { method: 'DELETE' }));
            router.push('/workouts');
          } catch (e) {
            setError(`Could not delete workout: ${(e as Error).message}`);
            setBusy(false);
          }
        }}
      />
    );
  }

  return (
    <WorkoutSession
      session={session}
      previousPerformance={previousPerformance}
      mode={isCompleted ? 'edit' : 'live'}
      error={error}
      onDismissError={() => setError(null)}
      onUpdateSet={handleUpdateSet}
      onAddSet={async (sessionExerciseId) => { await runAction({ action: 'addSet', sessionExerciseId }); }}
      onRemoveSet={async (sessionExerciseId, setNumber) => { await runAction({ action: 'removeSet', sessionExerciseId, setNumber }); }}
      onAddExercise={async (exerciseId) => !!(await runAction({ action: 'addExercise', exerciseId }))}
      onSwapExercise={async (sessionExerciseId, exerciseId) => !!(await runAction({ action: 'swapExercise', sessionExerciseId, exerciseId }))}
      onRemoveExercise={async (sessionExerciseId) => { await runAction({ action: 'removeExercise', sessionExerciseId }); }}
      onReorderExercises={async (orderedIds) => { await runAction({ action: 'reorderExercises', orderedIds }); }}
      onCompleteExercise={async (sessionExerciseId, completed) => { await runAction({ action: 'completeExercise', sessionExerciseId, completed }); }}
      onUpdateExerciseNotes={handleUpdateExerciseNotes}
      onUpdateSessionNotes={handleUpdateSessionNotes}
      onPause={async () => { await runAction({ action: 'pause' }); }}
      onResume={async () => { await runAction({ action: 'resume' }); }}
      onFinish={handleFinish}
      onDiscard={handleDiscard}
      onExit={() => {
        if (isCompleted) {
          // Back to the read-only summary with fresh totals once pending saves land.
          enqueue(async () => undefined).then(() => loadSession());
          setEditing(false);
        } else {
          router.push('/workouts');
        }
      }}
    />
  );
}
