'use client';

import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus, Minus, GripVertical, Search, ChevronDown, X, Save, Copy,
  Dumbbell, GitBranch, Layout, Grid, Zap
} from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui';
import { Button } from '@/components/ui';
import { Input } from '@/components/ui';
import { Badge } from '@/components/ui';
import { cn } from '@/lib/utils';

interface Exercise {
  id: string;
  name: string;
  category: string;
  muscleGroup: string;
  equipment: string | null;
  exerciseConfigs?: Array<{
    defaultSets: number;
    defaultReps: string;
    defaultRest: number;
    defaultRPE: number;
    defaultWeight: number | null;
    isFavorite: boolean;
  }>;
}

interface RoutineExercise {
  id?: string;
  exerciseId: string;
  exercise?: Exercise;
  order: number;
  sets: number;
  reps: string;
  restTime: number;
  rpe: number;
  notes: string;
}

interface WorkoutRoutineBuilderProps {
  routine?: {
    id: string;
    name: string;
    description: string;
    type: string;
    isTemplate: boolean;
    exercises: RoutineExercise[];
  };
  onSave: (data: {
    name: string;
    description: string;
    type: string;
    isTemplate: boolean;
    exercises: Omit<RoutineExercise, 'id' | 'exercise'>[];
  }) => Promise<void>;
  onCancel: () => void;
  availableExercises: Exercise[];
}

const ROUTINE_TEMPLATES = [
  {
    id: 'ppl',
    name: 'Push/Pull/Legs',
    description: 'Classic 6-day split: Push, Pull, Legs x2',
    type: 'push_pull_legs',
    icon: GitBranch,
    color: 'blue',
    days: [
      { name: 'Push A', focus: 'Chest, Shoulders, Triceps' },
      { name: 'Pull A', focus: 'Back, Biceps, Rear Delts' },
      { name: 'Legs A', focus: 'Quads, Hamstrings, Glutes, Calves' },
      { name: 'Push B', focus: 'Chest, Shoulders, Triceps (Volume)' },
      { name: 'Pull B', focus: 'Back, Biceps, Rear Delts (Volume)' },
      { name: 'Legs B', focus: 'Legs (Hypertrophy Focus)' },
    ],
  },
  {
    id: 'ul',
    name: 'Upper/Lower',
    description: '4-day split: Upper, Lower, Rest, Upper, Lower',
    type: 'upper_lower',
    icon: Layout,
    color: 'green',
    days: [
      { name: 'Upper A', focus: 'Chest, Back, Shoulders, Arms' },
      { name: 'Lower A', focus: 'Squat, Hinge, Lunge, Calves' },
      { name: 'Upper B', focus: 'Chest, Back, Shoulders, Arms (Volume)' },
      { name: 'Lower B', focus: 'Legs (Hypertrophy/Accessory)' },
    ],
  },
  {
    id: 'fullbody',
    name: 'Full Body',
    description: '3-day full body: A, B, A alternating',
    type: 'full_body',
    icon: Grid,
    color: 'orange',
    days: [
      { name: 'Full Body A', focus: 'Squat, Bench, Row, OHP, Deadlift' },
      { name: 'Full Body B', focus: 'Lunge, Incline, Pull-up, Dip, RDL' },
      { name: 'Full Body A', focus: 'Squat, Bench, Row, OHP, Deadlift' },
    ],
  },
];

export function WorkoutRoutineBuilder({
  routine,
  onSave,
  onCancel,
  availableExercises,
}: WorkoutRoutineBuilderProps) {
  const [name, setName] = useState(routine?.name ?? '');
  const [description, setDescription] = useState(routine?.description ?? '');
  const [type, setType] = useState(routine?.type ?? 'custom');
  const [isTemplate, setIsTemplate] = useState(routine?.isTemplate ?? false);
  const [exercises, setExercises] = useState<RoutineExercise[]>(
    routine?.exercises ?? []
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showExerciseSelector, setShowExerciseSelector] = useState(false);
  const [editingExerciseId, setEditingExerciseId] = useState<string | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);

  const categories = ['all', 'chest', 'back', 'legs', 'shoulders', 'arms', 'core', 'cardio'];

  const filteredExercises = availableExercises.filter((ex) => {
    const matchesSearch = ex.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || ex.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const addExercise = useCallback((exercise: Exercise) => {
    const config = exercise.exerciseConfigs?.[0];
    const newExercise: RoutineExercise = {
      exerciseId: exercise.id,
      exercise,
      order: exercises.length + 1,
      sets: config?.defaultSets ?? 3,
      reps: config?.defaultReps ?? '8-12',
      restTime: config?.defaultRest ?? 90,
      rpe: config?.defaultRPE ?? 8,
      notes: '',
    };
    setExercises((prev) => [...prev, newExercise]);
    setShowExerciseSelector(false);
    setSearchQuery('');
  }, [exercises.length]);

  const updateExercise = useCallback((id: string, updates: Partial<RoutineExercise>) => {
    setExercises((prev) =>
      prev.map((ex) => (ex.id === id || ex.exerciseId === id ? { ...ex, ...updates } : ex))
    );
  }, []);

  const removeExercise = useCallback((id: string) => {
    setExercises((prev) =>
      prev.filter((ex) => ex.id !== id && ex.exerciseId !== id).map((ex, index) => ({
        ...ex,
        order: index + 1,
      }))
    );
  }, []);

  const reorderExercises = useCallback((fromIndex: number, toIndex: number) => {
    setExercises((prev) => {
      const newExercises = [...prev];
      const [removed] = newExercises.splice(fromIndex, 1);
      newExercises.splice(toIndex, 0, removed);
      return newExercises.map((ex, index) => ({ ...ex, order: index + 1 }));
    });
  }, []);

  const duplicateExercise = useCallback((id: string) => {
    setExercises((prev) => {
      const ex = prev.find((e) => e.id === id || e.exerciseId === id);
      if (!ex) return prev;
      const newEx: RoutineExercise = {
        ...ex,
        id: undefined,
        order: prev.length + 1,
      };
      return [...prev, newEx];
    });
  }, []);

  const handleSave = async () => {
    await onSave({
      name,
      description,
      type,
      isTemplate,
      exercises: exercises.map((ex) => ({
        exerciseId: ex.exerciseId,
        order: ex.order,
        sets: ex.sets,
        reps: ex.reps,
        restTime: ex.restTime,
        rpe: ex.rpe,
        notes: ex.notes,
      })),
    });
  };

  const handleTemplateSelect = (templateId: string) => {
    setSelectedTemplate(templateId);
    // In a real app, this would populate exercises from the template
    // For now, just show the template info
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-bg-primary">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-bg-primary/95 backdrop-blur-sm border-b border-border-primary p-4">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-text-primary">{routine ? 'Edit Routine' : 'Create Routine'}</h1>
            <p className="text-sm text-text-muted">Build your workout routine with exercises, sets, and reps</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" onClick={onCancel} size="lg">
              <X className="w-5 h-5" />
            </Button>
            <Button variant="secondary" onClick={handleSave} size="lg" disabled={exercises.length === 0 || !name.trim()}>
              <Save className="w-5 h-5 mr-2" />
              {routine ? 'Save Changes' : 'Create Routine'}
            </Button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 max-w-4xl mx-auto w-full">
        {/* Routine Info */}
        <Card variant="default" className="mb-6">
          <CardHeader>
            <h2 className="text-lg font-bold text-text-primary">Routine Details</h2>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Name</label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Push Day - Strength"
                className="w-full"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Description (optional)</label>
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Notes about this routine..."
                className="w-full"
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
          </CardContent>
        </Card>

        {/* Template Quick Start */}
        {!routine && (
          <Card variant="default" className="mb-6">
            <CardHeader>
              <h2 className="text-lg font-bold text-text-primary">Quick Start Templates</h2>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {ROUTINE_TEMPLATES.map((template) => (
                  <motion.button
                    key={template.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    onClick={() => handleTemplateSelect(template.id)}
                    className={cn(
                      'p-4 rounded-xl border-2 transition-all text-left',
                      selectedTemplate === template.id
                        ? 'border-accent-blue bg-accent-blue-bg/20'
                        : 'border-border-primary hover:border-accent-blue/50'
                    )}
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', `bg-accent-${template.color}-bg/30`)}>
                        <template.icon className={cn('w-5 h-5', `text-accent-${template.color}`)} />
                      </div>
                      <div>
                        <p className="font-bold text-text-primary">{template.name}</p>
                        <p className="text-xs text-text-muted">{template.type.replace('_', '/').toUpperCase()}</p>
                      </div>
                    </div>
                    <p className="text-sm text-text-secondary">{template.description}</p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {template.days.slice(0, 3).map((day, i) => (
                        <Badge key={i} variant="gray" size="xs">{day.name}</Badge>
                      ))}
                      {template.days.length > 3 && (
                        <Badge variant="gray" size="xs">+{template.days.length - 3} more</Badge>
                      )}
                    </div>
                  </motion.button>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Exercise List */}
        <Card variant="default">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <h2 className="text-lg font-bold text-text-primary">
              Exercises ({exercises.length})
            </h2>
            <Button variant="secondary" onClick={() => setShowExerciseSelector(true)} size="sm">
              <Plus className="w-4 h-4 mr-1" />
              Add Exercise
            </Button>
          </CardHeader>
          <CardContent>
            {exercises.length === 0 ? (
              <div className="text-center py-12">
                <Dumbbell className="w-12 h-12 text-text-muted mx-auto mb-4" />
                <p className="text-text-secondary mb-2">No exercises added yet</p>
                <p className="text-sm text-text-muted mb-4">Click "Add Exercise" to start building your routine</p>
                <Button variant="secondary" onClick={() => setShowExerciseSelector(true)}>
                  <Plus className="w-4 h-4 mr-1" />
                  Add First Exercise
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <AnimatePresence>
                  {exercises.map((exercise, index) => (
                    <motion.div
                      key={exercise.id ?? exercise.exerciseId}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ duration: 0.2 }}
                      className="group"
                    >
                      <WorkoutExerciseRow
                        exercise={exercise}
                        index={index}
                        onUpdate={(updates) => updateExercise(exercise.id ?? exercise.exerciseId, updates)}
                        onRemove={() => removeExercise(exercise.id ?? exercise.exerciseId)}
                        onDuplicate={() => duplicateExercise(exercise.id ?? exercise.exerciseId)}
                        onMoveUp={() => index > 0 && reorderExercises(index, index - 1)}
                        onMoveDown={() => index < exercises.length - 1 && reorderExercises(index, index + 1)}
                        isEditing={editingExerciseId === (exercise.id ?? exercise.exerciseId)}
                        onToggleEdit={() => setEditingExerciseId(
                          editingExerciseId === (exercise.id ?? exercise.exerciseId) ? null : (exercise.id ?? exercise.exerciseId)
                        )}
                      />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Exercise Selector Modal */}
      {showExerciseSelector && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setShowExerciseSelector(false)}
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
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search exercises..."
                  className="pl-10"
                />
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="px-3 py-2 bg-bg-tertiary border border-border-primary rounded-xl text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-accent-blue"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>{cat === 'all' ? 'All Categories' : cat.charAt(0).toUpperCase() + cat.slice(1)}</option>
                  ))}
                </select>
                <Button variant="ghost" onClick={() => setShowExerciseSelector(false)} size="icon">
                  <X className="w-5 h-5" />
                </Button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              {filteredExercises.length === 0 ? (
                <div className="text-center py-12">
                  <Search className="w-12 h-12 text-text-muted mx-auto mb-4" />
                  <p className="text-text-secondary">No exercises found</p>
                  <p className="text-sm text-text-muted">Try a different search or category</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredExercises.map((ex) => (
                    <motion.button
                      key={ex.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.15 }}
                      onClick={() => addExercise(ex)}
                      className="w-full p-3 rounded-xl border border-border-primary hover:border-accent-blue/50 hover:bg-accent-blue-bg/10 transition-all text-left flex items-center gap-3"
                    >
                      <div className="w-10 h-10 rounded-xl bg-bg-tertiary flex items-center justify-center flex-shrink-0">
                        <Dumbbell className="w-5 h-5 text-text-muted" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-text-primary truncate">{ex.name}</p>
                        <p className="text-xs text-text-muted capitalize">{ex.category} • {ex.equipment ?? 'bodyweight'}</p>
                      </div>
                      <Badge variant="gray" size="sm">{ex.exerciseConfigs?.[0]?.defaultSets ?? 3}×{ex.exerciseConfigs?.[0]?.defaultReps ?? '8-12'}</Badge>
                    </motion.button>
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

interface WorkoutExerciseRowProps {
  exercise: RoutineExercise;
  index: number;
  onUpdate: (updates: Partial<RoutineExercise>) => void;
  onRemove: () => void;
  onDuplicate: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  isEditing: boolean;
  onToggleEdit: () => void;
}

function WorkoutExerciseRow({
  exercise,
  index,
  onUpdate,
  onRemove,
  onDuplicate,
  onMoveUp,
  onMoveDown,
  isEditing,
  onToggleEdit,
}: WorkoutExerciseRowProps) {
  const ex = exercise.exercise;
  const config = ex?.exerciseConfigs?.[0];

  return (
    <div className="bg-bg-card border border-border-primary rounded-xl overflow-hidden">
      {/* Exercise Header */}
      <div className="p-4 flex items-center gap-3 border-b border-border-primary">
        <div className="w-8 h-8 rounded-lg bg-bg-tertiary flex items-center justify-center text-text-muted">
          {index + 1}
        </div>
        <GripVertical className="w-5 h-5 text-text-muted cursor-grab hover:text-text-primary" />
        <div className="flex-1 min-w-0">
          <p className="font-bold text-text-primary truncate">{ex?.name ?? 'Unknown Exercise'}</p>
          <p className="text-xs text-text-muted capitalize">{ex?.category ?? ''} • {ex?.equipment ?? 'bodyweight'}</p>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={onMoveUp} disabled={index === 0} className="opacity-50">
            <ChevronDown className="w-4 h-4 rotate-180" />
          </Button>
          <Button variant="ghost" size="icon" onClick={onMoveDown} disabled={index === 999} className="opacity-50">
            <ChevronDown className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={onToggleEdit}>
            {isEditing ? <X className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </Button>
          <Button variant="ghost" size="icon" onClick={onDuplicate}>
            <Copy className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={onRemove} className="text-accent-red hover:bg-accent-red-bg/10">
            <Minus className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Exercise Details - Expanded */}
      <AnimatePresence>
        {isEditing && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="p-4 space-y-4"
          >
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium text-text-muted mb-1">Sets</label>
                <Input
                  type="number"
                  value={exercise.sets}
                  onChange={(e) => onUpdate({ sets: parseInt(e.target.value) || 1 })}
                  min={1}
                  max={20}
                  className="text-center"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-text-muted mb-1">Reps</label>
                <Input
                  value={exercise.reps}
                  onChange={(e) => onUpdate({ reps: e.target.value })}
                  placeholder="8-12 or 5,5,5,5,5"
                  className="text-center"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-text-muted mb-1">Rest (sec)</label>
                <Input
                  type="number"
                  value={exercise.restTime}
                  onChange={(e) => onUpdate({ restTime: parseInt(e.target.value) || 60 })}
                  min={30}
                  max={300}
                  step={15}
                  className="text-center"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-text-muted mb-1">Target RPE</label>
                <Input
                  type="number"
                  value={exercise.rpe}
                  onChange={(e) => onUpdate({ rpe: parseFloat(e.target.value) || 8 })}
                  min={1}
                  max={10}
                  step={0.5}
                  className="text-center"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-text-muted mb-1">Notes</label>
              <Input
                value={exercise.notes}
                onChange={(e) => onUpdate({ notes: e.target.value })}
                placeholder="Exercise-specific cues, form notes..."
              />
            </div>
            {/* Quick Set Config */}
            <div className="flex flex-wrap gap-2 pt-2 border-t border-border-primary">
              <span className="text-xs text-text-muted self-center">Quick set configs:</span>
              {['3×8-12', '4×6-8', '5×5', '3×12-15', '4×8-10'].map((preset) => (
                <Button
                  key={preset}
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    const [sets, reps] = preset.split('×');
                    onUpdate({ sets: parseInt(sets), reps });
                  }}
                >
                  {preset}
                </Button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Summary Row when collapsed */}
      {!isEditing && (
        <div className="px-4 py-3 flex flex-wrap items-center gap-4 text-sm text-text-secondary">
          <span className="flex items-center gap-1">
            <Zap className="w-3.5 h-3.5" />
            {exercise.sets} sets
          </span>
          <span className="flex items-center gap-1">
            <Dumbbell className="w-3.5 h-3.5" />
            {exercise.reps} reps
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3.5 h-3.5 rounded-full bg-accent-blue/20 flex items-center justify-center">
              <span className="text-[10px] text-accent-blue">{exercise.restTime}s</span>
            </span>
            rest
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3.5 h-3.5 rounded-full bg-accent-orange/20 flex items-center justify-center">
              <span className="text-[10px] text-accent-orange">RPE {exercise.rpe}</span>
            </span>
          </span>
        </div>
      )}
    </div>
  );
}