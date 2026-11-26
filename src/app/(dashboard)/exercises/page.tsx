'use client';

import { motion } from 'framer-motion';
import { Dumbbell, Plus, Search, Filter, ChevronDown, Zap, Target, BarChart2, ChevronRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { Button } from '@/components/ui';
import { Badge } from '@/components/ui';
import { Input } from '@/components/ui';
import { cn } from '@/lib/utils';

const categories = ['All', 'Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core', 'Cardio'];

const exercises = [
  { name: 'Bench Press', category: 'Chest', muscle: ['Chest', 'Triceps', 'Front Delts'], equipment: 'Barbell', sets: 4, reps: '6-10', isCustom: false },
  { name: 'Incline Dumbbell Press', category: 'Chest', muscle: ['Upper Chest', 'Triceps', 'Front Delts'], equipment: 'Dumbbell', sets: 3, reps: '8-12', isCustom: false },
  { name: 'Dips', category: 'Chest', muscle: ['Chest', 'Triceps', 'Front Delts'], equipment: 'Bodyweight', sets: 3, reps: '8-15', isCustom: false },
  { name: 'Cable Flyes', category: 'Chest', muscle: ['Chest'], equipment: 'Cable', sets: 3, reps: '12-15', isCustom: false },
  { name: 'Deadlift', category: 'Back', muscle: ['Lower Back', 'Glutes', 'Hamstrings', 'Traps', 'Lats'], equipment: 'Barbell', sets: 3, reps: '5-8', isCustom: false },
  { name: 'Pull-Ups', category: 'Back', muscle: ['Lats', 'Biceps', 'Rear Delts'], equipment: 'Bodyweight', sets: 4, reps: '6-10', isCustom: false },
  { name: 'Barbell Row', category: 'Back', muscle: ['Lats', 'Rhomboids', 'Rear Delts', 'Biceps'], equipment: 'Barbell', sets: 4, reps: '8-10', isCustom: false },
  { name: 'Lat Pulldown', category: 'Back', muscle: ['Lats', 'Biceps', 'Rear Delts'], equipment: 'Machine', sets: 3, reps: '10-12', isCustom: false },
  { name: 'Face Pulls', category: 'Back', muscle: ['Rear Delts', 'Traps', 'Rotator Cuff'], equipment: 'Cable', sets: 3, reps: '15-20', isCustom: false },
  { name: 'Back Squat', category: 'Legs', muscle: ['Quads', 'Glutes', 'Hamstrings', 'Core'], equipment: 'Barbell', sets: 5, reps: '5-8', isCustom: false },
  { name: 'Romanian Deadlift', category: 'Legs', muscle: ['Hamstrings', 'Glutes', 'Lower Back'], equipment: 'Barbell', sets: 4, reps: '8-10', isCustom: false },
  { name: 'Leg Press', category: 'Legs', muscle: ['Quads', 'Glutes', 'Hamstrings'], equipment: 'Machine', sets: 3, reps: '10-12', isCustom: false },
  { name: 'Walking Lunges', category: 'Legs', muscle: ['Quads', 'Glutes', 'Hamstrings', 'Core'], equipment: 'Dumbbell', sets: 3, reps: '12/leg', isCustom: false },
  { name: 'Leg Curls', category: 'Legs', muscle: ['Hamstrings'], equipment: 'Machine', sets: 4, reps: '12-15', isCustom: false },
  { name: 'Overhead Press', category: 'Shoulders', muscle: ['Front Delts', 'Side Delts', 'Triceps', 'Core'], equipment: 'Barbell', sets: 3, reps: '6-8', isCustom: false },
  { name: 'Lateral Raises', category: 'Shoulders', muscle: ['Side Delts'], equipment: 'Dumbbell', sets: 4, reps: '12-15', isCustom: false },
  { name: 'Rear Delt Flyes', category: 'Shoulders', muscle: ['Rear Delts', 'Traps'], equipment: 'Dumbbell', sets: 3, reps: '15-20', isCustom: false },
  { name: 'Arnold Press', category: 'Shoulders', muscle: ['Front Delts', 'Side Delts', 'Triceps'], equipment: 'Dumbbell', sets: 3, reps: '8-10', isCustom: false },
  { name: 'Barbell Curl', category: 'Arms', muscle: ['Biceps'], equipment: 'Barbell', sets: 3, reps: '8-10', isCustom: false },
  { name: 'Hammer Curls', category: 'Arms', muscle: ['Biceps', 'Brachialis', 'Forearms'], equipment: 'Dumbbell', sets: 3, reps: '10-12', isCustom: false },
  { name: 'Tricep Pushdowns', category: 'Arms', muscle: ['Triceps'], equipment: 'Cable', sets: 3, reps: '10-12', isCustom: false },
  { name: 'Overhead Tricep Extension', category: 'Arms', muscle: ['Triceps'], equipment: 'Dumbbell', sets: 3, reps: '12-15', isCustom: false },
  { name: 'Plank', category: 'Core', muscle: ['Abs', 'Obliques', 'Lower Back'], equipment: 'Bodyweight', sets: 3, reps: '45-60s', isCustom: false },
  { name: 'Hanging Leg Raises', category: 'Core', muscle: ['Lower Abs', 'Hip Flexors'], equipment: 'Bodyweight', sets: 3, reps: '10-15', isCustom: false },
  { name: 'Russian Twists', category: 'Core', muscle: ['Obliques', 'Abs'], equipment: 'Bodyweight', sets: 3, reps: '20-30', isCustom: false },
  { name: 'Ab Wheel Rollout', category: 'Core', muscle: ['Abs', 'Lower Back', 'Shoulders'], equipment: 'Bodyweight', sets: 3, reps: '8-12', isCustom: false },
  { name: 'Running', category: 'Cardio', muscle: ['Legs', 'Heart'], equipment: 'Bodyweight', sets: 1, reps: '20-60 min', isCustom: false },
  { name: 'Cycling', category: 'Cardio', muscle: ['Legs', 'Heart'], equipment: 'Machine', sets: 1, reps: '30-60 min', isCustom: false },
  { name: 'Rowing', category: 'Cardio', muscle: ['Full Body', 'Heart'], equipment: 'Machine', sets: 1, reps: '20-30 min', isCustom: false },
];

const categoryColors: Record<string, string> = {
  Chest: 'red',
  Back: 'blue',
  Legs: 'green',
  Shoulders: 'orange',
  Arms: 'purple',
  Core: 'orange',
  Cardio: 'blue',
};

export default function ExercisesPage() {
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
          <h1 className="text-3xl md:text-4xl font-bold text-text-primary">Exercises</h1>
          <p className="mt-1 text-text-secondary">Browse and manage your exercise library</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="secondary" size="lg">
            <Plus className="w-5 h-5" />
            <span>Add Exercise</span>
          </Button>
        </div>
      </motion.div>

      {/* Category Filter */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4"
      >
        {categories.map((category) => (
          <Button
            key={category}
            variant="ghost"
            size="sm"
            className="whitespace-nowrap"
          >
            {category}
          </Button>
        ))}
      </motion.div>

      {/* Search and Filters */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="flex flex-col sm:flex-row gap-4"
      >
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
          <Input
            placeholder="Search exercises..."
            className="pl-10"
          />
        </div>
        <Button variant="secondary" size="sm">
          <Filter className="w-4 h-4 mr-1" />
          Filters
          <ChevronDown className="w-4 h-4 ml-1" />
        </Button>
      </motion.div>

      {/* Stats */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {[
          { label: 'Total Exercises', value: '30', icon: Dumbbell, color: 'green' },
          { label: 'Chest', value: '4', icon: Target, color: 'red' },
          { label: 'Back', value: '5', icon: Target, color: 'blue' },
          { label: 'Legs', value: '5', icon: Target, color: 'green' },
        ].map((stat, index) => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.2 + index * 0.05 }}>
            <Card variant="hover">
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-text-secondary">{stat.label}</p>
                    <p className="mt-1 text-2xl font-bold text-text-primary">{stat.value}</p>
                  </div>
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: `var(--color-accent-${stat.color}-bg)` }}>
                    <stat.icon className="w-6 h-6" style={{ color: `var(--color-accent-${stat.color})` }} />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      {/* Exercise List */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
        className="space-y-3"
      >
        {exercises.map((exercise, index) => (
          <motion.div
            key={exercise.name}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.3 + index * 0.02 }}
          >
            <Card variant="hover" className="p-0 overflow-hidden">
              <div className="flex flex-col md:flex-row p-4 md:p-5 gap-4">
                <div className={cn(
                  'w-14 h-14 rounded-xl flex items-center justify-center flex-shrink-0',
                  `bg-accent-${categoryColors[exercise.category]}-bg`
                )}>
                  <Dumbbell className={cn('w-7 h-7', `text-accent-${categoryColors[exercise.category]}`)} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-text-primary">{exercise.name}</h3>
                        {exercise.isCustom && <Badge variant="purple" size="xs">Custom</Badge>}
                      </div>
                      <p className="mt-1 text-sm text-text-secondary">
                        {exercise.category} • {exercise.equipment} • {exercise.sets} sets × {exercise.reps}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {exercise.muscle.map((m) => (
                          <Badge key={m} variant="gray" size="xs">{m}</Badge>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="ghost" size="sm" className="hidden md:flex">
                        <BarChart2 className="w-4 h-4 mr-1" />
                        History
                      </Button>
                      <Button variant="secondary" size="sm">
                        <Plus className="w-4 h-4 mr-1" />
                        Add to Workout
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      {/* Pending Features */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4 }}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
      >
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.4 }}
        >
          <Card variant="hover" className="border-border-secondary/50">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-bg-tertiary flex items-center justify-center">
                  <Zap className="w-5 h-5 text-text-muted" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-text-primary">Exercise History</h3>
                  <p className="text-sm text-text-muted">Track sets, reps, weight over time</p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="flex items-center justify-between">
              <span className="text-text-secondary">Coming in Phase 3</span>
              <Badge variant="gray" size="sm">Pending</Badge>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.45 }}
        >
          <Card variant="hover" className="border-border-secondary/50">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-bg-tertiary flex items-center justify-center">
                  <Target className="w-5 h-5 text-text-muted" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-text-primary">PR Tracker</h3>
                  <p className="text-sm text-text-muted">Personal records per exercise</p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="flex items-center justify-between">
              <span className="text-text-secondary">Coming in Phase 3</span>
              <Badge variant="gray" size="sm">Pending</Badge>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.5 }}
        >
          <Card variant="hover" className="border-border-secondary/50">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-bg-tertiary flex items-center justify-center">
                  <BarChart2 className="w-5 h-5 text-text-muted" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-text-primary">Volume Analytics</h3>
                  <p className="text-sm text-text-muted">Weekly/monthly volume per muscle group</p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="flex items-center justify-between">
              <span className="text-text-secondary">Coming in Phase 3</span>
              <Badge variant="gray" size="sm">Pending</Badge>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>
    </div>
  );
}