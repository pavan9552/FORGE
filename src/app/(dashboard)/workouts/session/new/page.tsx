'use client';

import { useState, useEffect, useRef, useCallback, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowLeft, Plus, Zap, Dumbbell, Trophy, RotateCcw, Play, AlertCircle } from 'lucide-react';

interface RoutineSummary {
  id: string;
  name: string;
  exercises: Array<{ sets: number }>;
}

interface ActiveSessionSummary {
  id: string;
  name: string;
  status: string;
  date: string;
  exercises: unknown[];
}

const QUICK_TEMPLATES = [
  { id: 'push', name: 'Push Day', icon: Zap, color: 'blue', description: 'Chest, shoulders, triceps' },
  { id: 'pull', name: 'Pull Day', icon: RotateCcw, color: 'green', description: 'Back, biceps' },
  { id: 'legs', name: 'Leg Day', icon: Trophy, color: 'orange', description: 'Quads, hamstrings, glutes' },
] as const;

async function readJson(res: Response) {
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error || `Request failed (${res.status})`);
  return data;
}

function NewSessionPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const routineId = searchParams.get('routineId');
  const template = searchParams.get('template');
  const repeat = searchParams.get('repeat');
  const autoStart = !!(routineId || template || repeat);

  const [routines, setRoutines] = useState<RoutineSummary[]>([]);
  const [active, setActive] = useState<ActiveSessionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState<string | null>(autoStart ? 'auto' : null);
  const [error, setError] = useState<string | null>(null);
  const autoStarted = useRef(false);

  /** Create the session, then replace the URL so a refresh reopens the same session. */
  const start = useCallback(async (key: string, body: Record<string, unknown>) => {
    setStarting(key);
    setError(null);
    try {
      const session = await readJson(await fetch('/api/workout-sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }));
      router.replace(`/workouts/session/${session.id}`);
    } catch (e) {
      setError(`Could not start workout: ${(e as Error).message}`);
      setStarting(null);
    }
  }, [router]);

  useEffect(() => {
    if (autoStart) {
      if (autoStarted.current) return;
      autoStarted.current = true;
      const body = routineId ? { routineId } : repeat ? { repeatSessionId: repeat } : { template };
      start('auto', body);
    }
  }, [autoStart, routineId, repeat, template, start]);

  useEffect(() => {
    Promise.all([
      fetch('/api/workout-routines').then(readJson),
      fetch('/api/workout-sessions?status=active,paused').then(readJson),
    ])
      .then(([r, a]) => {
        setRoutines(r);
        setActive(a);
      })
      .catch((e: Error) => setError(`Could not load routines: ${e.message}`))
      .finally(() => setLoading(false));
  }, []);

  if (starting === 'auto' && !error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-bg-primary">
        <div className="w-12 h-12 rounded-full border-4 border-accent-blue border-t-transparent animate-spin" />
        <p className="text-text-muted">Starting workout…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-primary">
      <div className="max-w-4xl mx-auto px-8 py-12">
        <div className="flex items-center gap-4 mb-12">
          <button
            onClick={() => router.push('/workouts')}
            className="w-10 h-10 rounded-xl flex items-center justify-center hover:bg-bg-tertiary transition-colors"
            aria-label="Back to workouts"
          >
            <ArrowLeft className="w-5 h-5 text-text-secondary" />
          </button>
          <div>
            <h1 className="text-4xl font-bold text-text-primary">New Workout</h1>
            <p className="text-text-muted mt-1">Choose a routine or start fresh</p>
          </div>
        </div>

        {error && (
          <div role="alert" className="mb-8 flex items-start gap-2 p-3 rounded-xl border border-accent-red/40 bg-accent-red-bg/20 text-sm text-accent-red">
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {active.length > 0 && (
          <div className="mb-12 space-y-3">
            <h2 className="text-xl font-bold text-text-primary">In progress</h2>
            {active.map(s => (
              <button
                key={s.id}
                onClick={() => router.push(`/workouts/session/${s.id}`)}
                className="w-full p-4 rounded-2xl bg-accent-orange-bg/20 border border-accent-orange/30 hover:bg-accent-orange-bg/30 transition-colors text-left flex items-center gap-4"
              >
                <Play className="w-5 h-5 text-accent-orange" />
                <div className="flex-1">
                  <p className="font-medium text-text-primary">{s.name}</p>
                  <p className="text-xs text-text-muted">
                    {s.status === 'paused' ? 'Paused' : 'Active'} • started {new Date(s.date).toLocaleString()} • {s.exercises.length} exercises
                  </p>
                </div>
                <span className="text-sm text-accent-orange">Resume</span>
              </button>
            ))}
          </div>
        )}

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <h2 className="text-2xl font-bold text-text-primary mb-2">Quick Start</h2>
          <p className="text-sm text-text-muted mb-6">Uses your most recently edited routine with a matching name, or starts an empty session with that name.</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {QUICK_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                disabled={starting !== null}
                onClick={() => start(tpl.id, { template: tpl.id })}
                className="w-full p-6 rounded-2xl bg-bg-card hover:bg-bg-tertiary transition-all duration-200 text-left flex flex-col gap-4 disabled:opacity-60"
              >
                <div className="flex items-center gap-4">
                  <div className={`w-14 h-14 rounded-xl flex items-center justify-center bg-accent-${tpl.color}-bg/30`}>
                    <tpl.icon className={`w-7 h-7 text-accent-${tpl.color}`} />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold text-text-primary">{tpl.name}</h3>
                    <p className="text-sm text-text-muted">{tpl.description}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 pt-2 border-t border-border-primary">
                  <Zap className="w-4 h-4 text-accent-blue" />
                  <span className="text-xs text-text-muted">{starting === tpl.id ? 'Starting…' : 'Start Workout'}</span>
                </div>
              </button>
            ))}
          </div>
        </motion.div>

        <div className="mt-16">
          <h2 className="text-2xl font-bold text-text-primary mb-8">Your Routines</h2>
          {loading ? (
            <p className="text-text-muted">Loading routines…</p>
          ) : routines.length === 0 ? (
            <p className="text-text-muted">
              No routines yet. <a href="/workouts/routines" className="text-accent-blue hover:underline">Create one</a>.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {routines.map((routine) => (
                <button
                  key={routine.id}
                  disabled={starting !== null}
                  onClick={() => start(routine.id, { routineId: routine.id })}
                  className="w-full p-5 rounded-2xl bg-bg-card hover:bg-bg-tertiary transition-all duration-200 text-left flex gap-4 disabled:opacity-60"
                >
                  <div className="w-12 h-12 rounded-xl bg-bg-tertiary flex items-center justify-center">
                    <Dumbbell className="w-5 h-5 text-text-muted" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-medium text-text-primary truncate">{routine.name}</h3>
                    <p className="text-sm text-text-muted">
                      {starting === routine.id
                        ? 'Starting…'
                        : `${routine.exercises.length} exercises • ${routine.exercises.reduce((s, e) => s + e.sets, 0)} sets`}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="mt-16 mb-12">
          <div className="bg-gradient-to-r from-bg-card to-bg-tertiary rounded-2xl p-8 text-center">
            <h3 className="text-xl font-medium text-text-primary mb-3">Custom Workout</h3>
            <p className="text-text-muted mb-6 max-w-md mx-auto">Build your workout from scratch - add exercises as you go</p>
            <button
              disabled={starting !== null}
              onClick={() => start('empty', { name: 'Custom Workout' })}
              className="px-8 py-3 rounded-xl bg-accent-green hover:bg-accent-green-dark transition-colors text-white font-medium disabled:opacity-60"
            >
              <Plus className="w-5 h-5 mr-2 inline" />
              {starting === 'empty' ? 'Starting…' : 'Start Empty Workout'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function NewSessionPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-bg-primary">
        <div className="w-12 h-12 rounded-full border-4 border-accent-blue border-t-transparent animate-spin" />
      </div>
    }>
      <NewSessionPageContent />
    </Suspense>
  );
}
