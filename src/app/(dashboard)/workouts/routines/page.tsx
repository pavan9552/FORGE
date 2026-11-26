'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Plus, Dumbbell, GitBranch, Layout, Grid, Zap, Edit, Copy, Trash2, ChevronRight } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui';
import { Button } from '@/components/ui';
import { Badge } from '@/components/ui';
import { cn } from '@/lib/utils';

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
    sets: number;
    reps: string;
    restTime: number;
    rpe: number | null;
    exercise: {
      id: string;
      name: string;
      category: string;
    };
  }>;
}

export default function RoutinesPage() {
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);

  useEffect(() => {
    loadRoutines();
  }, []);

  const loadRoutines = async () => {
    try {
      const res = await fetch('/api/workout-routines');
      const data = await res.json();
      setRoutines(data);
    } catch (error) {
      console.error('Failed to load routines:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this routine?')) return;
    try {
      await fetch(`/api/workout-routines/${id}`, { method: 'DELETE' });
      setRoutines(prev => prev.filter(r => r.id !== id));
    } catch (error) {
      console.error('Failed to delete routine:', error);
    }
  };

  const handleDuplicate = async (routine: Routine) => {
    try {
      const res = await fetch(`/api/workout-routines/${routine.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: `${routine.name} (Copy)` }),
      });
      if (res.ok) {
        loadRoutines();
      }
    } catch (error) {
      console.error('Failed to duplicate routine:', error);
    }
  };

  const templates = routines.filter(r => r.isTemplate);
  const customRoutines = routines.filter(r => !r.isTemplate);

  const typeIcons: Record<string, any> = {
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
        <Button variant="secondary" size="lg" onClick={() => setShowNew(true)}>
          <Plus className="w-5 h-5 mr-2" />
          New Routine
        </Button>
      </motion.div>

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
                <Button variant="secondary" onClick={() => setShowNew(true)}>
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
                    onEdit={() => setShowNew(true)}
                    onDuplicate={() => handleDuplicate(routine)}
                    onDelete={() => handleDelete(routine.id)}
                    onStart={() => window.location.href = `/workouts/session/new?routineId=${routine.id}`}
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
                  onEdit={() => setShowNew(true)}
                  onDuplicate={() => handleDuplicate(routine)}
                  onDelete={() => handleDelete(routine.id)}
                  onStart={() => window.location.href = `/workouts/session/new?routineId=${routine.id}`}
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
          <Button variant="secondary" size="lg" onClick={() => setShowNew(true)}>
            <Plus className="w-5 h-5 mr-2" />
            Create Routine
          </Button>
        </motion.div>
      )}

      {/* New Routine Modal */}
      {showNew && (
        <NewRoutineModal
          isOpen={showNew}
          onClose={() => setShowNew(false)}
          onSaved={() => {
            setShowNew(false);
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

const typeIcons: Record<string, any> = {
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

interface NewRoutineModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
}

function NewRoutineModal({ isOpen, onClose, onSaved }: NewRoutineModalProps) {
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
        className="bg-bg-primary border border-border-primary rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-bg-primary border-b border-border-primary p-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-text-primary">Create New Routine</h2>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </Button>
        </div>
        <div className="p-4 overflow-y-auto max-h-[calc(90vh-60px)]">
          <RoutineBuilderForm onSaved={onSaved} onCancel={onClose} />
        </div>
      </motion.div>
    </motion.div>
  );
}

function RoutineBuilderForm({ onSaved, onCancel }: { onSaved: () => void; onCancel: () => void }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState('custom');
  const [isTemplate, setIsTemplate] = useState(false);
  const [exercises, setExercises] = useState<Array<{
    exerciseId: string;
    order: number;
    sets: number;
    reps: string;
    restTime: number;
    rpe: number;
    notes: string;
  }>>([]);
  const [availableExercises, setAvailableExercises] = useState<any[]>([]);
  const [showSelector, setShowSelector] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadExercises();
  }, []);

  const loadExercises = async () => {
    try {
      const res = await fetch('/api/exercises/search?q=&limit=100');
      const data = await res.json();
      setAvailableExercises(data);
    } catch (error) {
      console.error('Failed to load exercises:', error);
    }
  };

  const handleSave = async () => {
    if (!name.trim() || exercises.length === 0) return;
    setSaving(true);
    try {
      const res = await fetch('/api/workout-routines', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          description,
          type,
          isTemplate,
          exercises: exercises.map((ex, i) => ({
            ...ex,
            order: i + 1,
          })),
        }),
      });
      if (res.ok) {
        onSaved();
      } else {
        alert('Failed to save routine');
      }
    } catch (error) {
      console.error('Error saving routine:', error);
      alert('Failed to save routine');
    } finally {
      setSaving(false);
    }
  };

  const filteredExercises = availableExercises.filter((ex) => {
    const matchesSearch = ex.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || ex.category === selectedCategory;
    const notAdded = !exercises.some(e => e.exerciseId === ex.id);
    return matchesSearch && matchesCategory && notAdded;
  });

  const categories = ['all', 'chest', 'back', 'legs', 'shoulders', 'arms', 'core', 'cardio'];

  return (
    <div className="space-y-6">
      {/* Routine Info */}
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Push Day - Strength"
            className="w-full px-3 py-2 bg-bg-tertiary border border-border-primary rounded-xl text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-blue"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-text-secondary mb-1">Description (optional)</label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Notes about this routine..."
            className="w-full px-3 py-2 bg-bg-tertiary border border-border-primary rounded-xl text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-blue"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">Type</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full px-3 py-2 bg-bg-tertiary border border-border-primary rounded-xl text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-blue"
            >
              <option value="push_pull_legs">Push/Pull/Legs</option>
              <option value="upper_lower">Upper/Lower</option>
              <option value="full_body">Full Body</option>
              <option value="custom">Custom</option>
            </select>
          </div>
          <div className="flex items-end">
            <label className="flex items-center gap-2 cursor-pointer w-full">
              <input
                type="checkbox"
                checked={isTemplate}
                onChange={(e) => setIsTemplate(e.target.checked)}
                className="w-4 h-4 rounded border-border-primary text-accent-blue focus:ring-accent-blue"
              />
              <span className="text-sm text-text-secondary">Save as template</span>
            </label>
          </div>
        </div>
      </div>

      {/* Exercise List */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-text-primary">Exercises ({exercises.length})</h3>
          <Button variant="secondary" size="sm" onClick={() => setShowSelector(true)}>
            <Plus className="w-4 h-4 mr-1" />
            Add Exercise
          </Button>
        </div>

        {exercises.length === 0 ? (
          <div className="text-center py-8 border-2 border-dashed border-border-primary rounded-xl">
            <Dumbbell className="w-10 h-10 text-text-muted mx-auto mb-2" />
            <p className="text-text-secondary">No exercises added</p>
            <p className="text-sm text-text-muted">Click "Add Exercise" to start building</p>
          </div>
        ) : (
          <div className="space-y-2">
            {exercises.map((exercise, index) => {
              const ex = availableExercises.find(e => e.id === exercise.exerciseId);
              return (
                <div
                  key={exercise.exerciseId}
                  className="flex items-center gap-3 p-3 bg-bg-card border border-border-primary rounded-xl"
                >
                  <span className="w-6 text-center text-text-muted">{index + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-text-primary truncate">{ex?.name ?? 'Unknown'}</p>
                    <p className="text-xs text-text-muted">{exercise.sets}×{exercise.reps} • {exercise.restTime}s rest • RPE {exercise.rpe}</p>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => setExercises(prev => prev.filter((_, i) => i !== index))} className="text-accent-red">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Save Button */}
      <Button
        variant="primary"
        className="w-full"
        onClick={handleSave}
        disabled={saving || !name.trim() || exercises.length === 0}
      >
        {saving ? 'Saving...' : 'Create Routine'}
      </Button>
      <Button variant="ghost" className="w-full" onClick={onCancel}>
        Cancel
      </Button>

      {/* Exercise Selector Modal */}
      {showSelector && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setShowSelector(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="bg-bg-primary border border-border-primary rounded-2xl max-w-2xl w-full max-h-[80vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 bg-bg-primary border-b border-border-primary p-4 flex flex-col sm:flex-row sm:items-center gap-4">
              <h2 className="text-xl font-bold text-text-primary">Select Exercise</h2>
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
                {categories.map((cat) => (
                  <option key={cat} value={cat}>{cat === 'all' ? 'All' : cat.charAt(0).toUpperCase() + cat.slice(1)}</option>
                ))}
              </select>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              {filteredExercises.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-text-secondary">No exercises found</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredExercises.map((ex) => (
                    <button
                      key={ex.id}
                      onClick={() => {
                        const config = ex.exerciseConfigs?.[0];
                        setExercises(prev => [...prev, {
                          exerciseId: ex.id,
                          order: prev.length + 1,
                          sets: config?.defaultSets ?? 3,
                          reps: config?.defaultReps ?? '8-12',
                          restTime: config?.defaultRest ?? 90,
                          rpe: config?.defaultRPE ?? 8,
                          notes: '',
                        }]);
                        setShowSelector(false);
                        setSearchQuery('');
                      }}
                      className="w-full p-3 rounded-xl border border-border-primary hover:border-accent-blue/50 hover:bg-accent-blue-bg/10 transition-all text-left flex items-center gap-3"
                    >
                      <div className="w-10 h-10 rounded-xl bg-bg-tertiary flex items-center justify-center flex-shrink-0">
                        <Dumbbell className="w-5 h-5 text-text-muted" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-text-primary">{ex.name}</p>
                        <p className="text-xs text-text-muted capitalize">{ex.category} • {ex.equipment ?? 'bodyweight'}</p>
                      </div>
                      <Plus className="w-5 h-5 text-accent-blue" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}

