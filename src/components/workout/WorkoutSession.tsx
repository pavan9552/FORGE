'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play, Pause, Square, RotateCcw, Plus, Minus, Check, X, ChevronDown, ChevronUp,
  Clock, Dumbbell, Zap, Trophy, RotateCw, ArrowUp, ArrowDown, GripVertical,
  Volume2, VolumeX, Settings, Save, Flag, Heart, BarChart2
} from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui';
import { Button } from '@/components/ui';
import { Badge } from '@/components/ui';
import { Input } from '@/components/ui';
import { cn } from '@/lib/utils';
import type { ProgressionAnalysis, ProgressionRecommendation } from '@/lib/services/progression';

interface Exercise {
  id: string;
  name: string;
  category: string;
  muscleGroup: string;
  equipment: string | null;
}

interface WorkoutSet {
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

interface SessionExercise {
  id: string;
  order: number;
  exercise: Exercise;
  sets: WorkoutSet[];
  notes: string;
  completed: boolean;
}

interface PreviousPerformance {
  exerciseId: string;
  exercise: Exercise;
  sets: WorkoutSet[];
  date: string;
}

interface WorkoutSessionProps {
  session: {
    id: string;
    name: string;
    routineId?: string;
    exercises: SessionExercise[];
    startTime?: string;
    duration?: number;
    status: string;
  };
  previousPerformance: PreviousPerformance[];
  onUpdateSet: (sessionExerciseId: string, setNumber: number, data: Partial<WorkoutSet>) => Promise<void>;
  onCompleteExercise: (sessionExerciseId: string) => Promise<void>;
  onCompleteSession: () => Promise<void>;
  onPauseSession: () => Promise<void>;
  onResumeSession: () => Promise<void>;
  onAddSet: (sessionExerciseId: string) => Promise<void>;
  onRemoveSet: (sessionExerciseId: string, setNumber: number) => Promise<void>;
  onAddExercise: (exerciseId: string) => Promise<void>;
  onRemoveExercise: (exerciseId: string) => Promise<void>;
  onReorderExercises: (exerciseOrders: { id: string; order: number }[]) => Promise<void>;
  onUpdateExerciseNotes: (sessionExerciseId: string, notes: string) => Promise<void>;
  onUpdateSessionNotes: (notes: string) => Promise<void>;
  onEndSession: () => void;
}

const CATEGORIES = ['chest', 'back', 'legs', 'shoulders', 'arms', 'core', 'cardio'];

export function WorkoutSession({
  session,
  previousPerformance,
  onUpdateSet,
  onCompleteExercise,
  onCompleteSession,
  onPauseSession,
  onResumeSession,
  onAddSet,
  onRemoveSet,
  onAddExercise,
  onRemoveExercise,
  onReorderExercises,
  onUpdateExerciseNotes,
  onUpdateSessionNotes,
  onEndSession,
}: WorkoutSessionProps) {
  const [elapsedTime, setElapsedTime] = useState(session.duration ?? 0);
  const [isTimerRunning, setIsTimerRunning] = useState(session.status === 'active' && session.startTime);
  const [restTimers, setRestTimers] = useState<Record<string, { remaining: number; total: number; active: boolean }>>({});
  const [activeRestTimer, setActiveRestTimer] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showExerciseSelector, setShowExerciseSelector] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sessionNotes, setSessionNotes] = useState('');
  const [editingExerciseId, setEditingExerciseId] = useState<string | null>(null);
  const [dragState, setDragState] = useState<{ from: number; to: number } | null>(null);
  const [progressionData, setProgressionData] = useState<Record<string, ProgressionAnalysis>>({});
  const [fetchingProgression, setFetchingProgression] = useState<Set<string>>(new Set());
  const fetchingProgressionRef = useRef(fetchingProgression);
  fetchingProgressionRef.current = fetchingProgression;
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const restTimerRefs = useRef<Record<string, NodeJS.Timeout>>({});
  const startTimeRef = useRef(session.startTime ? new Date(session.startTime).getTime() : Date.now());

  // Session timer
  useEffect(() => {
    if (isTimerRunning) {
      timerRef.current = setInterval(() => {
        setElapsedTime((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isTimerRunning]);

  // Rest timers
  useEffect(() => {
    Object.entries(restTimers).forEach(([key, timer]) => {
      if (timer.active && timer.remaining > 0) {
        restTimerRefs.current[key] = setInterval(() => {
          setRestTimers((prev) => ({
            ...prev,
            [key]: { ...prev[key], remaining: prev[key].remaining - 1 },
          }));
        }, 1000);
      } else if (timer.active && timer.remaining <= 0) {
        if (restTimerRefs.current[key]) clearInterval(restTimerRefs.current[key]);
        setRestTimers((prev) => ({
          ...prev,
          [key]: { ...prev[key], active: false },
        }));
        // Play sound
        if (soundEnabled) {
          playNotificationSound();
        }
        setActiveRestTimer(null);
      }
    });
    return () => {
      Object.values(restTimerRefs.current).forEach((t) => clearInterval(t));
    };
  }, [restTimers, soundEnabled]);

  const playNotificationSound = () => {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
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
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const fetchProgression = useCallback(async (exerciseId: string) => {
    if (fetchingProgressionRef.current?.has(exerciseId)) return;
    setFetchingProgression(prev => new Set(prev).add(exerciseId));
    try {
      const res = await fetch(`/api/progression/recommendations?exerciseId=${exerciseId}`);
      if (res.ok) {
        const data = await res.json();
        setProgressionData(prev => ({ ...prev, [exerciseId]: data }));
      }
    } catch (error) {
      console.error('Failed to fetch progression:', error);
    } finally {
      setFetchingProgression(prev => {
        const next = new Set(prev);
        next.delete(exerciseId);
        return next;
      });
    }
  }, []);

  // Fetch progression for all exercises on mount
  useEffect(() => {
    session.exercises.forEach(ex => {
      fetchProgression(ex.exercise.id);
    });
  }, [session.exercises, fetchProgression]);

  const handleSetComplete = async (exerciseId: string, setNumber: number, completed: boolean) => {
    await onUpdateSet(exerciseId, setNumber, {
      completed,
      completedAt: completed ? new Date().toISOString() : null,
    });

    // Auto-start rest timer for non-last sets
    const exercise = session.exercises.find(e => e.id === exerciseId);
    const set = exercise?.sets.find(s => s.setNumber === setNumber);
    const isLastSet = exercise && setNumber >= exercise.sets.length;

    if (completed && !isLastSet && !set?.isWarmup) {
      const restTime = 90; // default, could be from routine
      startRestTimer(`${exerciseId}-${setNumber}`, restTime);
    }
  };

  const startRestTimer = (key: string, seconds: number) => {
    setRestTimers((prev) => ({
      ...prev,
      [key]: { remaining: seconds, total: seconds, active: true },
    }));
    setActiveRestTimer(key);
  };

  const cancelRestTimer = (key: string) => {
    if (restTimerRefs.current[key]) clearInterval(restTimerRefs.current[key]);
    setRestTimers((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    if (activeRestTimer === key) setActiveRestTimer(null);
  };

  const handleWeightChange = async (exerciseId: string, setNumber: number, weight: number) => {
    await onUpdateSet(exerciseId, setNumber, { weight });
  };

  const handleRepsChange = async (exerciseId: string, setNumber: number, reps: number) => {
    await onUpdateSet(exerciseId, setNumber, { reps });
  };

  const handleRIRChange = async (exerciseId: string, setNumber: number, rir: number) => {
    await onUpdateSet(exerciseId, setNumber, { rir });
  };

  const handleRPEChange = async (exerciseId: string, setNumber: number, rpe: number) => {
    await onUpdateSet(exerciseId, setNumber, { rpe });
  };

  const handleToggleWarmup = async (exerciseId: string, setNumber: number, isWarmup: boolean) => {
    await onUpdateSet(exerciseId, setNumber, { isWarmup });
  };

  const handleAddSet = async (exerciseId: string) => {
    await onAddSet(exerciseId);
  };

  const handleRemoveSet = async (exerciseId: string, setNumber: number) => {
    await onRemoveSet(exerciseId, setNumber);
  };

  const handlePreviousPerformanceClick = (exerciseId: string, setNumber: number) => {
    const prev = previousPerformance.find(p => p.exerciseId === exerciseId);
    const set = prev?.sets[setNumber - 1];
    if (set) {
      handleWeightChange(exerciseId, setNumber, set.weight);
      handleRepsChange(exerciseId, setNumber, set.reps);
      if (set.rir) handleRIRChange(exerciseId, setNumber, set.rir);
      if (set.rpe) handleRPEChange(exerciseId, setNumber, set.rpe);
    }
  };

  const totalVolume = session.exercises.reduce((sum, ex) =>
    sum + ex.sets.reduce((s, set) => s + (set.completed ? set.weight * set.reps : 0), 0), 0
  );

  const completedSets = session.exercises.reduce((sum, ex) =>
    sum + ex.sets.filter(s => s.completed).length, 0
  );

  const totalSets = session.exercises.reduce((sum, ex) => sum + ex.sets.length, 0);

  return (
    <div className="h-screen flex flex-col bg-bg-primary">
      {/* Sticky Header */}
      <div className="sticky top-0 z-20 bg-bg-primary/95 backdrop-blur-sm border-b border-border-primary">
        <div className="max-w-4xl mx-auto">
          <div className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={onEndSession} className="text-accent-red">
                <X className="w-5 h-5" />
              </Button>
              <div>
                <h1 className="text-xl font-bold text-text-primary">{session.name}</h1>
                <p className="text-sm text-text-muted">
                  {session.exercises.length} exercises • {completedSets}/{totalSets} sets • {formatTime(elapsedTime)}
                </p>
              </div>
            </div>

            {/* Timer Display */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 px-4 py-2 bg-bg-card border border-border-primary rounded-xl">
                <Clock className="w-5 h-5 text-accent-orange" />
                <span className="font-mono text-lg font-bold text-text-primary tabular-nums">{formatTime(elapsedTime)}</span>
              </div>

              {/* Session Controls */}
              <div className="flex items-center gap-2">
                {session.status === 'active' ? (
                  <Button variant="secondary" size="icon" onClick={() => onPauseSession()} className="h-10 w-10">
                    <Pause className="w-5 h-5" />
                  </Button>
                ) : (
                  <Button variant="secondary" size="icon" onClick={() => onResumeSession()} className="h-10 w-10">
                    <Play className="w-5 h-5" />
                  </Button>
                )}
                <Button variant="secondary" size="icon" onClick={() => {
                  if (timerRef.current) clearInterval(timerRef.current);
                  setIsTimerRunning(false);
                  startTimeRef.current = Date.now();
                  setElapsedTime(0);
                }} className="h-10 w-10">
                  <RotateCcw className="w-5 h-5" />
                </Button>
                <Button variant="primary" size="icon" onClick={onCompleteSession} className="h-10 w-10 bg-accent-green hover:bg-accent-green/90">
                  <Check className="w-5 h-5" />
                </Button>
              </div>
            </div>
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
              <span>{totalVolume.toLocaleString()} kg volume</span>
            </div>
          </div>

          {/* Active Rest Timer Banner */}
          {activeRestTimer && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="px-4 pb-4"
            >
              <div className="bg-accent-blue-bg/30 border border-accent-blue-border rounded-xl p-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-accent-blue-bg flex items-center justify-center">
                    <Clock className="w-5 h-5 text-accent-blue" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-text-primary">Rest Timer</p>
                    <p className="text-xs text-text-muted">
                      {restTimers[activeRestTimer] ? formatTime(restTimers[activeRestTimer].remaining) : '0:00'} / {restTimers[activeRestTimer] ? formatTime(restTimers[activeRestTimer].total) : '0:00'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="secondary" size="sm" onClick={() => cancelRestTimer(activeRestTimer)}>
                    <X className="w-4 h-4 mr-1" />
                    Cancel
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setSoundEnabled(!soundEnabled)}>
                    {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </div>

      {/* Session Notes */}
      <div className="max-w-4xl mx-auto px-4 py-2 w-full">
        <Input
          value={sessionNotes}
          onChange={(e) => {
            setSessionNotes(e.target.value);
            onUpdateSessionNotes(e.target.value);
          }}
          placeholder="Session notes... (how you're feeling, adjustments, etc.)"
          className="bg-bg-card border-border-primary"
        />
      </div>

      {/* Exercise List */}
      <div className="flex-1 overflow-y-auto max-w-4xl mx-auto w-full px-4 pb-20">
        <AnimatePresence mode="wait">
          {session.exercises.map((exercise, index) => (
            <motion.div
              key={exercise.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              <WorkoutExerciseCard
                exercise={exercise}
                index={index}
                previousSet={previousPerformance.find(p => p.exerciseId === exercise.exercise.id)?.sets}
                onSetComplete={handleSetComplete}
                onWeightChange={handleWeightChange}
                onRepsChange={handleRepsChange}
                onRIRChange={handleRIRChange}
                onRPEChange={handleRPEChange}
                onToggleWarmup={handleToggleWarmup}
                onAddSet={handleAddSet}
                onRemoveSet={handleRemoveSet}
                onCompleteExercise={() => onCompleteExercise(exercise.id)}
                onUpdateNotes={(notes) => onUpdateExerciseNotes(exercise.id, notes)}
                onMoveUp={() => index > 0 && onReorderExercises(
                  session.exercises.map((e, i) => ({ id: e.id, order: i === index - 1 ? index : i === index ? index - 1 : i + 1 }))
                )}
                onMoveDown={() => index < session.exercises.length - 1 && onReorderExercises(
                  session.exercises.map((e, i) => ({ id: e.id, order: i === index + 1 ? index : i === index ? index + 1 : i + 1 }))
                )}
                onRemove={() => onRemoveExercise(exercise.exercise.id)}
                isEditing={editingExerciseId === exercise.id}
                onToggleEdit={() => setEditingExerciseId(editingExerciseId === exercise.id ? null : exercise.id)}
                restTimer={restTimers[`${exercise.id}-${exercise.sets.find(s => !s.completed && !s.isWarmup)?.setNumber ?? 1}`]}
                activeRestTimer={activeRestTimer}
                progressionData={progressionData}
                fetchingProgression={fetchingProgression}
                setProgressionData={setProgressionData}
              />
            </motion.div>
          ))}
        </AnimatePresence>

        {session.exercises.length === 0 && (
          <div className="text-center py-12">
            <Dumbbell className="w-12 h-12 text-text-muted mx-auto mb-4" />
            <p className="text-text-secondary mb-2">No exercises in this session</p>
            <Button variant="secondary" onClick={() => setShowExerciseSelector(true)}>
              <Plus className="w-4 h-4 mr-1" />
              Add Exercise
            </Button>
          </div>
        )}

        {/* Add Exercise Button */}
        <Button
          variant="secondary"
          className="w-full mt-4"
          onClick={() => setShowExerciseSelector(true)}
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Exercise to Session
        </Button>
      </div>

      {/* Exercise Selector Modal */}
      {showExerciseSelector && (
        <ExerciseSelectorModal
          isOpen={showExerciseSelector}
          onClose={() => setShowExerciseSelector(false)}
          onSelect={async (exerciseId: string) => {
            await onAddExercise(exerciseId);
            setShowExerciseSelector(false);
          }}
          excludeIds={session.exercises.map(e => e.exercise.id)}
        />
      )}
    </div>
  );
}

interface WorkoutExerciseCardProps {
  exercise: SessionExercise;
  index: number;
  previousSet: WorkoutSet[] | undefined;
  onSetComplete: (exerciseId: string, setNumber: number, completed: boolean) => void;
  onWeightChange: (exerciseId: string, setNumber: number, weight: number) => void;
  onRepsChange: (exerciseId: string, setNumber: number, reps: number) => void;
  onRIRChange: (exerciseId: string, setNumber: number, rir: number) => void;
  onRPEChange: (exerciseId: string, setNumber: number, rpe: number) => void;
  onToggleWarmup: (exerciseId: string, setNumber: number, isWarmup: boolean) => void;
  onAddSet: (exerciseId: string) => void;
  onRemoveSet: (exerciseId: string, setNumber: number) => void;
  onCompleteExercise: () => void;
  onUpdateNotes: (notes: string) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRemove: () => void;
  isEditing: boolean;
  onToggleEdit: () => void;
  restTimer: { remaining: number; total: number; active: boolean } | undefined;
  activeRestTimer: string | null;
  progressionData: Record<string, ProgressionAnalysis>;
  fetchingProgression: Set<string>;
  setProgressionData: React.Dispatch<React.SetStateAction<Record<string, ProgressionAnalysis>>>;
}

function WorkoutExerciseCard({
  exercise,
  index,
  previousSet,
  onSetComplete,
  onWeightChange,
  onRepsChange,
  onRIRChange,
  onRPEChange,
  onToggleWarmup,
  onAddSet,
  onRemoveSet,
  onCompleteExercise,
  onUpdateNotes,
  onMoveUp,
  onMoveDown,
  onRemove,
  isEditing,
  onToggleEdit,
  restTimer,
  activeRestTimer,
}: WorkoutExerciseCardProps) {
  const [expanded, setExpanded] = useState(true);
  const ex = exercise.exercise;
  const { progressionData, fetchingProgression, setProgressionData } = {
    progressionData: {} as Record<string, ProgressionAnalysis>,
    fetchingProgression: new Set<string>(),
    setProgressionData: (_: (prev: Record<string, ProgressionAnalysis>) => Record<string, ProgressionAnalysis>) => {},
  };
  const completedSets = exercise.sets.filter(s => s.completed).length;
  const isExerciseComplete = completedSets >= exercise.sets.filter(s => !s.isWarmup).length && exercise.sets.length > 0;

  const getPreviousSet = (setNumber: number) => {
    return previousSet?.find(s => s.setNumber === setNumber);
  };

  return (
    <Card variant="default" className={cn('mb-4 overflow-hidden', isExerciseComplete && 'ring-2 ring-accent-green/30')}>
      {/* Exercise Header */}
      <div className="p-4 flex items-center gap-3 border-b border-border-primary bg-bg-card/50">
        <div className="w-8 h-8 rounded-lg bg-bg-tertiary flex items-center justify-center text-text-muted font-medium">
          {index + 1}
        </div>
        <GripVertical className="w-5 h-5 text-text-muted cursor-grab hover:text-text-primary" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-text-primary truncate">{ex.name}</h3>
            {exercise.sets.some(s => s.isWarmup) && (
              <Badge variant="gray" size="xs">Has Warmup</Badge>
            )}
            {isExerciseComplete && (
              <Badge variant="green" size="xs"><Check className="w-3 h-3 mr-1" />Complete</Badge>
            )}
          </div>
          <p className="text-xs text-text-muted capitalize">{ex.category} • {ex.equipment ?? 'bodyweight'}</p>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={onMoveUp} disabled={index === 0} className="opacity-50">
            <ChevronUp className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={onMoveDown} disabled={index === 999} className="opacity-50">
            <ChevronDown className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={onToggleEdit}>
            {isEditing ? <X className="w-4 h-4" /> : <Settings className="w-4 h-4" />}
          </Button>
          <Button variant="ghost" size="icon" onClick={onCompleteExercise} disabled={isExerciseComplete}>
            {isExerciseComplete ? <Check className="w-4 h-4 text-accent-green" /> : <Flag className="w-4 h-4" />}
          </Button>
          <Button variant="ghost" size="icon" onClick={onRemove} className="text-accent-red hover:bg-accent-red-bg/10">
            <RotateCw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Sets List */}
      <div className="divide-y divide-border-primary">
        {exercise.sets.map((set, setIndex) => (
          <WorkoutSetRow
            key={set.id}
            set={set}
            setIndex={setIndex}
            totalSets={exercise.sets.length}
            previousSet={getPreviousSet(set.setNumber)}
            onComplete={(completed) => onSetComplete(exercise.id, set.setNumber, completed)}
            onWeightChange={(weight) => onWeightChange(exercise.id, set.setNumber, weight)}
            onRepsChange={(reps) => onRepsChange(exercise.id, set.setNumber, reps)}
            onRIRChange={(rir) => onRIRChange(exercise.id, set.setNumber, rir)}
            onRPEChange={(rpe) => onRPEChange(exercise.id, set.setNumber, rpe)}
            onToggleWarmup={(isWarmup) => onToggleWarmup(exercise.id, set.setNumber, isWarmup)}
            onRemove={() => setIndex > 0 && onRemoveSet(exercise.id, set.setNumber)}
            isLastSet={setIndex === exercise.sets.length - 1}
            restTimer={setIndex === 0 ? restTimer : undefined}
            activeRestTimer={activeRestTimer === `${exercise.id}-${set.setNumber}`}
            onStartRest={(seconds) => {}}
          />
        ))}
      </div>

      {/* Add Set Button */}
      <div className="p-3 border-t border-border-primary">
        <Button variant="ghost" className="w-full justify-start" onClick={() => onAddSet(exercise.id)}>
          <Plus className="w-4 h-4 mr-2" />
          Add Set ({exercise.sets.length + 1})
        </Button>
      </div>

      {/* Exercise Notes */}
      <div className="px-4 py-3 border-t border-border-primary bg-bg-card/50">
        <Input
          value={exercise.notes}
          onChange={(e) => onUpdateNotes(e.target.value)}
          placeholder="Exercise notes (form cues, adjustments...)"
          className="text-sm"
        />
      </div>

      {/* Previous Performance Reference */}
      {previousSet && previousSet.length > 0 && (
        <div className="px-4 py-3 border-t border-border-primary bg-accent-purple-bg/10">
          <p className="text-xs font-medium text-accent-purple mb-2 flex items-center gap-1">
            <BarChart2 className="w-3.5 h-3.5" />
            Previous Performance
          </p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
            {previousSet.slice(0, 5).map((pset) => (
              <div key={pset.setNumber} className="text-center p-2 bg-bg-primary rounded-lg border border-border-primary">
                <p className="text-text-muted">Set {pset.setNumber}</p>
                <p className="font-mono font-bold text-text-primary">{pset.weight}kg × {pset.reps}</p>
                {pset.rir !== null && <p className="text-accent-orange">RIR {pset.rir}</p>}
                {pset.rpe !== null && <p className="text-accent-blue">RPE {pset.rpe}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Progression Recommendation */}
      {(progressionData[ex.id] || fetchingProgression.has(ex.id)) && (
        <ProgressionRecommendationCard
          analysis={progressionData[ex.id]}
          loading={fetchingProgression.has(ex.id)}
          onAccept={(rec) => {
            // Fill the next incomplete set with recommendation
            const nextSet = exercise.sets.find(s => !s.completed && !s.isWarmup);
            if (nextSet) {
              onWeightChange(exercise.id, nextSet.setNumber, rec.recommendedWeight);
              onRepsChange(exercise.id, nextSet.setNumber, rec.recommendedReps);
            }
          }}
          onModify={(weight, reps) => {
            const nextSet = exercise.sets.find(s => !s.completed && !s.isWarmup);
            if (nextSet) {
              onWeightChange(exercise.id, nextSet.setNumber, weight);
              onRepsChange(exercise.id, nextSet.setNumber, reps);
            }
          }}
          onDismiss={() => {
            // Remove from local state
            setProgressionData((prev: Record<string, ProgressionAnalysis>) => {
              const next = { ...prev };
              delete next[ex.id];
              return next;
            });
          }}
        />
      )}

      {/* Expand/Collapse Settings */}
      {isEditing && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="p-4 border-t border-border-primary bg-bg-card/50 space-y-4"
        >
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs text-text-muted mb-1">Default Rest (s)</label>
              <Input type="number" value={90} readOnly className="text-center" />
            </div>
            <div>
              <label className="block text-xs text-text-muted mb-1">Target RPE</label>
              <Input type="number" value={8} readOnly className="text-center" />
            </div>
          </div>
        </motion.div>
      )}
    </Card>
  );
}

interface WorkoutSetRowProps {
  set: WorkoutSet;
  setIndex: number;
  totalSets: number;
  previousSet: WorkoutSet | undefined;
  onComplete: (completed: boolean) => void;
  onWeightChange: (weight: number) => void;
  onRepsChange: (reps: number) => void;
  onRIRChange: (rir: number) => void;
  onRPEChange: (rpe: number) => void;
  onToggleWarmup: (isWarmup: boolean) => void;
  onRemove: () => void;
  isLastSet: boolean;
  restTimer: { remaining: number; total: number; active: boolean } | undefined;
  activeRestTimer: boolean;
  onStartRest: (seconds: number) => void;
}

function WorkoutSetRow({
  set,
  setIndex,
  totalSets,
  previousSet,
  onComplete,
  onWeightChange,
  onRepsChange,
  onRIRChange,
  onRPEChange,
  onToggleWarmup,
  onRemove,
  isLastSet,
  restTimer,
  activeRestTimer,
}: WorkoutSetRowProps) {
  const isWarmup = set.isWarmup;

  return (
    <div className={cn('p-3 flex items-center gap-3', isWarmup && 'bg-amber-50/20', set.completed && 'bg-accent-green-bg/10')}>
      {/* Set Number */}
      <div className="w-10 flex-shrink-0 text-center">
        <span className={cn('text-sm font-mono font-bold', isWarmup ? 'text-amber-500' : 'text-text-primary')}>
          {isWarmup ? 'W' : set.setNumber}
        </span>
      </div>

      {/* Complete Checkbox */}
      <div className="w-10 flex-shrink-0">
        <label className="flex items-center justify-center">
          <input
            type="checkbox"
            checked={set.completed}
            onChange={(e) => onComplete(e.target.checked)}
            className="w-5 h-5 rounded border-border-primary text-accent-green focus:ring-accent-green cursor-pointer"
          />
        </label>
      </div>

      {/* Weight */}
      <div className="w-24 flex-shrink-0">
        <Input
          type="number"
          value={set.weight}
          onChange={(e) => onWeightChange(parseFloat(e.target.value) || 0)}
          min={0}
          step={0.5}
          max={500}
          placeholder="Weight"
          className="text-center text-lg font-mono"
          disabled={set.completed}
        />
        <p className="text-xs text-text-muted text-center">kg</p>
      </div>

      {/* Reps */}
      <div className="w-20 flex-shrink-0">
        <Input
          type="number"
          value={set.reps}
          onChange={(e) => onRepsChange(parseInt(e.target.value) || 0)}
          min={1}
          max={100}
          placeholder="Reps"
          className="text-center text-lg font-mono"
          disabled={set.completed}
        />
        <p className="text-xs text-text-muted text-center">reps</p>
      </div>

      {/* Volume */}
      <div className="w-24 flex-shrink-0 text-center">
        <p className="text-sm font-mono font-bold text-text-secondary">
          {(set.weight * set.reps).toFixed(1)}
        </p>
        <p className="text-xs text-text-muted">kg</p>
      </div>

      {/* RIR */}
      <div className="w-16 flex-shrink-0">
        <select
          value={set.rir ?? ''}
          onChange={(e) => onRIRChange(e.target.value ? parseInt(e.target.value) : 0)}
          disabled={set.completed}
          className="w-full px-2 py-1 bg-bg-tertiary border border-border-primary rounded-lg text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-accent-blue"
        >
          <option value="">RIR</option>
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((r) => (
            <option key={r} value={r}>{r === 0 ? 'Failure' : r}</option>
          ))}
        </select>
      </div>

      {/* RPE */}
      <div className="w-16 flex-shrink-0">
        <select
          value={set.rpe ?? ''}
          onChange={(e) => onRPEChange(e.target.value ? parseFloat(e.target.value) : 0)}
          disabled={set.completed}
          className="w-full px-2 py-1 bg-bg-tertiary border border-border-primary rounded-lg text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-accent-blue"
        >
          <option value="">RPE</option>
          {[6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10].map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
      </div>

      {/* Warmup Toggle */}
      <div className="w-12 flex-shrink-0">
        <label className="flex items-center justify-center">
          <input
            type="checkbox"
            checked={isWarmup}
            onChange={(e) => onToggleWarmup(e.target.checked)}
            className="w-4 h-4 rounded border-border-primary text-amber-500 focus:ring-amber-500 cursor-pointer"
            title="Warmup set"
          />
        </label>
      </div>

      {/* Previous Performance Quick-fill */}
      {previousSet && !set.completed && (
        <Button
          variant="ghost"
          size="icon"
          onClick={() => {
            onWeightChange(previousSet.weight);
            onRepsChange(previousSet.reps);
            if (previousSet.rir !== null) onRIRChange(previousSet.rir);
            if (previousSet.rpe !== null) onRPEChange(previousSet.rpe);
          }}
          className="text-accent-purple hover:bg-accent-purple-bg/10"
          title="Use previous performance"
        >
          <RotateCw className="w-4 h-4" />
        </Button>
      )}

      {/* Remove Set */}
      {!isWarmup && totalSets > 1 && (
        <Button variant="ghost" size="icon" onClick={onRemove} className="text-text-muted hover:text-accent-red">
          <Minus className="w-4 h-4" />
        </Button>
      )}

      {/* Active Rest Timer Inline */}
      {activeRestTimer && restTimer && (
        <div className="ml-auto flex items-center gap-2 px-2 py-1 bg-accent-blue-bg/20 rounded-lg">
          <Clock className="w-4 h-4 text-accent-blue animate-pulse" />
          <span className="font-mono text-sm text-accent-blue">{formatTime(restTimer.remaining)}</span>
        </div>
      )}
    </div>
  );
}

interface ExerciseSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (exerciseId: string) => void;
  excludeIds: string[];
}

function ExerciseSelectorModal({ isOpen, onClose, onSelect, excludeIds }: ExerciseSelectorModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  // This would normally fetch from API - using placeholder for now
  const availableExercises = [
    { id: '1', name: 'Bench Press', category: 'chest', equipment: 'barbell' },
    { id: '2', name: 'Incline Dumbbell Press', category: 'chest', equipment: 'dumbbell' },
    { id: '3', name: 'Pull-ups', category: 'back', equipment: 'bodyweight' },
    { id: '4', name: 'Barbell Row', category: 'back', equipment: 'barbell' },
    { id: '5', name: 'Squat', category: 'legs', equipment: 'barbell' },
    { id: '6', name: 'Romanian Deadlift', category: 'legs', equipment: 'barbell' },
    { id: '7', name: 'Overhead Press', category: 'shoulders', equipment: 'barbell' },
    { id: '8', name: 'Lateral Raise', category: 'shoulders', equipment: 'dumbbell' },
    { id: '9', name: 'Bicep Curl', category: 'arms', equipment: 'dumbbell' },
    { id: '10', name: 'Tricep Pushdown', category: 'arms', equipment: 'cable' },
  ].filter(e => !excludeIds.includes(e.id));

  const filtered = availableExercises.filter(ex => {
    const matchesSearch = ex.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || ex.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  if (!isOpen) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="bg-bg-primary border border-border-primary rounded-2xl max-w-2xl w-full max-h-[80vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-bg-primary border-b border-border-primary p-4 flex flex-col sm:flex-row sm:items-center gap-4">
          <h2 className="text-xl font-bold text-text-primary">Add Exercise</h2>
          <div className="relative flex-1 max-w-md">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search exercises..."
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
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          {filtered.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-text-secondary">No exercises found</p>
            </div>
          ) : (
            <div className="space-y-2">
              {filtered.map((ex) => (
                <button
                  key={ex.id}
                  onClick={() => onSelect(ex.id)}
                  className="w-full p-3 rounded-xl border border-border-primary hover:border-accent-blue/50 hover:bg-accent-blue-bg/10 transition-all text-left flex items-center gap-3"
                >
                  <div className="w-10 h-10 rounded-xl bg-bg-tertiary flex items-center justify-center flex-shrink-0">
                    <Dumbbell className="w-5 h-5 text-text-muted" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-text-primary">{ex.name}</p>
                    <p className="text-xs text-text-muted capitalize">{ex.category} • {ex.equipment}</p>
                  </div>
                  <Plus className="w-5 h-5 text-text-muted" />
                </button>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

function formatTime(seconds: number) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}
// Progression Recommendation Card Component
interface ProgressionRecommendationCardProps {
  analysis: ProgressionAnalysis | undefined;
  loading: boolean;
  onAccept: (rec: ProgressionRecommendation) => void;
  onModify: (weight: number, reps: number) => void;
  onDismiss: () => void;
}

function ProgressionRecommendationCard({ analysis, loading, onAccept, onModify, onDismiss }: ProgressionRecommendationCardProps) {
  if (loading || !analysis) {
    return (
      <motion.div
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: 'auto' }}
        className="px-4 py-3 border-t border-border-primary bg-accent-blue-bg/10"
      >
        <div className="flex items-center gap-2 text-accent-blue">
          <div className="animate-spin rounded-full h-4 w-4 border-2 border-accent-blue border-t-transparent" />
          <span className="text-xs font-medium">Loading recommendation...</span>
        </div>
      </motion.div>
    );
  }

  const { recommendation, currentWeight, currentReps, targetRepMin, targetRepMax, consistencyScore, avgRIRLastSession, avgRPELastSession } = analysis;

  const actionColors: Record<string, { bg: string; text: string; icon: string }> = {
    increase_weight: { bg: 'bg-accent-green-bg/20', text: 'text-accent-green', icon: '📈' },
    increase_reps: { bg: 'bg-accent-blue-bg/20', text: 'text-accent-blue', icon: '🔁' },
    maintain: { bg: 'bg-accent-gray-bg/20', text: 'text-accent-gray', icon: '➡️' },
    deload: { bg: 'bg-accent-red-bg/20', text: 'text-accent-red', icon: '🔻' },
    reduce_volume: { bg: 'bg-accent-orange-bg/20', text: 'text-accent-orange', icon: '📉' },
  };

  const statusColors: Record<string, { bg: string; text: string }> = {
    needs_more_reps: { bg: 'bg-accent-blue-bg/20', text: 'text-accent-blue' },
    ready_for_weight: { bg: 'bg-accent-green-bg/20', text: 'text-accent-green' },
    progressing_well: { bg: 'bg-accent-green-bg/10', text: 'text-accent-green' },
    stalled: { bg: 'bg-accent-orange-bg/20', text: 'text-accent-orange' },
    regressing: { bg: 'bg-accent-red-bg/20', text: 'text-accent-red' },
  };

  const actionConfig = actionColors[recommendation.action] || actionColors.maintain;
  const statusConfig = statusColors[recommendation.progressionStatus] || statusColors.progressing_well;

  const [modifiedWeight, setModifiedWeight] = useState(recommendation.recommendedWeight);
  const [modifiedReps, setModifiedReps] = useState(recommendation.recommendedReps);
  const [showModify, setShowModify] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      className={`px-4 py-3 border-t border-border-primary ${actionConfig.bg} relative`}
    >
      {/* Header */}
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center text-lg flex-shrink-0">
          {actionConfig.icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className={`text-xs font-bold uppercase tracking-wide ${actionConfig.text}`}>
              {recommendation.action.replace('_', ' ')}
            </span>
            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusConfig.bg} ${statusConfig.text}`}>
              {recommendation.progressionStatus.replace('_', ' ')}
            </span>
            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-bg-tertiary text-text-muted">
              {Math.round(recommendation.confidence * 100)}% confidence
            </span>
          </div>
          <p className="text-sm text-text-secondary mt-1">{recommendation.reason}</p>
        </div>
        <Button variant="ghost" size="icon" onClick={onDismiss} className="text-text-muted hover:text-accent-red">
          <X className="w-4 h-4" />
        </Button>
      </div>

      {/* Recommendation Details */}
      <div className="mt-3 grid grid-cols-3 gap-3 text-center">
        <div className="p-3 bg-bg-primary rounded-xl border border-border-primary">
          <p className="text-xs text-text-muted mb-1">Weight</p>
          <p className="font-mono font-bold text-lg text-text-primary">
            {showModify ? (
              <Input
                type="number"
                value={modifiedWeight}
                onChange={(e) => setModifiedWeight(parseFloat(e.target.value) || 0)}
                step={0.5}
                min={0}
                className="w-20 text-center bg-transparent border-none focus:ring-0 text-text-primary"
              />
            ) : (
              <span className={cn('text-accent-green', recommendation.recommendedWeight !== currentWeight && 'font-bold')}>
                {recommendation.recommendedWeight.toFixed(1)}kg
              </span>
            )}
          </p>
          {recommendation.recommendedWeight !== currentWeight && !showModify && (
            <p className="text-xs text-text-muted mt-1">
              {recommendation.recommendedWeight > currentWeight ? '+' : ''}
              {(recommendation.recommendedWeight - currentWeight).toFixed(1)}kg
            </p>
          )}
        </div>

        <div className="p-3 bg-bg-primary rounded-xl border border-border-primary">
          <p className="text-xs text-text-muted mb-1">Reps</p>
          <p className="font-mono font-bold text-lg text-text-primary">
            {showModify ? (
              <Input
                type="number"
                value={modifiedReps}
                onChange={(e) => setModifiedReps(parseInt(e.target.value) || 0)}
                min={1}
                max={50}
                className="w-16 text-center bg-transparent border-none focus:ring-0 text-text-primary"
              />
            ) : (
              <span className={cn('text-accent-blue', recommendation.recommendedReps !== currentReps && 'font-bold')}>
                {recommendation.recommendedReps}
              </span>
            )}
          </p>
          <p className="text-xs text-text-muted">Target: {targetRepMin}–{targetRepMax}</p>
        </div>

        <div className="p-3 bg-bg-primary rounded-xl border border-border-primary">
          <p className="text-xs text-text-muted mb-1">Sets</p>
          <p className="font-mono font-bold text-lg text-text-primary">{recommendation.recommendedSets}</p>
          {recommendation.previousPerformance && (
            <p className="text-xs text-text-muted mt-1">
              Last: {recommendation.previousPerformance.weight}kg × {recommendation.previousPerformance.reps}
            </p>
          )}
        </div>
      </div>

      {/* Previous Performance Context */}
      {recommendation.previousPerformance && (
        <div className="mt-3 p-3 bg-bg-primary rounded-xl border border-border-primary">
          <p className="text-xs font-medium text-text-muted mb-2 flex items-center gap-1">
            <Clock className="w-3 h-3" />
            Previous Session: {new Date(recommendation.previousPerformance.date).toLocaleDateString()}
          </p>
          <div className="flex flex-wrap gap-4 text-xs">
            <span className="text-text-secondary">Weight: <span className="font-mono font-bold text-text-primary">{recommendation.previousPerformance.weight}kg</span></span>
            <span className="text-text-secondary">Reps: <span className="font-mono font-bold text-text-primary">{recommendation.previousPerformance.reps}</span></span>
            {recommendation.previousPerformance.rir !== null && (
              <span className="text-accent-orange">RIR: {recommendation.previousPerformance.rir}</span>
            )}
            {recommendation.previousPerformance.rpe !== null && (
              <span className="text-accent-blue">RPE: {recommendation.previousPerformance.rpe}</span>
            )}
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="mt-3 flex gap-2">
        <Button
          variant="primary"
          className="flex-1"
          onClick={() => onAccept(recommendation)}
        >
          <Check className="w-4 h-4 mr-1" />
          Accept Recommendation
        </Button>
        <Button
          variant="secondary"
          onClick={() => setShowModify(!showModify)}
          className="flex-1"
        >
          {showModify ? (
            <>
              <Check className="w-4 h-4 mr-1" />
              Apply Modified
            </>
          ) : (
            <>
              <Settings className="w-4 h-4 mr-1" />
              Modify
            </>
          )}
        </Button>
      </div>

      {/* Modify Controls */}
      {showModify && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="mt-3 p-3 bg-bg-primary rounded-xl border border-accent-blue/30 space-y-2"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-text-muted mb-1">Weight (kg)</label>
              <Input
                type="number"
                value={modifiedWeight}
                onChange={(e) => setModifiedWeight(parseFloat(e.target.value) || 0)}
                step={0.5}
                min={0}
                className="w-full"
              />
            </div>
            <div>
              <label className="block text-xs text-text-muted mb-1">Reps</label>
              <Input
                type="number"
                value={modifiedReps}
                onChange={(e) => setModifiedReps(parseInt(e.target.value) || 0)}
                min={1}
                max={50}
                className="w-full"
              />
            </div>
          </div>
          <Button
            variant="primary"
            size="sm"
            className="w-full"
            onClick={() => onModify(modifiedWeight, modifiedReps)}
          >
            Apply Modified Values
          </Button>
        </motion.div>
      )}
    </motion.div>
  );
}
