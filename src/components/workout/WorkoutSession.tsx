'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  Play, Pause, Plus, Minus, Check, X, ChevronDown, ChevronUp, ArrowLeft,
  Clock, Dumbbell, Trash2, Repeat, Volume2, VolumeX, Flag, BarChart2, History, AlertCircle, Settings,
} from 'lucide-react';
import { Card } from '@/components/ui';
import { Button } from '@/components/ui';
import { Badge } from '@/components/ui';
import { Input } from '@/components/ui';
import { cn } from '@/lib/utils';
import type { ProgressionAnalysis, ProgressionRecommendation } from '@/lib/services/progression';

export interface SessionExerciseInfo {
  id: string;
  name: string;
  category: string;
  muscleGroup: string;
  equipment: string | null;
}

export interface SessionSet {
  id: string;
  setNumber: number;
  weight: number;
  reps: number;
  rir: number | null;
  rpe: number | null;
  completed: boolean;
  isWarmup: boolean;
  notes: string | null;
  completedAt: string | null;
}

export interface SessionExercise {
  id: string;
  order: number;
  exerciseId: string;
  exercise: SessionExerciseInfo;
  sets: SessionSet[];
  notes: string | null;
  completed: boolean;
  /** Seconds; resolved by the API from routine → exercise config → 90. */
  restTime?: number;
}

export interface SessionData {
  id: string;
  name: string;
  notes: string | null;
  status: string;
  completed: boolean;
  date: string;
  startTime: string | null;
  endTime: string | null;
  duration: number | null;
  volume: number | null;
  rpe: number | null;
  routineId: string | null;
  exercises: SessionExercise[];
}

export interface PreviousPerformance {
  exerciseId: string;
  sets: SessionSet[];
  date: string;
}

export type SetPatch = Partial<Pick<SessionSet, 'weight' | 'reps' | 'rir' | 'rpe' | 'completed' | 'isWarmup'>>;

interface WorkoutSessionProps {
  session: SessionData;
  previousPerformance: PreviousPerformance[];
  /** live = in-progress workout; edit = correcting a completed session (no timers, status unchanged). */
  mode: 'live' | 'edit';
  error: string | null;
  onDismissError: () => void;
  onUpdateSet: (sessionExerciseId: string, setNumber: number, data: SetPatch) => void;
  onAddSet: (sessionExerciseId: string) => Promise<void>;
  onRemoveSet: (sessionExerciseId: string, setNumber: number) => Promise<void>;
  onAddExercise: (exerciseId: string) => Promise<boolean>;
  onSwapExercise: (sessionExerciseId: string, exerciseId: string) => Promise<boolean>;
  onRemoveExercise: (sessionExerciseId: string) => Promise<void>;
  onReorderExercises: (orderedIds: string[]) => Promise<void>;
  onCompleteExercise: (sessionExerciseId: string, completed: boolean) => Promise<void>;
  onUpdateExerciseNotes: (sessionExerciseId: string, notes: string) => void;
  onUpdateSessionNotes: (notes: string) => void;
  onPause: () => Promise<void>;
  onResume: () => Promise<void>;
  onFinish: () => Promise<void>;
  onDiscard: () => Promise<void>;
  /** live: leave the page (session stays in progress). edit: return to the read-only view. */
  onExit: () => void;
}

const CATEGORIES = ['chest', 'back', 'legs', 'shoulders', 'arms', 'core', 'cardio'];
const DEFAULT_REST = 90;

export function formatTime(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = m.toString().padStart(2, '0');
  const ss = sec.toString().padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** Seconds of training time: active → now - start; paused → pause moment (endTime) - start. */
function elapsedSeconds(session: SessionData, now: number) {
  if (!session.startTime) return 0;
  const start = Date.parse(session.startTime);
  const end = session.status === 'active' || !session.endTime ? now : Date.parse(session.endTime);
  return Math.max(0, (end - start) / 1000);
}

/** Debounced save that also flushes on demand (blur / unmount). */
function useDebouncedSave<T>(save: (value: T) => void, delay: number) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<{ value: T } | null>(null);
  const saveRef = useRef(save);
  saveRef.current = save;

  const flush = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (pending.current) {
      const { value } = pending.current;
      pending.current = null;
      saveRef.current(value);
    }
  }, []);

  const schedule = useCallback((value: T) => {
    pending.current = { value };
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, delay);
  }, [delay, flush]);

  const isPending = useCallback(() => pending.current !== null, []);

  useEffect(() => flush, [flush]);
  return useMemo(() => ({ schedule, flush, isPending }), [schedule, flush, isPending]);
}

export function WorkoutSession({
  session,
  previousPerformance,
  mode,
  error,
  onDismissError,
  onUpdateSet,
  onAddSet,
  onRemoveSet,
  onAddExercise,
  onSwapExercise,
  onRemoveExercise,
  onReorderExercises,
  onCompleteExercise,
  onUpdateExerciseNotes,
  onUpdateSessionNotes,
  onPause,
  onResume,
  onFinish,
  onDiscard,
  onExit,
}: WorkoutSessionProps) {
  const live = mode === 'live';
  const [now, setNow] = useState(() => Date.now());
  const [rest, setRest] = useState<{ sessionExerciseId: string; endsAt: number; total: number } | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [selector, setSelector] = useState<{ kind: 'add' } | { kind: 'swap'; sessionExerciseId: string; category: string } | null>(null);
  const [sessionNotes, setSessionNotes] = useState(session.notes ?? '');
  const [progressionData, setProgressionData] = useState<Record<string, ProgressionAnalysis>>({});
  const [progressionErrors, setProgressionErrors] = useState<Record<string, string>>({});
  const [dismissedRecs, setDismissedRecs] = useState<Set<string>>(new Set());
  const [loadingProgression, setLoadingProgression] = useState<Set<string>>(new Set());
  const requestedProgression = useRef<Set<string>>(new Set());
  const [controlBusy, setControlBusy] = useState(false);

  const notesSaver = useDebouncedSave<string>(onUpdateSessionNotes, 600);

  // Clock: ticks only while something time-based is visible.
  const ticking = (live && session.status === 'active') || rest !== null;
  useEffect(() => {
    if (!ticking) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [ticking]);

  const restRemaining = rest ? Math.max(0, Math.ceil((rest.endsAt - now) / 1000)) : 0;

  useEffect(() => {
    if (rest && restRemaining <= 0) {
      setRest(null);
      if (soundEnabled) playNotificationSound();
    }
  }, [rest, restRemaining, soundEnabled]);

  // Progression recommendations (live mode only), fetched once per exercise.
  const exerciseIdsKey = session.exercises.map(e => e.exerciseId).join(',');
  useEffect(() => {
    if (!live) return;
    const ids = [...new Set(exerciseIdsKey.split(',').filter(Boolean))];
    for (const exerciseId of ids) {
      if (requestedProgression.current.has(exerciseId)) continue;
      requestedProgression.current.add(exerciseId);
      setLoadingProgression(prev => new Set(prev).add(exerciseId));
      fetch(`/api/progression/recommendations?exerciseId=${encodeURIComponent(exerciseId)}`)
        .then(async (res) => {
          const data = await res.json().catch(() => null);
          if (!res.ok) throw new Error(data?.error || `Request failed (${res.status})`);
          setProgressionData(prev => ({ ...prev, [exerciseId]: data }));
        })
        .catch((e: Error) => setProgressionErrors(prev => ({ ...prev, [exerciseId]: e.message })))
        .finally(() => setLoadingProgression(prev => {
          const next = new Set(prev);
          next.delete(exerciseId);
          return next;
        }));
    }
  }, [live, exerciseIdsKey]);

  const runControl = async (fn: () => Promise<void>) => {
    setControlBusy(true);
    try {
      await fn();
    } finally {
      setControlBusy(false);
    }
  };

  const allSets = session.exercises.flatMap(e => e.sets);
  const completedSets = allSets.filter(s => s.completed).length;
  const totalSets = allSets.length;
  const totalVolume = allSets.reduce((sum, s) => sum + (s.completed && !s.isWarmup ? s.weight * s.reps : 0), 0);

  const handleSetComplete = (ex: SessionExercise, set: SessionSet, completed: boolean) => {
    onUpdateSet(ex.id, set.setNumber, { completed });
    if (!live || !completed || set.isWarmup) return;
    const remaining = allSets.filter(s => !s.completed && s.id !== set.id).length;
    if (remaining === 0) {
      setRest(null);
      return;
    }
    const seconds = ex.restTime ?? DEFAULT_REST;
    setNow(Date.now());
    setRest({ sessionExerciseId: ex.id, endsAt: Date.now() + seconds * 1000, total: seconds });
  };

  const move = (index: number, delta: -1 | 1) => {
    const ids = session.exercises.map(e => e.id);
    const target = index + delta;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    void onReorderExercises(ids);
  };

  const elapsed = elapsedSeconds(session, now);
  const restExerciseName = rest ? session.exercises.find(e => e.id === rest.sessionExerciseId)?.exercise.name : null;

  return (
    <div className="min-h-screen flex flex-col bg-bg-primary">
      {/* Sticky Header */}
      <div className="sticky top-0 z-20 bg-bg-primary/95 backdrop-blur-sm border-b border-border-primary">
        <div className="max-w-4xl mx-auto">
          <div className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => { notesSaver.flush(); onExit(); }}
                title={live ? 'Leave — the workout stays in progress' : 'Done editing'}
                aria-label={live ? 'Leave workout (stays in progress)' : 'Done editing'}
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div className="min-w-0">
                <h1 className="text-xl font-bold text-text-primary truncate">
                  {live ? session.name : `Editing: ${session.name}`}
                </h1>
                <p className="text-sm text-text-muted">
                  {session.exercises.length} exercises • {completedSets}/{totalSets} sets
                  {live && session.status === 'paused' && ' • Paused'}
                  {!live && ' • Completed session (status is kept)'}
                </p>
              </div>
            </div>

            {live ? (
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 px-4 py-2 bg-bg-card border border-border-primary rounded-xl">
                  <Clock className={cn('w-5 h-5', session.status === 'active' ? 'text-accent-orange' : 'text-text-muted')} />
                  <span className="font-mono text-lg font-bold text-text-primary tabular-nums">{formatTime(elapsed)}</span>
                </div>
                {session.status === 'active' ? (
                  <Button variant="secondary" size="icon" disabled={controlBusy} onClick={() => runControl(onPause)} className="h-10 w-10" title="Pause workout" aria-label="Pause workout">
                    <Pause className="w-5 h-5" />
                  </Button>
                ) : (
                  <Button variant="secondary" size="icon" disabled={controlBusy} onClick={() => runControl(onResume)} className="h-10 w-10" title="Resume workout" aria-label="Resume workout">
                    <Play className="w-5 h-5" />
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={controlBusy}
                  className="h-10 w-10 text-accent-red"
                  title="Discard workout"
                  aria-label="Discard workout"
                  onClick={() => {
                    if (confirm('Discard this workout? All logged sets in it will be permanently deleted.')) {
                      void runControl(onDiscard);
                    }
                  }}
                >
                  <Trash2 className="w-5 h-5" />
                </Button>
                <Button
                  variant="primary"
                  disabled={controlBusy}
                  className="h-10 bg-accent-green hover:bg-accent-green/90"
                  title="Finish workout"
                  onClick={() => {
                    notesSaver.flush();
                    const msg = completedSets < totalSets
                      ? `Finish workout? ${totalSets - completedSets} of ${totalSets} sets are not marked done and won't count toward volume or records.`
                      : 'Finish workout?';
                    if (confirm(msg)) void runControl(onFinish);
                  }}
                >
                  <Check className="w-5 h-5 mr-1" />
                  Finish
                </Button>
              </div>
            ) : (
              <Button variant="primary" onClick={() => { notesSaver.flush(); onExit(); }}>
                <Check className="w-4 h-4 mr-1" />
                Done editing
              </Button>
            )}
          </div>

          {/* Progress Bar */}
          <div className="px-4 pb-4">
            <div className="h-2 bg-bg-tertiary rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${totalSets > 0 ? (completedSets / totalSets) * 100 : 0}%` }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
                className="h-full bg-gradient-to-r from-accent-green to-accent-blue rounded-full"
              />
            </div>
            <div className="flex justify-between text-xs text-text-muted mt-1">
              <span>{completedSets}/{totalSets} sets completed</span>
              <span>{totalVolume.toLocaleString()} kg volume (working sets)</span>
            </div>
          </div>

          {/* Rest Timer Banner */}
          {live && rest && (
            <div className="px-4 pb-4">
              <div className="bg-accent-blue-bg/30 border border-accent-blue-border rounded-xl p-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-accent-blue-bg flex items-center justify-center">
                    <Clock className="w-5 h-5 text-accent-blue" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-text-primary">Rest{restExerciseName ? ` — ${restExerciseName}` : ''}</p>
                    <p className="text-xs text-text-muted font-mono">
                      {formatTime(restRemaining)} / {formatTime(rest.total)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setRest(r => r && ({ ...r, endsAt: r.endsAt + 15000, total: r.total + 15 }))}>
                    +15s
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => setRest(null)}>
                    <X className="w-4 h-4 mr-1" />
                    Skip
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setSoundEnabled(!soundEnabled)} aria-label={soundEnabled ? 'Mute rest alarm' : 'Unmute rest alarm'}>
                    {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                  </Button>
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="px-4 pb-4">
              <div role="alert" className="flex items-start gap-2 p-3 rounded-xl border border-accent-red/40 bg-accent-red-bg/20 text-sm text-accent-red">
                <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span className="flex-1">{error}</span>
                <button onClick={onDismissError} className="text-accent-red/80 hover:text-accent-red" aria-label="Dismiss error">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Session Notes */}
      <div className="max-w-4xl mx-auto px-4 py-2 w-full">
        <Input
          value={sessionNotes}
          onChange={(e) => {
            setSessionNotes(e.target.value);
            notesSaver.schedule(e.target.value);
          }}
          onBlur={notesSaver.flush}
          placeholder="Session notes... (how you're feeling, adjustments, etc.)"
          className="bg-bg-card border-border-primary"
        />
      </div>

      {/* Exercise List */}
      <div className="flex-1 max-w-4xl mx-auto w-full px-4 pb-20">
        {session.exercises.map((exercise, index) => (
          <WorkoutExerciseCard
            key={exercise.id}
            exercise={exercise}
            index={index}
            isLast={index === session.exercises.length - 1}
            live={live}
            previousSets={previousPerformance.find(p => p.exerciseId === exercise.exerciseId)?.sets}
            onSetComplete={(set, completed) => handleSetComplete(exercise, set, completed)}
            onUpdateSet={(setNumber, data) => onUpdateSet(exercise.id, setNumber, data)}
            onAddSet={() => onAddSet(exercise.id)}
            onRemoveSet={(setNumber) => onRemoveSet(exercise.id, setNumber)}
            onToggleComplete={() => onCompleteExercise(exercise.id, !exercise.completed)}
            onUpdateNotes={(notes) => onUpdateExerciseNotes(exercise.id, notes)}
            onMoveUp={() => move(index, -1)}
            onMoveDown={() => move(index, 1)}
            onSwap={() => setSelector({ kind: 'swap', sessionExerciseId: exercise.id, category: exercise.exercise.category })}
            onRemove={() => {
              if (confirm(`Remove ${exercise.exercise.name} and its ${exercise.sets.length} set(s) from this workout?`)) {
                void onRemoveExercise(exercise.id);
              }
            }}
            restActive={rest?.sessionExerciseId === exercise.id ? restRemaining : null}
            progression={live && !dismissedRecs.has(exercise.exerciseId) ? progressionData[exercise.exerciseId] : undefined}
            progressionLoading={live && loadingProgression.has(exercise.exerciseId)}
            progressionError={live ? progressionErrors[exercise.exerciseId] : undefined}
            onDismissProgression={() => setDismissedRecs(prev => new Set(prev).add(exercise.exerciseId))}
          />
        ))}

        {session.exercises.length === 0 && (
          <div className="text-center py-12">
            <Dumbbell className="w-12 h-12 text-text-muted mx-auto mb-4" />
            <p className="text-text-secondary mb-2">No exercises in this session yet</p>
          </div>
        )}

        <Button variant="secondary" className="w-full mt-4" onClick={() => setSelector({ kind: 'add' })}>
          <Plus className="w-4 h-4 mr-2" />
          Add Exercise to Session
        </Button>
      </div>

      {selector && (
        <ExerciseSelectorModal
          title={selector.kind === 'swap' ? 'Swap Exercise' : 'Add Exercise'}
          initialCategory={selector.kind === 'swap' ? selector.category : 'all'}
          excludeIds={selector.kind === 'swap'
            ? [session.exercises.find(e => e.id === selector.sessionExerciseId)?.exerciseId ?? '']
            : []}
          onClose={() => setSelector(null)}
          onSelect={async (exerciseId) => {
            const ok = selector.kind === 'swap'
              ? await onSwapExercise(selector.sessionExerciseId, exerciseId)
              : await onAddExercise(exerciseId);
            if (ok) setSelector(null);
            return ok;
          }}
        />
      )}
    </div>
  );
}

function playNotificationSound() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const audioContext = new Ctx();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    oscillator.frequency.value = 800;
    oscillator.type = 'sine';
    gainNode.gain.value = 0.3;
    oscillator.start();
    setTimeout(() => {
      oscillator.stop();
      audioContext.close();
    }, 200);
  } catch (e) {
    // Audio can be blocked by the browser until the user interacts; the visual timer still ends.
    console.warn('Rest timer sound unavailable:', e);
  }
}

interface WorkoutExerciseCardProps {
  exercise: SessionExercise;
  index: number;
  isLast: boolean;
  live: boolean;
  previousSets: SessionSet[] | undefined;
  onSetComplete: (set: SessionSet, completed: boolean) => void;
  onUpdateSet: (setNumber: number, data: SetPatch) => void;
  onAddSet: () => Promise<void>;
  onRemoveSet: (setNumber: number) => Promise<void>;
  onToggleComplete: () => Promise<void>;
  onUpdateNotes: (notes: string) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onSwap: () => void;
  onRemove: () => void;
  restActive: number | null;
  progression: ProgressionAnalysis | undefined;
  progressionLoading: boolean;
  progressionError: string | undefined;
  onDismissProgression: () => void;
}

function WorkoutExerciseCard({
  exercise,
  index,
  isLast,
  live,
  previousSets,
  onSetComplete,
  onUpdateSet,
  onAddSet,
  onRemoveSet,
  onToggleComplete,
  onUpdateNotes,
  onMoveUp,
  onMoveDown,
  onSwap,
  onRemove,
  restActive,
  progression,
  progressionLoading,
  progressionError,
  onDismissProgression,
}: WorkoutExerciseCardProps) {
  const ex = exercise.exercise;
  const [notes, setNotes] = useState(exercise.notes ?? '');
  const notesSaver = useDebouncedSave<string>(onUpdateNotes, 600);
  const [showNotes, setShowNotes] = useState(!!exercise.notes);

  // Keep local notes in sync when the server value changes and nothing is pending.
  useEffect(() => {
    if (!notesSaver.isPending()) setNotes(exercise.notes ?? '');
  }, [exercise.notes, notesSaver]);

  const workingSets = exercise.sets.filter(s => !s.isWarmup);
  const allWorkingDone = workingSets.length > 0 && workingSets.every(s => s.completed);
  const isComplete = exercise.completed || allWorkingDone;

  const fillNextSet = (weight: number, reps: number) => {
    const nextSet = exercise.sets.find(s => !s.completed && !s.isWarmup);
    if (nextSet) onUpdateSet(nextSet.setNumber, { weight, reps });
  };

  return (
    <Card variant="default" className={cn('mb-4 overflow-hidden', isComplete && 'ring-2 ring-accent-green/30')}>
      {/* Exercise Header */}
      <div className="p-4 flex items-center gap-3 border-b border-border-primary bg-bg-card/50">
        <div className="w-8 h-8 rounded-lg bg-bg-tertiary flex items-center justify-center text-text-muted font-medium">
          {index + 1}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-bold text-text-primary truncate">{ex.name}</h3>
            {isComplete && (
              <Badge variant="green" size="xs"><Check className="w-3 h-3 mr-1" />Complete</Badge>
            )}
          </div>
          <p className="text-xs text-text-muted capitalize">
            {ex.category} • {ex.equipment ?? 'bodyweight'}
            {live && <span className="normal-case"> • Rest {exercise.restTime ?? DEFAULT_REST}s</span>}
            {restActive !== null && <span className="normal-case text-accent-blue"> • resting {formatTime(restActive)}</span>}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={onMoveUp} disabled={index === 0} title="Move up" aria-label="Move exercise up">
            <ChevronUp className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={onMoveDown} disabled={isLast} title="Move down" aria-label="Move exercise down">
            <ChevronDown className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => void onToggleComplete()}
            title={exercise.completed ? 'Mark exercise as not done' : 'Mark exercise as done'}
            aria-label={exercise.completed ? 'Mark exercise as not done' : 'Mark exercise as done'}
          >
            {exercise.completed ? <Check className="w-4 h-4 text-accent-green" /> : <Flag className="w-4 h-4" />}
          </Button>
          <Button variant="ghost" size="icon" onClick={onSwap} title="Swap exercise (keeps sets)" aria-label="Swap exercise">
            <Repeat className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={onRemove} className="text-accent-red hover:bg-accent-red-bg/10" title="Remove exercise" aria-label="Remove exercise">
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Column labels */}
      <div className="px-3 pt-2 flex items-center gap-3 text-[11px] uppercase tracking-wide text-text-muted">
        <span className="w-10 text-center">Set</span>
        <span className="w-10 text-center">Done</span>
        <span className="w-24 text-center">kg</span>
        <span className="w-20 text-center">Reps</span>
        <span className="w-16 text-center">RIR</span>
        <span className="w-16 text-center">RPE</span>
        <span className="w-12 text-center">Warm</span>
      </div>

      {/* Sets List */}
      <div className="divide-y divide-border-primary">
        {exercise.sets.map((set) => (
          <WorkoutSetRow
            key={set.id}
            set={set}
            canRemove={exercise.sets.length > 1}
            previousSet={previousSets?.find(s => s.setNumber === set.setNumber)}
            onComplete={(completed) => onSetComplete(set, completed)}
            onSave={(data) => onUpdateSet(set.setNumber, data)}
            onRemove={() => void onRemoveSet(set.setNumber)}
          />
        ))}
      </div>

      {/* Add Set / Notes toggles */}
      <div className="p-3 border-t border-border-primary flex items-center gap-2">
        <Button variant="ghost" className="flex-1 justify-start" onClick={() => void onAddSet()}>
          <Plus className="w-4 h-4 mr-2" />
          Add Set ({exercise.sets.length + 1})
        </Button>
        {!showNotes && (
          <Button variant="ghost" size="sm" onClick={() => setShowNotes(true)}>
            <Settings className="w-4 h-4 mr-1" />
            Notes
          </Button>
        )}
      </div>

      {/* Exercise Notes */}
      {showNotes && (
        <div className="px-4 py-3 border-t border-border-primary bg-bg-card/50">
          <Input
            value={notes}
            onChange={(e) => {
              setNotes(e.target.value);
              notesSaver.schedule(e.target.value);
            }}
            onBlur={notesSaver.flush}
            placeholder="Exercise notes (form cues, adjustments...)"
            className="text-sm"
          />
        </div>
      )}

      {/* Previous Performance Reference */}
      {previousSets && previousSets.length > 0 && (
        <div className="px-4 py-3 border-t border-border-primary bg-accent-purple-bg/10">
          <p className="text-xs font-medium text-accent-purple mb-2 flex items-center gap-1">
            <BarChart2 className="w-3.5 h-3.5" />
            Previous Performance
          </p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
            {previousSets.slice(0, 8).map((pset) => (
              <div key={pset.id ?? pset.setNumber} className="text-center p-2 bg-bg-primary rounded-lg border border-border-primary">
                <p className="text-text-muted">Set {pset.setNumber}{pset.isWarmup ? ' (W)' : ''}</p>
                <p className="font-mono font-bold text-text-primary">{pset.weight}kg × {pset.reps}</p>
                {pset.rir !== null && <p className="text-accent-orange">RIR {pset.rir}</p>}
                {pset.rpe !== null && <p className="text-accent-blue">RPE {pset.rpe}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Progression Recommendation */}
      {live && progressionLoading && (
        <div className="px-4 py-3 border-t border-border-primary bg-accent-blue-bg/10 flex items-center gap-2 text-accent-blue">
          <div className="animate-spin rounded-full h-4 w-4 border-2 border-accent-blue border-t-transparent" />
          <span className="text-xs font-medium">Loading recommendation...</span>
        </div>
      )}
      {live && progressionError && (
        <div className="px-4 py-3 border-t border-border-primary text-xs text-accent-red">
          Couldn&apos;t load progression recommendation: {progressionError}
        </div>
      )}
      {progression && (
        <ProgressionRecommendationCard
          analysis={progression}
          onApply={fillNextSet}
          onDismiss={onDismissProgression}
        />
      )}
    </Card>
  );
}

interface WorkoutSetRowProps {
  set: SessionSet;
  canRemove: boolean;
  previousSet: SessionSet | undefined;
  onComplete: (completed: boolean) => void;
  onSave: (data: SetPatch) => void;
  onRemove: () => void;
}

/**
 * Weight/reps keep local text state; edits are debounced (400ms) and flushed on
 * blur so typing never races the server. Empty/invalid input is not saved.
 */
function WorkoutSetRow({ set, canRemove, previousSet, onComplete, onSave, onRemove }: WorkoutSetRowProps) {
  const [weight, setWeight] = useState(String(set.weight));
  const [reps, setReps] = useState(String(set.reps));
  const saver = useDebouncedSave<SetPatch>(onSave, 400);
  const pendingPatch = useRef<SetPatch>({});
  const focused = useRef(false);

  useEffect(() => {
    if (!focused.current && !saver.isPending()) setWeight(String(set.weight));
  }, [set.weight, saver]);
  useEffect(() => {
    if (!focused.current && !saver.isPending()) setReps(String(set.reps));
  }, [set.reps, saver]);

  const queue = (patch: SetPatch) => {
    pendingPatch.current = { ...pendingPatch.current, ...patch };
    saver.schedule(pendingPatch.current);
  };
  const flush = () => {
    saver.flush();
    pendingPatch.current = {};
  };

  const weightNum = Number(weight);
  const weightValid = weight.trim() !== '' && Number.isFinite(weightNum) && weightNum >= 0 && weightNum <= 2000;
  const repsNum = Number(reps);
  const repsValid = reps.trim() !== '' && Number.isInteger(repsNum) && repsNum >= 0 && repsNum <= 1000;

  const onBlur = () => {
    focused.current = false;
    flush();
    if (!weightValid) setWeight(String(set.weight));
    if (!repsValid) setReps(String(set.reps));
  };

  return (
    <div className={cn('p-3 flex items-center gap-3', set.isWarmup && 'bg-amber-50/20', set.completed && 'bg-accent-green-bg/10')}>
      <div className="w-10 flex-shrink-0 text-center">
        <span className={cn('text-sm font-mono font-bold', set.isWarmup ? 'text-amber-500' : 'text-text-primary')}>
          {set.isWarmup ? 'W' : set.setNumber}
        </span>
      </div>

      <div className="w-10 flex-shrink-0">
        <label className="flex items-center justify-center">
          <input
            type="checkbox"
            checked={set.completed}
            onChange={(e) => {
              flush();
              onComplete(e.target.checked);
            }}
            aria-label={`Set ${set.setNumber} done`}
            className="w-5 h-5 rounded border-border-primary text-accent-green focus:ring-accent-green cursor-pointer"
          />
        </label>
      </div>

      <div className="w-24 flex-shrink-0">
        <Input
          type="number"
          inputMode="decimal"
          value={weight}
          onFocus={() => { focused.current = true; }}
          onBlur={onBlur}
          onChange={(e) => {
            const v = e.target.value;
            setWeight(v);
            const n = Number(v);
            if (v.trim() !== '' && Number.isFinite(n) && n >= 0 && n <= 2000) queue({ weight: n });
          }}
          min={0}
          step={0.5}
          aria-label={`Set ${set.setNumber} weight (kg)`}
          className={cn('text-center text-lg font-mono', !weightValid && 'border-accent-red')}
        />
      </div>

      <div className="w-20 flex-shrink-0">
        <Input
          type="number"
          inputMode="numeric"
          value={reps}
          onFocus={() => { focused.current = true; }}
          onBlur={onBlur}
          onChange={(e) => {
            const v = e.target.value;
            setReps(v);
            const n = Number(v);
            if (v.trim() !== '' && Number.isInteger(n) && n >= 0 && n <= 1000) queue({ reps: n });
          }}
          min={0}
          step={1}
          aria-label={`Set ${set.setNumber} reps`}
          className={cn('text-center text-lg font-mono', !repsValid && 'border-accent-red')}
        />
      </div>

      <div className="w-16 flex-shrink-0">
        <select
          value={set.rir ?? ''}
          onChange={(e) => onSave({ rir: e.target.value === '' ? null : parseInt(e.target.value) })}
          aria-label={`Set ${set.setNumber} reps in reserve`}
          className="w-full px-2 py-1 bg-bg-tertiary border border-border-primary rounded-lg text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-accent-blue"
        >
          <option value="">—</option>
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((r) => (
            <option key={r} value={r}>{r === 0 ? '0 (fail)' : r}</option>
          ))}
        </select>
      </div>

      <div className="w-16 flex-shrink-0">
        <select
          value={set.rpe ?? ''}
          onChange={(e) => onSave({ rpe: e.target.value === '' ? null : parseFloat(e.target.value) })}
          aria-label={`Set ${set.setNumber} RPE`}
          className="w-full px-2 py-1 bg-bg-tertiary border border-border-primary rounded-lg text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-accent-blue"
        >
          <option value="">—</option>
          {[5, 6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10].map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
      </div>

      <div className="w-12 flex-shrink-0">
        <label className="flex items-center justify-center">
          <input
            type="checkbox"
            checked={set.isWarmup}
            onChange={(e) => onSave({ isWarmup: e.target.checked })}
            className="w-4 h-4 rounded border-border-primary text-amber-500 focus:ring-amber-500 cursor-pointer"
            title="Warmup set"
            aria-label={`Set ${set.setNumber} is a warmup`}
          />
        </label>
      </div>

      {previousSet && !set.completed && (
        <Button
          variant="ghost"
          size="icon"
          onClick={() => {
            flush();
            setWeight(String(previousSet.weight));
            setReps(String(previousSet.reps));
            onSave({ weight: previousSet.weight, reps: previousSet.reps, rir: previousSet.rir, rpe: previousSet.rpe });
          }}
          className="text-accent-purple hover:bg-accent-purple-bg/10"
          title={`Use previous: ${previousSet.weight}kg × ${previousSet.reps}`}
          aria-label="Copy previous performance into this set"
        >
          <History className="w-4 h-4" />
        </Button>
      )}

      {canRemove && (
        <Button
          variant="ghost"
          size="icon"
          onClick={() => { flush(); onRemove(); }}
          className="text-text-muted hover:text-accent-red"
          title="Remove set"
          aria-label={`Remove set ${set.setNumber}`}
        >
          <Minus className="w-4 h-4" />
        </Button>
      )}
    </div>
  );
}

interface ExerciseOption {
  id: string;
  name: string;
  category: string;
  equipment: string | null;
}

interface ExerciseSelectorModalProps {
  title: string;
  initialCategory: string;
  excludeIds: string[];
  onClose: () => void;
  onSelect: (exerciseId: string) => Promise<boolean>;
}

/** Searches the real exercise library (/api/exercises/search). */
export function ExerciseSelectorModal({ title, initialCategory, excludeIds, onClose, onSelect }: ExerciseSelectorModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [results, setResults] = useState<ExerciseOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selecting, setSelecting] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const t = setTimeout(async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const params = new URLSearchParams({ q: searchQuery.trim(), limit: '200' });
        if (selectedCategory !== 'all') params.set('category', selectedCategory);
        const res = await fetch(`/api/exercises/search?${params}`, { signal: controller.signal });
        const data = await res.json().catch(() => null);
        if (!res.ok) throw new Error(data?.error || `Request failed (${res.status})`);
        setResults(data);
      } catch (e) {
        if ((e as Error).name !== 'AbortError') setLoadError((e as Error).message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);
    return () => {
      clearTimeout(t);
      controller.abort();
    };
  }, [searchQuery, selectedCategory]);

  const visible = results.filter(e => !excludeIds.includes(e.id));

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-bg-primary border border-border-primary rounded-2xl max-w-2xl w-full max-h-[80vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={title}
      >
        <div className="sticky top-0 z-10 bg-bg-primary border-b border-border-primary p-4 flex flex-col sm:flex-row sm:items-center gap-4">
          <h2 className="text-xl font-bold text-text-primary">{title}</h2>
          <div className="relative flex-1 max-w-md">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search exercises..."
              autoFocus
              className="w-full pl-10 pr-4 py-2 bg-bg-tertiary border border-border-primary rounded-xl text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-blue"
            />
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 bg-bg-tertiary border border-border-primary rounded-xl text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-accent-blue"
          >
            {['all', ...CATEGORIES].map((cat) => (
              <option key={cat} value={cat}>{cat === 'all' ? 'All' : cat.charAt(0).toUpperCase() + cat.slice(1)}</option>
            ))}
          </select>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close">
            <X className="w-5 h-5" />
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          {loadError ? (
            <div className="text-center py-12 text-accent-red text-sm">Couldn&apos;t load exercises: {loadError}</div>
          ) : loading && visible.length === 0 ? (
            <div className="text-center py-12 text-text-muted text-sm">Loading exercises…</div>
          ) : visible.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-text-secondary">No exercises found</p>
            </div>
          ) : (
            <div className="space-y-2">
              {visible.map((ex) => (
                <button
                  key={ex.id}
                  disabled={selecting !== null}
                  onClick={async () => {
                    setSelecting(ex.id);
                    const ok = await onSelect(ex.id);
                    if (!ok) setSelecting(null);
                  }}
                  className="w-full p-3 rounded-xl border border-border-primary hover:border-accent-blue/50 hover:bg-accent-blue-bg/10 transition-all text-left flex items-center gap-3 disabled:opacity-60"
                >
                  <div className="w-10 h-10 rounded-xl bg-bg-tertiary flex items-center justify-center flex-shrink-0">
                    <Dumbbell className="w-5 h-5 text-text-muted" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-text-primary">{ex.name}</p>
                    <p className="text-xs text-text-muted capitalize">{ex.category} • {ex.equipment ?? 'bodyweight'}</p>
                  </div>
                  {selecting === ex.id ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-accent-blue border-t-transparent" />
                  ) : (
                    <Plus className="w-5 h-5 text-text-muted" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

interface ProgressionRecommendationCardProps {
  analysis: ProgressionAnalysis;
  onApply: (weight: number, reps: number) => void;
  onDismiss: () => void;
}

function ProgressionRecommendationCard({ analysis, onApply, onDismiss }: ProgressionRecommendationCardProps) {
  const { recommendation, currentWeight, targetRepMin, targetRepMax } = analysis;
  const [modifiedWeight, setModifiedWeight] = useState(String(recommendation.recommendedWeight));
  const [modifiedReps, setModifiedReps] = useState(String(recommendation.recommendedReps));
  const [showModify, setShowModify] = useState(false);

  const actionColors: Record<ProgressionRecommendation['action'], { bg: string; text: string }> = {
    increase_weight: { bg: 'bg-accent-green-bg/20', text: 'text-accent-green' },
    increase_reps: { bg: 'bg-accent-blue-bg/20', text: 'text-accent-blue' },
    maintain: { bg: 'bg-bg-tertiary/40', text: 'text-text-secondary' },
    deload: { bg: 'bg-accent-red-bg/20', text: 'text-accent-red' },
    reduce_volume: { bg: 'bg-accent-orange-bg/20', text: 'text-accent-orange' },
  };
  const actionConfig = actionColors[recommendation.action] ?? actionColors.maintain;

  const mw = Number(modifiedWeight);
  const mr = Number(modifiedReps);
  const modifiedValid = modifiedWeight.trim() !== '' && Number.isFinite(mw) && mw >= 0 && Number.isInteger(mr) && mr >= 0 && modifiedReps.trim() !== '';

  return (
    <div className={`px-4 py-3 border-t border-border-primary ${actionConfig.bg}`}>
      <div className="flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-xs font-bold uppercase tracking-wide ${actionConfig.text}`}>
              {recommendation.action.replace(/_/g, ' ')}
            </span>
            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-bg-tertiary text-text-muted">
              {recommendation.progressionStatus.replace(/_/g, ' ')}
            </span>
            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-bg-tertiary text-text-muted">
              {Math.round(recommendation.confidence * 100)}% confidence
            </span>
          </div>
          <p className="text-sm text-text-secondary mt-1">{recommendation.reason}</p>
        </div>
        <Button variant="ghost" size="icon" onClick={onDismiss} className="text-text-muted hover:text-accent-red" aria-label="Dismiss recommendation">
          <X className="w-4 h-4" />
        </Button>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-3 text-center">
        <div className="p-3 bg-bg-primary rounded-xl border border-border-primary">
          <p className="text-xs text-text-muted mb-1">Weight</p>
          <p className="font-mono font-bold text-lg text-accent-green">{recommendation.recommendedWeight.toFixed(1)}kg</p>
          {recommendation.recommendedWeight !== currentWeight && (
            <p className="text-xs text-text-muted mt-1">
              {recommendation.recommendedWeight > currentWeight ? '+' : ''}
              {(recommendation.recommendedWeight - currentWeight).toFixed(1)}kg
            </p>
          )}
        </div>
        <div className="p-3 bg-bg-primary rounded-xl border border-border-primary">
          <p className="text-xs text-text-muted mb-1">Reps</p>
          <p className="font-mono font-bold text-lg text-accent-blue">{recommendation.recommendedReps}</p>
          <p className="text-xs text-text-muted">Target: {targetRepMin}–{targetRepMax}</p>
        </div>
        <div className="p-3 bg-bg-primary rounded-xl border border-border-primary">
          <p className="text-xs text-text-muted mb-1">Sets</p>
          <p className="font-mono font-bold text-lg text-text-primary">{recommendation.recommendedSets}</p>
          {recommendation.previousPerformance && (
            <p className="text-xs text-text-muted mt-1">
              Last: {recommendation.previousPerformance.weight}kg × {recommendation.previousPerformance.reps}
              {' '}({new Date(recommendation.previousPerformance.date).toLocaleDateString()})
            </p>
          )}
        </div>
      </div>

      <div className="mt-3 flex gap-2">
        <Button
          variant="primary"
          className="flex-1"
          onClick={() => onApply(recommendation.recommendedWeight, recommendation.recommendedReps)}
          title="Fill the next unfinished working set"
        >
          <Check className="w-4 h-4 mr-1" />
          Use for next set
        </Button>
        <Button variant="secondary" onClick={() => setShowModify(!showModify)} className="flex-1">
          {showModify ? 'Cancel' : 'Modify'}
        </Button>
      </div>

      {showModify && (
        <div className="mt-3 p-3 bg-bg-primary rounded-xl border border-accent-blue/30 space-y-2">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-text-muted mb-1">Weight (kg)</label>
              <Input type="number" value={modifiedWeight} onChange={(e) => setModifiedWeight(e.target.value)} step={0.5} min={0} className="w-full" />
            </div>
            <div>
              <label className="block text-xs text-text-muted mb-1">Reps</label>
              <Input type="number" value={modifiedReps} onChange={(e) => setModifiedReps(e.target.value)} min={0} step={1} className="w-full" />
            </div>
          </div>
          <Button
            variant="primary"
            size="sm"
            className="w-full"
            disabled={!modifiedValid}
            onClick={() => {
              onApply(mw, mr);
              setShowModify(false);
            }}
          >
            Apply to next set
          </Button>
        </div>
      )}
    </div>
  );
}
