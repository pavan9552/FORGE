'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Dumbbell, ArrowLeft, Star, StarOff, Target, Zap, RotateCcw,
  ChevronDown, ChevronUp, Play, Share2, Check,
  Edit, Trash2, Clock, Flame, Activity, BarChart2, AlertCircle
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { Button } from '@/components/ui';
import { Badge } from '@/components/ui';
import { cn } from '@/lib/utils';
import { Exercise3DViewer } from '@/components/exercise/Exercise3DViewer';
import { ExerciseFormModal } from '@/components/workout/ExerciseFormModal';

interface Exercise {
  id: string;
  name: string;
  category: string;
  muscleGroup: string;
  equipment: string | null;
  instructions: string | null;
  videoUrl: string | null;
  imageUrl: string | null;
  isCustom: boolean;
  canEdit?: boolean;
  createdAt: string;
  exerciseConfigs?: Array<{
    isFavorite: boolean;
    defaultSets: number;
    defaultReps: string;
    defaultRest: number;
    defaultRPE: number | null;
    defaultWeight: number | null;
  }>;
}

interface ExerciseHistory {
  sessionId: string;
  sessionName: string;
  date: string;
  sets: Array<{
    setNumber: number;
    weight: number;
    reps: number;
    rir: number | null;
    rpe: number | null;
    isWarmup: boolean;
    completed: boolean;
  }>;
  volume: number;
}

interface PersonalRecord {
  id: string;
  type: string;
  value: number;
  unit: string;
  date: string;
}

interface ProgressionInfo {
  currentWeight: number;
  currentReps: number;
  targetRepMin: number;
  targetRepMax: number;
  trend: 'improving' | 'stable' | 'declining';
  recentSessions: unknown[];
  recommendation: {
    action: string;
    recommendedWeight: number;
    recommendedReps: number;
    recommendedSets: number;
    reason: string;
  };
}

// DB categories are lowercase.
const categoryColors: Record<string, string> = {
  chest: 'red',
  back: 'blue',
  legs: 'green',
  shoulders: 'orange',
  arms: 'purple',
  core: 'orange',
  cardio: 'blue',
};

function getMuscles(category: string, muscleGroup: string): string[] {
  try {
    const parsed = JSON.parse(muscleGroup);
    return Array.isArray(parsed) ? parsed.map(String) : [String(parsed)];
  } catch {
    return muscleGroup ? muscleGroup.split(',').map(m => m.trim()).filter(Boolean) : [category];
  }
}

async function readJson(res: Response) {
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error || `Request failed (${res.status})`);
  return data;
}

// Exercise Instructions Accordion
function InstructionsAccordion({ instructions }: { instructions: string | null }) {
  const [isOpen, setIsOpen] = useState(false);

  if (!instructions) return null;

  return (
    <Card variant="hover">
      <CardHeader className="cursor-pointer" onClick={() => setIsOpen(!isOpen)}>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Instructions</CardTitle>
          {isOpen ? <ChevronUp className="w-5 h-5 text-text-muted" /> : <ChevronDown className="w-5 h-5 text-text-muted" />}
        </div>
      </CardHeader>
      {isOpen && (
        <CardContent>
          <div className="prose prose-invert max-w-none text-text-secondary">
            {instructions.split('\n').map((line, i) => (
              <p key={i} className="mb-2">{line}</p>
            ))}
          </div>
        </CardContent>
      )}
    </Card>
  );
}

// Per-session history list
function HistoryChart({ history, error }: { history: ExerciseHistory[] | null; error: string | null }) {
  if (error) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-accent-red text-sm">Could not load history: {error}</CardContent>
      </Card>
    );
  }
  if (!history) {
    return <div className="animate-pulse h-64 bg-bg-tertiary rounded-xl" />;
  }
  if (!history.length) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <BarChart2 className="w-12 h-12 mx-auto text-text-muted mb-4" />
          <p className="text-text-secondary">No workout history yet</p>
          <p className="text-text-muted text-sm mt-1">Complete a workout with this exercise to see progress</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Performance History</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3 max-h-96 overflow-y-auto">
          {history.slice(0, 20).map((session, i) => {
            const done = session.sets.filter(s => s.completed && !s.isWarmup);
            const rpeSets = done.filter(s => s.rpe !== null);
            const avgRpe = rpeSets.length ? rpeSets.reduce((a, b) => a + (b.rpe ?? 0), 0) / rpeSets.length : null;
            return (
            <motion.div
              key={session.sessionId}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="p-3 bg-bg-tertiary/50 rounded-lg"
            >
              <div className="flex items-center justify-between mb-2">
                <Link href={`/workouts/session/${session.sessionId}`} className="font-medium text-text-primary hover:underline">
                  {new Date(session.date).toLocaleDateString()} — {session.sessionName}
                </Link>
                <Badge variant="green" size="xs">{session.volume.toFixed(0)} kg volume</Badge>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-text-secondary">
                <div>
                  <span className="text-text-muted">Working sets:</span>
                  <span className="ml-1">{done.length}</span>
                </div>
                <div>
                  <span className="text-text-muted">Top set:</span>
                  <span className="ml-1">{done.length ? `${Math.max(...done.map(s => s.weight))} kg` : '—'}</span>
                </div>
                <div>
                  <span className="text-text-muted">Max Reps:</span>
                  <span className="ml-1">{done.length ? Math.max(...done.map(s => s.reps)) : '—'}</span>
                </div>
                <div>
                  <span className="text-text-muted">Avg RPE:</span>
                  <span className="ml-1">{avgRpe !== null ? avgRpe.toFixed(1) : '—'}</span>
                </div>
              </div>
              <p className="mt-2 text-xs text-text-muted font-mono">
                {done.map(s => `${s.weight}×${s.reps}`).join('  ') || 'No completed working sets'}
              </p>
            </motion.div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

const RECORD_ROWS = [
  { type: 'max_weight', label: 'Max Weight', unit: 'kg', icon: Dumbbell },
  { type: 'max_reps', label: 'Max Reps', unit: 'reps', icon: RotateCcw },
  { type: 'max_volume', label: 'Best Set Volume', unit: 'kg', icon: Target },
] as const;

export default function ExerciseDetailPage() {
  return (
    <Suspense fallback={<div className="p-8"><div className="animate-pulse h-64 bg-bg-tertiary rounded-xl" /></div>}>
      <ExerciseDetailContent />
    </Suspense>
  );
}

function ExerciseDetailContent() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab');
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [history, setHistory] = useState<ExerciseHistory[] | null>(null);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [records, setRecords] = useState<PersonalRecord[] | null>(null);
  const [progression, setProgression] = useState<ProgressionInfo | null>(null);
  const [progressError, setProgressError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<{ status: number; message: string } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'history' | 'progress'>(
    initialTab === 'history' || initialTab === 'progress' ? initialTab : 'overview'
  );
  const [showEditModal, setShowEditModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  const fetchExercise = useCallback(async () => {
    try {
      const res = await fetch(`/api/exercises/${id}`);
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setLoadError({ status: res.status, message: data?.error || `Request failed (${res.status})` });
        return;
      }
      setExercise(data);
      setLoadError(null);
    } catch (error) {
      setLoadError({ status: 0, message: (error as Error).message });
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchExercise();
  }, [fetchExercise]);

  useEffect(() => {
    if (activeTab === 'history' && history === null && !historyError) {
      fetch(`/api/exercises/${id}/history`)
        .then(readJson)
        .then(setHistory)
        .catch((e: Error) => setHistoryError(e.message));
    }
    if (activeTab === 'progress' && records === null && !progressError) {
      Promise.all([
        fetch(`/api/records?exerciseId=${encodeURIComponent(id)}`).then(readJson),
        fetch(`/api/progression/recommendations?exerciseId=${encodeURIComponent(id)}`).then(readJson),
      ])
        .then(([r, p]) => {
          setRecords(r);
          setProgression(p);
        })
        .catch((e: Error) => setProgressError(e.message));
    }
  }, [activeTab, id, history, historyError, records, progressError]);

  const toggleFavorite = async () => {
    if (!exercise) return;
    const config = exercise.exerciseConfigs?.[0];
    const currentlyFavorite = config?.isFavorite || false;
    try {
      const res = currentlyFavorite
        ? await fetch(`/api/exercise-configs/favorite?exerciseId=${encodeURIComponent(exercise.id)}`, { method: 'DELETE' })
        : await fetch('/api/exercise-configs/favorite', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ exerciseId: exercise.id }),
          });
      await readJson(res);
      setExercise(prev => prev ? {
        ...prev,
        exerciseConfigs: config
          ? [{ ...config, isFavorite: !currentlyFavorite }]
          : [{ isFavorite: !currentlyFavorite, defaultSets: 3, defaultReps: '8-12', defaultRest: 90, defaultRPE: 8, defaultWeight: null }],
      } : null);
    } catch (error) {
      setActionError(`Could not update favorite: ${(error as Error).message}`);
    }
  };

  const shareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin + `/exercises/${id}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setActionError('Could not copy link — clipboard access was denied by the browser.');
    }
  };

  const deleteExercise = async () => {
    if (!exercise) return;
    if (!confirm(`Delete "${exercise.name}" permanently? It will also be removed from your routines and logged workouts. This cannot be undone.`)) return;
    setBusy(true);
    try {
      await readJson(await fetch(`/api/exercises/${exercise.id}`, { method: 'DELETE' }));
      router.push('/exercises');
    } catch (error) {
      setActionError(`Could not delete exercise: ${(error as Error).message}`);
      setBusy(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-4 md:p-6 lg:p-8">
        <div className="animate-pulse space-y-6">
          <div className="h-64 bg-bg-tertiary rounded-xl"></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1,2,3].map(i => <div key={i} className="h-32 bg-bg-tertiary rounded-xl"></div>)}
          </div>
        </div>
      </div>
    );
  }

  if (!exercise) {
    return (
      <div className="p-4 md:p-6 lg:p-8">
        <Card>
          <CardContent className="py-12 text-center">
            <Dumbbell className="w-12 h-12 mx-auto text-text-muted mb-4" />
            <h2 className="text-xl font-bold text-text-primary mb-2">
              {loadError?.status === 404 ? 'Exercise not found' : 'Exercise could not be loaded'}
            </h2>
            <p className="text-text-secondary mb-4">{loadError?.message}</p>
            <Button variant="secondary" onClick={() => router.push('/exercises')}>Back to Exercises</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const muscles = getMuscles(exercise.category, exercise.muscleGroup);
  const config = exercise.exerciseConfigs?.[0];
  const isFavorite = config?.isFavorite || false;
  const color = categoryColors[exercise.category.toLowerCase()] ?? 'blue';
  const bestRecord = (type: string) => (records ?? []).filter(r => r.type === type).sort((a, b) => b.value - a.value)[0];

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4"
      >
        <div className="flex items-start gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push('/exercises')} aria-label="Back to exercises">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <div className={cn(
                'w-14 h-14 rounded-xl flex items-center justify-center',
                `bg-accent-${color}-bg`
              )}>
                <Dumbbell className={cn('w-7 h-7', `text-accent-${color}`)} />
              </div>
              <div>
                <h1 className="text-2xl md:text-3xl font-bold text-text-primary">{exercise.name}</h1>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant={color as 'red'} size="sm" className="capitalize">
                    {exercise.category}
                  </Badge>
                  <Badge variant="gray" size="sm">{exercise.equipment || 'Bodyweight'}</Badge>
                  {exercise.isCustom && <Badge variant="purple" size="sm">Custom</Badge>}
                </div>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {muscles.map((m) => (
                <Badge key={m} variant="gray" size="sm">{m}</Badge>
              ))}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 sm:ml-auto">
          <Button variant="ghost" size="icon" onClick={toggleFavorite} aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}>
            {isFavorite ? <Star className="w-5 h-5 fill-current text-accent-yellow" /> : <StarOff className="w-5 h-5" />}
          </Button>
          <Button variant="ghost" size="icon" onClick={shareLink} aria-label="Copy link to this exercise" title={copied ? 'Link copied' : 'Copy link'}>
            {copied ? <Check className="w-5 h-5 text-accent-green" /> : <Share2 className="w-5 h-5" />}
          </Button>
          {exercise.canEdit && (
            <>
              <Button variant="ghost" size="icon" onClick={() => setShowEditModal(true)} aria-label="Edit exercise">
                <Edit className="w-5 h-5" />
              </Button>
              <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-400" disabled={busy} onClick={deleteExercise} aria-label="Delete exercise">
                <Trash2 className="w-5 h-5" />
              </Button>
            </>
          )}
        </div>
      </motion.div>

      {copied && <p className="text-sm text-accent-green">Link copied to clipboard.</p>}
      {actionError && (
        <div role="alert" className="flex items-start gap-2 p-3 rounded-xl border border-accent-red/40 bg-accent-red-bg/20 text-sm text-accent-red">
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span className="flex-1">{actionError}</span>
          <button className="underline" onClick={() => setActionError(null)}>Dismiss</button>
        </div>
      )}

      {/* 3D Viewer */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Exercise3DViewer
          exerciseName={exercise.name}
        />
      </motion.div>

      {/* Quick Stats */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="grid grid-cols-2 md:grid-cols-4 gap-4"
      >
        <Card variant="hover">
          <CardContent className="p-4 text-center">
            <Target className="w-8 h-8 mx-auto text-accent-green mb-2" />
            <p className="text-2xl font-bold text-text-primary">{config?.defaultSets || 3}</p>
            <p className="text-xs text-text-muted">Default Sets</p>
          </CardContent>
        </Card>
        <Card variant="hover">
          <CardContent className="p-4 text-center">
            <RotateCcw className="w-8 h-8 mx-auto text-accent-blue mb-2" />
            <p className="text-2xl font-bold text-text-primary">{config?.defaultReps || '8-12'}</p>
            <p className="text-xs text-text-muted">Default Reps</p>
          </CardContent>
        </Card>
        <Card variant="hover">
          <CardContent className="p-4 text-center">
            <Clock className="w-8 h-8 mx-auto text-accent-orange mb-2" />
            <p className="text-2xl font-bold text-text-primary">{config?.defaultRest || 90}s</p>
            <p className="text-xs text-text-muted">Rest Time</p>
          </CardContent>
        </Card>
        <Card variant="hover">
          <CardContent className="p-4 text-center">
            <Zap className="w-8 h-8 mx-auto text-accent-red mb-2" />
            <p className="text-2xl font-bold text-text-primary">{config?.defaultRPE || 8}</p>
            <p className="text-xs text-text-muted">Target RPE</p>
          </CardContent>
        </Card>
      </motion.div>

      {/* Tabs */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="border-b border-border-secondary"
      >
        <nav className="flex gap-1 overflow-x-auto" role="tablist">
          {[
            { id: 'overview', label: 'Overview', icon: Dumbbell },
            { id: 'history', label: 'History', icon: Flame },
            { id: 'progress', label: 'Progress', icon: Target },
          ].map((tab) => (
            <button
              key={tab.id}
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={cn(
                'flex items-center gap-2 px-4 py-3 whitespace-nowrap rounded-t-lg transition-colors',
                activeTab === tab.id
                  ? 'bg-accent-green/10 text-accent-green border-b-2 border-accent-green'
                  : 'text-text-secondary hover:text-text-primary hover:bg-bg-tertiary/50'
              )}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </nav>
      </motion.div>

      {/* Tab Content */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25 }}
        className="space-y-6"
      >
        {activeTab === 'overview' && (
          <>
            <InstructionsAccordion instructions={exercise.instructions} />

            {/* Video Section */}
            {exercise.videoUrl && (
              <Card variant="hover">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Play className="w-4 h-4" />
                    Video Demonstration
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="aspect-video bg-bg-tertiary rounded-lg flex items-center justify-center">
                    <a
                      href={exercise.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex flex-col items-center gap-2 text-text-secondary hover:text-accent-green transition-colors p-8"
                    >
                      <Play className="w-12 h-12 text-text-muted/50" />
                      <span>Open on YouTube</span>
                      <span className="text-xs text-text-muted">{exercise.videoUrl}</span>
                    </a>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Default Config */}
            {config && (
              <Card variant="hover">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Zap className="w-4 h-4" />
                    Your Default Settings
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center p-3 bg-bg-tertiary/50 rounded-lg">
                    <p className="text-2xl font-bold text-text-primary">{config.defaultSets}</p>
                    <p className="text-xs text-text-muted">Sets</p>
                  </div>
                  <div className="text-center p-3 bg-bg-tertiary/50 rounded-lg">
                    <p className="text-2xl font-bold text-text-primary">{config.defaultReps}</p>
                    <p className="text-xs text-text-muted">Reps</p>
                  </div>
                  <div className="text-center p-3 bg-bg-tertiary/50 rounded-lg">
                    <p className="text-2xl font-bold text-text-primary">{config.defaultRest}s</p>
                    <p className="text-xs text-text-muted">Rest</p>
                  </div>
                  <div className="text-center p-3 bg-bg-tertiary/50 rounded-lg">
                    <p className="text-2xl font-bold text-text-primary">{config.defaultRPE || '—'}</p>
                    <p className="text-xs text-text-muted">RPE</p>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Muscles Worked */}
            <Card variant="hover">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Activity className="w-4 h-4" />
                  Primary Muscles
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {muscles.map((muscle, i) => (
                    <motion.span
                      key={muscle}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.3 + i * 0.05 }}
                      className={cn(
                        'px-3 py-1.5 rounded-full text-sm font-medium border',
                        `border-accent-${color}/30 bg-accent-${color}-bg text-accent-${color}`
                      )}
                    >
                      {muscle}
                    </motion.span>
                  ))}
                </div>
              </CardContent>
            </Card>
          </>
        )}

        {activeTab === 'history' && (
          <HistoryChart history={history} error={historyError} />
        )}

        {activeTab === 'progress' && (
          progressError ? (
            <Card><CardContent className="py-8 text-center text-accent-red text-sm">Could not load progress: {progressError}</CardContent></Card>
          ) : records === null ? (
            <div className="animate-pulse h-64 bg-bg-tertiary rounded-xl" />
          ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card variant="hover">
              <CardHeader>
                <CardTitle className="text-lg">Personal Records</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {records.length === 0 && (
                  <p className="text-sm text-text-muted">No records yet. Records are detected when you finish a workout with completed sets of this exercise.</p>
                )}
                {RECORD_ROWS.map((row) => {
                  const best = bestRecord(row.type);
                  return (
                    <div key={row.type} className="flex items-center justify-between p-3 bg-bg-tertiary/50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <row.icon className="w-5 h-5 text-text-muted" />
                        <span className="text-text-secondary">{row.label}</span>
                      </div>
                      <div className="text-right">
                        <p className="text-xl font-bold text-text-primary">{best ? best.value : '—'}</p>
                        <p className="text-xs text-text-muted">
                          {best ? `${row.unit} • ${new Date(best.date).toLocaleDateString()}` : row.unit}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
            <Card variant="hover">
              <CardHeader>
                <CardTitle className="text-lg">Progression</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {!progression || progression.recentSessions.length === 0 ? (
                  <div className="p-3 bg-bg-tertiary/50 rounded-lg">
                    <p className="text-text-secondary">No completed sessions with this exercise yet, so there is no progression data.</p>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-3 gap-3 text-center">
                      <div className="p-3 bg-bg-tertiary/50 rounded-lg">
                        <p className="text-xs text-text-muted">Last avg weight</p>
                        <p className="text-lg font-bold text-text-primary">{progression.currentWeight} kg</p>
                      </div>
                      <div className="p-3 bg-bg-tertiary/50 rounded-lg">
                        <p className="text-xs text-text-muted">Last avg reps</p>
                        <p className="text-lg font-bold text-text-primary">{progression.currentReps}</p>
                      </div>
                      <div className="p-3 bg-bg-tertiary/50 rounded-lg">
                        <p className="text-xs text-text-muted">Trend</p>
                        <p className="text-lg font-bold text-text-primary capitalize">{progression.trend}</p>
                      </div>
                    </div>
                    <div className="p-3 bg-bg-tertiary/50 rounded-lg">
                      <p className="text-sm font-medium text-text-primary">
                        Next: {progression.recommendation.recommendedSets} × {progression.recommendation.recommendedReps} @ {progression.recommendation.recommendedWeight} kg
                        <span className="ml-2 text-xs text-text-muted capitalize">({progression.recommendation.action.replace(/_/g, ' ')})</span>
                      </p>
                      <p className="text-sm text-text-secondary mt-1">{progression.recommendation.reason}</p>
                      <p className="text-xs text-text-muted mt-1">Target range {progression.targetRepMin}–{progression.targetRepMax} reps</p>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
          )
        )}
      </motion.div>

      {showEditModal && (
        <ExerciseFormModal
          title="Edit Exercise"
          submitLabel="Save Changes"
          initial={{
            name: exercise.name,
            category: exercise.category.toLowerCase(),
            muscleGroup: muscles,
            equipment: exercise.equipment,
            instructions: exercise.instructions,
            videoUrl: exercise.videoUrl,
          }}
          onClose={() => setShowEditModal(false)}
          onSubmit={async (values) => {
            await readJson(await fetch(`/api/exercises/${exercise.id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(values),
            }));
            setShowEditModal(false);
            await fetchExercise();
          }}
        />
      )}
    </div>
  );
}