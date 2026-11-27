'use client';

import { useState, useEffect, Suspense } from 'react';
import { motion } from 'framer-motion';
import {
  Dumbbell, ArrowLeft, Star, StarOff, Target, Zap, RotateCcw,
  ChevronDown, ChevronUp, Play, Pause, Volume2, VolumeX, Share2,
  Download, Edit, Trash2, Clock, Flame, Activity, BarChart2
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { Button } from '@/components/ui';
import { Badge } from '@/components/ui';
import { Input } from '@/components/ui';
import { cn } from '@/lib/utils';
import { notFound } from 'next/navigation';
import { Exercise3DViewer } from '@/components/exercise/Exercise3DViewer';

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
  date: string;
  sets: Array<{
    setNumber: number;
    weight: number;
    reps: number;
    rir: number | null;
    rpe: number | null;
    isWarmup: boolean;
  }>;
  volume: number;
}

const categoryColors: Record<string, string> = {
  Chest: 'red',
  Back: 'blue',
  Legs: 'green',
  Shoulders: 'orange',
  Arms: 'purple',
  Core: 'orange',
  Cardio: 'blue',
};

const muscleGroupMap: Record<string, string[]> = {
  Chest: ['Chest', 'Triceps', 'Front Delts'],
  Back: ['Lats', 'Rhomboids', 'Rear Delts', 'Biceps'],
  Legs: ['Quads', 'Glutes', 'Hamstrings', 'Core'],
  Shoulders: ['Front Delts', 'Side Delts', 'Rear Delts', 'Traps'],
  Arms: ['Biceps', 'Triceps', 'Forearms'],
  Core: ['Abs', 'Obliques', 'Lower Back'],
  Cardio: ['Legs', 'Heart'],
};

function getMuscles(category: string, muscleGroup: string): string[] {
  try {
    return JSON.parse(muscleGroup);
  } catch {
    return muscleGroupMap[category] || [category];
  }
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

// History Chart Placeholder
function HistoryChart({ history }: { history: ExerciseHistory[] }) {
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
          {history.slice(0, 10).map((session, i) => (
            <motion.div
              key={session.date}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="p-3 bg-bg-tertiary/50 rounded-lg"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-text-primary">{new Date(session.date).toLocaleDateString()}</span>
                <Badge variant="green" size="xs">{session.volume.toFixed(0)} kg volume</Badge>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-text-secondary">
                <div>
                  <span className="text-text-muted">Sets:</span>
                  <span className="ml-1">{session.sets.length}</span>
                </div>
                <div>
                  <span className="text-text-muted">Max Weight:</span>
                  <span className="ml-1">{Math.max(...session.sets.map(s => s.weight)).toFixed(1)} kg</span>
                </div>
                <div>
                  <span className="text-text-muted">Max Reps:</span>
                  <span className="ml-1">{Math.max(...session.sets.map(s => s.reps))}</span>
                </div>
                <div>
                  <span className="text-text-muted">Avg RPE:</span>
                  <span className="ml-1">
                    {session.sets.filter(s => s.rpe).reduce((a, b) => a + (b.rpe || 0), 0) /
                     Math.max(1, session.sets.filter(s => s.rpe).length) || '—'}
                  </span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export default function ExerciseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [history, setHistory] = useState<ExerciseHistory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'history' | 'progress'>('overview');
  const [showEditModal, setShowEditModal] = useState(false);

  useEffect(() => {
    fetchExercise();
  }, []);

  const fetchExercise = async () => {
    try {
      const resolvedParams = await params;
      const res = await fetch(`/api/exercises/${resolvedParams.id}`);
      if (res.ok) {
        const data = await res.json();
        setExercise(data);
      } else if (res.status === 404) {
        notFound();
      }
    } catch (error) {
      console.error('Failed to fetch exercise:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchHistory = async () => {
    try {
      const resolvedParams = await params;
      const res = await fetch(`/api/exercises/${resolvedParams.id}/history`);
      if (res.ok) {
        const data = await res.json();
        setHistory(data);
      }
    } catch (error) {
      console.error('Failed to fetch history:', error);
    }
  };

  useEffect(() => {
    if (activeTab === 'history') fetchHistory();
  }, [activeTab]);

  const toggleFavorite = async () => {
    if (!exercise) return;
    const config = exercise.exerciseConfigs?.[0];
    const currentlyFavorite = config?.isFavorite || false;
    try {
      const res = await fetch('/api/exercise-configs/favorite', {
        method: currentlyFavorite ? 'DELETE' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ exerciseId: exercise.id }),
      });
      if (res.ok && config) {
        setExercise(prev => prev ? {
          ...prev,
          exerciseConfigs: [{ ...config, isFavorite: !currentlyFavorite }]
        } : null);
      }
    } catch (error) {
      console.error('Failed to toggle favorite:', error);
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

  if (!exercise) return notFound();

  const muscles = getMuscles(exercise.category, exercise.muscleGroup);
  const config = exercise.exerciseConfigs?.[0];
  const isFavorite = config?.isFavorite || false;

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4"
      >
        <div className="flex items-start gap-4">
          <Button variant="ghost" size="icon" onClick={() => window.history.back()}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <div className={cn(
                'w-14 h-14 rounded-xl flex items-center justify-center',
                `bg-accent-${categoryColors[exercise.category]}-bg`
              )}>
                <Dumbbell className={cn('w-7 h-7', `text-accent-${categoryColors[exercise.category]}`)} />
              </div>
              <div>
                <h1 className="text-2xl md:text-3xl font-bold text-text-primary">{exercise.name}</h1>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant={categoryColors[exercise.category] as any} size="sm">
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
          <Button variant="ghost" size="icon">
            <Share2 className="w-5 h-5" />
          </Button>
          {exercise.isCustom && (
            <>
              <Button variant="ghost" size="icon">
                <Edit className="w-5 h-5" />
              </Button>
              <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-400">
                <Trash2 className="w-5 h-5" />
              </Button>
            </>
          )}
        </div>
      </motion.div>

      {/* 3D Viewer */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Exercise3DViewer
          exerciseName={exercise.name}
          category={exercise.category}
          primaryMuscles={muscles}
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
                        `border-accent-${categoryColors[exercise.category]}/30 bg-accent-${categoryColors[exercise.category]}-bg text-accent-${categoryColors[exercise.category]}`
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
          <Suspense fallback={<div className="animate-pulse h-64 bg-bg-tertiary rounded-xl" />}>
            <HistoryChart history={history} />
          </Suspense>
        )}

        {activeTab === 'progress' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card variant="hover">
              <CardHeader>
                <CardTitle className="text-lg">Personal Records</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {[
                  { label: 'Max Weight', value: '—', unit: 'kg', icon: Dumbbell },
                  { label: 'Max Reps', value: '—', unit: 'reps', icon: RotateCcw },
                  { label: 'Max Volume', value: '—', unit: 'kg', icon: Target },
                  { label: 'Best RPE', value: '—', unit: '', icon: Zap },
                ].map((pr) => (
                  <div key={pr.label} className="flex items-center justify-between p-3 bg-bg-tertiary/50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <pr.icon className="w-5 h-5 text-text-muted" />
                      <span className="text-text-secondary">{pr.label}</span>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-bold text-text-primary">{pr.value}</p>
                      <p className="text-xs text-text-muted">{pr.unit}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
            <Card variant="hover">
              <CardHeader>
                <CardTitle className="text-lg">Progression</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-3 bg-bg-tertiary/50 rounded-lg">
                  <p className="text-text-secondary">Complete more workouts to unlock progression tracking</p>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </motion.div>
    </div>
  );
}