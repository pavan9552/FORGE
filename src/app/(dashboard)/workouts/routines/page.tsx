'use client';

import { useState, useEffect, useCallback, type ComponentProps } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Plus, Dumbbell, GitBranch, Layout, Grid, Zap, Edit, Copy, Trash2, AlertCircle, type LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui';
import { Button } from '@/components/ui';
import { Badge } from '@/components/ui';
import { cn } from '@/lib/utils';
import { WorkoutRoutineBuilder } from '@/components/workout/WorkoutRoutineBuilder';

async function readJson(res: Response) {
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error || `Request failed (${res.status})`);
  return data;
}

interface Routine {
  id: string;
  name: string;
  description: string | null;
  type: string;
  isTemplate: boolean;
  createdAt: string;
  updatedAt: string;
  exercises: Array<{
    id: string;
    order: number;
    exerciseId: string;
    sets: number;
    reps: string;
    restTime: number;
    rpe: number | null;
    notes: string | null;
    exercise: {
      id: string;
      name: string;
      category: string;
      muscleGroup: string;
      equipment: string | null;
    };
  }>;
}

export default function RoutinesPage() {
  const router = useRouter();
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // null = closed; 'new' = create; otherwise the routine being edited.
  const [builder, setBuilder] = useState<'new' | Routine | null>(null);
  const [availableExercises, setAvailableExercises] = useState<ComponentProps<typeof WorkoutRoutineBuilder>['availableExercises']>([]);

  const loadRoutines = useCallback(async () => {
    try {
      setRoutines(await readJson(await fetch('/api/workout-routines')));
      setError(null);
    } catch (e) {
      setError(`Could not load routines: ${(e as Error).message}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRoutines();
  }, [loadRoutines]);

  const openBuilder = async (target: 'new' | Routine) => {
    if (availableExercises.length === 0) {
      try {
        setAvailableExercises(await readJson(await fetch('/api/exercises')));
      } catch (e) {
        setError(`Could not load exercises: ${(e as Error).message}`);
        return;
      }
    }
    setBuilder(target);
  };

  const handleDelete = async (routine: Routine) => {
    if (!confirm(`Delete routine "${routine.name}"? Past workouts keep their data but lose the link to this routine.`)) return;
    try {
      await readJson(await fetch(`/api/workout-routines/${routine.id}`, { method: 'DELETE' }));
      setRoutines(prev => prev.filter(r => r.id !== routine.id));
    } catch (e) {
      setError(`Could not delete routine: ${(e as Error).message}`);
    }
  };

  const handleDuplicate = async (routine: Routine) => {
    try {
      await readJson(await fetch(`/api/workout-routines/${routine.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: `${routine.name} (Copy)` }),
      }));
      loadRoutines();
    } catch (e) {
      setError(`Could not duplicate routine: ${(e as Error).message}`);
    }
  };

  const templates = routines.filter(r => r.isTemplate);
  const customRoutines = routines.filter(r => !r.isTemplate);

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h1 className="text-3xl md:text-4xl font-bold text-text-primary">Workout Routines</h1>
          <p className="mt-1 text-text-secondary">Create and manage your workout templates</p>
        </div>
        <Button variant="secondary" size="lg" onClick={() => openBuilder('new')}>
          <Plus className="w-5 h-5 mr-2" />
          New Routine
        </Button>
      </motion.div>

      {error && (
        <div role="alert" className="flex items-start gap-2 p-3 rounded-xl border border-accent-red/40 bg-accent-red-bg/20 text-sm text-accent-red">
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span className="flex-1">{error}</span>
          <button className="underline" onClick={() => setError(null)}>Dismiss</button>
        </div>
      )}

      {/* Templates Section */}
      {(templates.length > 0 || customRoutines.length === 0) && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <h2 className="text-xl font-bold text-text-primary mb-4 flex items-center gap-2">
            <GitBranch className="w-5 h-5 text-accent-blue" />
            Templates
          </h2>
          {templates.length === 0 ? (
            <Card variant="default" className="border-border-secondary/50">
              <CardContent className="py-12 text-center">
                <GitBranch className="w-12 h-12 text-text-muted mx-auto mb-4" />
                <p className="text-text-secondary mb-2">No templates yet</p>
                <p className="text-sm text-text-muted mb-4">Create a routine and mark it as a template to see it here</p>
                <Button variant="secondary" onClick={() => openBuilder('new')}>
                  <Plus className="w-4 h-4 mr-2" />
                  Create Template
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {templates.map((routine, index) => (
                <motion.div
                  key={routine.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: 0.1 + index * 0.05 }}
                >
                  <RoutineCard
                    routine={routine}
                    onEdit={() => openBuilder(routine)}
                    onDuplicate={() => handleDuplicate(routine)}
                    onDelete={() => handleDelete(routine)}
                    onStart={() => router.push(`/workouts/session/new?routineId=${routine.id}`)}
                  />
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      )}

      {/* Custom Routines Section */}
      {customRoutines.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <h2 className="text-xl font-bold text-text-primary mb-4 flex items-center gap-2">
            <Zap className="w-5 h-5 text-accent-purple" />
            Your Routines
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {customRoutines.map((routine, index) => (
              <motion.div
                key={routine.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.2 + index * 0.05 }}
              >
                <RoutineCard
                  routine={routine}
                  onEdit={() => openBuilder(routine)}
                  onDuplicate={() => handleDuplicate(routine)}
                  onDelete={() => handleDelete(routine)}
                  onStart={() => router.push(`/workouts/session/new?routineId=${routine.id}`)}
                />
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Empty State */}
      {routines.length === 0 && !loading && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="text-center py-16"
        >
          <Dumbbell className="w-16 h-16 text-text-muted mx-auto mb-6" />
          <h2 className="text-2xl font-bold text-text-primary mb-2">No Routines Yet</h2>
          <p className="text-text-secondary mb-6 max-w-md mx-auto">
            Create your first workout routine to track exercises, sets, and progress over time.
          </p>
          <Button variant="secondary" size="lg" onClick={() => openBuilder('new')}>
            <Plus className="w-5 h-5 mr-2" />
            Create Routine
          </Button>
        </motion.div>
      )}

      {/* Create / Edit Routine (full-screen builder) */}
      {builder && (
        <WorkoutRoutineBuilder
          key={builder === 'new' ? 'new' : builder.id}
          routine={builder === 'new' ? undefined : builder}
          availableExercises={availableExercises}
          onCancel={() => setBuilder(null)}
          onSave={async (data) => {
            const isNew = builder === 'new';
            await readJson(await fetch(isNew ? '/api/workout-routines' : `/api/workout-routines/${builder.id}`, {
              method: isNew ? 'POST' : 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(isNew ? { ...data, exercises: data.exercises.map(({ id: _id, ...ex }) => ex) } : data),
            }));
            setBuilder(null);
            loadRoutines();
          }}
        />
      )}
    </div>
  );
}

interface RoutineCardProps {
  routine: Routine;
  onEdit: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onStart: () => void;
}

function RoutineCard({ routine, onEdit, onDuplicate, onDelete, onStart }: RoutineCardProps) {
  const Icon = typeIcons[routine.type] || Zap;
  const color = typeColors[routine.type] || 'purple';
  const totalSets = routine.exercises.reduce((sum, ex) => sum + ex.sets, 0);
  const totalExercises = routine.exercises.length;

  return (
    <Card variant="hover" className="p-0 overflow-hidden h-full flex flex-col">
      <div className="p-5">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center', `bg-accent-${color}-bg/30`)}>
              <Icon className={cn('w-6 h-6', `text-accent-${color}`)} />
            </div>
            <div>
              <h3 className="font-bold text-text-primary">{routine.name}</h3>
              <p className="text-sm text-text-muted capitalize">{routine.type.replace('_', '/')}</p>
            </div>
          </div>
          {routine.isTemplate && (
            <Badge variant="blue" size="xs">Template</Badge>
          )}
        </div>

        {routine.description && (
          <p className="text-sm text-text-secondary mb-4 line-clamp-2">{routine.description}</p>
        )}

        <div className="flex items-center gap-4 text-sm text-text-muted mb-4">
          <span className="flex items-center gap-1">
            <Dumbbell className="w-4 h-4" />
            {totalExercises} exercises
          </span>
          <span className="flex items-center gap-1">
            <Zap className="w-4 h-4" />
            {totalSets} sets
          </span>
        </div>

        <div className="flex flex-wrap gap-2 mb-4">
          {routine.exercises.slice(0, 5).map((ex, i) => (
            <Badge key={i} variant="gray" size="xs" className="truncate max-w-[80px]">
              {ex.exercise.name}
            </Badge>
          ))}
          {routine.exercises.length > 5 && (
            <Badge variant="gray" size="xs">+{routine.exercises.length - 5} more</Badge>
          )}
        </div>
      </div>

      <div className="border-t border-border-primary p-4 flex items-center gap-2">
        <Button variant="secondary" className="flex-1" onClick={onStart}>
          <Zap className="w-4 h-4 mr-2" />
          Start Workout
        </Button>
        <Button variant="ghost" size="icon" onClick={onEdit}><Edit className="w-4 h-4" /></Button>
        <Button variant="ghost" size="icon" onClick={onDuplicate}><Copy className="w-4 h-4" /></Button>
        <Button variant="ghost" size="icon" onClick={onDelete} className="text-accent-red"><Trash2 className="w-4 h-4" /></Button>
      </div>
    </Card>
  );
}

const typeIcons: Record<string, LucideIcon> = {
  push_pull_legs: GitBranch,
  upper_lower: Layout,
  full_body: Grid,
  custom: Zap,
};

const typeColors: Record<string, string> = {
  push_pull_legs: 'blue',
  upper_lower: 'green',
  full_body: 'orange',
  custom: 'purple',
};
