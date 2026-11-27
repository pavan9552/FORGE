'use client';

import { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Dumbbell, Plus, Search, Filter, ChevronDown, Zap, Target, BarChart2, ChevronRight, ArrowUpDown, Star, StarOff } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { Button } from '@/components/ui';
import { Badge } from '@/components/ui';
import { Input } from '@/components/ui';
import { cn } from '@/lib/utils';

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
  _count?: {
    workoutRoutineExercises: number;
    workoutSessionExercises: number;
  };
  exerciseConfigs?: Array<{
    isFavorite: boolean;
    defaultSets: number;
    defaultReps: string;
    defaultRest: number;
    defaultRPE: number | null;
    defaultWeight: number | null;
  }>;
}

const categories = ['All', 'Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core', 'Cardio'];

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

export default function ExercisesPage() {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState<'name' | 'category' | 'popularity'>('name');
  const [showFilters, setShowFilters] = useState(false);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchExercises();
  }, []);

  const fetchExercises = async () => {
    try {
      const res = await fetch('/api/exercises');
      if (res.ok) {
        const data = await res.json();
        setExercises(data);
      }
    } catch (error) {
      console.error('Failed to fetch exercises:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleFavorite = async (exerciseId: string, currentlyFavorite: boolean) => {
    try {
      const res = await fetch('/api/food-favorites', {
        method: currentlyFavorite ? 'DELETE' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ exerciseId }),
      });
      if (res.ok) {
        setFavorites(prev => {
          const next = new Set(prev);
          if (currentlyFavorite) next.delete(exerciseId);
          else next.add(exerciseId);
          return next;
        });
      }
    } catch (error) {
      console.error('Failed to toggle favorite:', error);
    }
  };

  const filteredExercises = useMemo(() => {
    return exercises
      .filter(ex => {
        if (selectedCategory !== 'All' && ex.category !== selectedCategory) return false;
        if (searchQuery && !ex.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        if (sortBy === 'category') return a.category.localeCompare(b.category);
        if (sortBy === 'popularity') {
          const aCount = (a._count?.workoutSessionExercises || 0) + (a._count?.workoutRoutineExercises || 0);
          const bCount = (b._count?.workoutSessionExercises || 0) + (b._count?.workoutRoutineExercises || 0);
          return bCount - aCount;
        }
        return 0;
      });
  }, [exercises, searchQuery, selectedCategory, sortBy]);

  const stats = useMemo(() => {
    const total = exercises.length;
    const chest = exercises.filter(e => e.category === 'Chest').length;
    const back = exercises.filter(e => e.category === 'Back').length;
    const legs = exercises.filter(e => e.category === 'Legs').length;
    return [
      { label: 'Total Exercises', value: total.toString(), icon: Dumbbell, color: 'green' },
      { label: 'Chest', value: chest.toString(), icon: Target, color: 'red' },
      { label: 'Back', value: back.toString(), icon: Target, color: 'blue' },
      { label: 'Legs', value: legs.toString(), icon: Target, color: 'green' },
    ];
  }, [exercises]);

  if (isLoading) {
    return (
      <div className="p-4 md:p-6 lg:p-8 space-y-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-bg-tertiary rounded w-1/4"></div>
          <div className="h-10 bg-bg-tertiary rounded w-1/2"></div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1,2,3,4].map(i => <div key={i} className="h-24 bg-bg-tertiary rounded-xl"></div>)}
          </div>
          <div className="space-y-3">
            {[1,2,3,4,5].map(i => <div key={i} className="h-20 bg-bg-tertiary rounded-xl"></div>)}
          </div>
        </div>
      </div>
    );
  }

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
            variant={selectedCategory === category ? 'primary' : 'ghost'}
            size="sm"
            className="whitespace-nowrap"
            onClick={() => setSelectedCategory(category)}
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
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowFilters(!showFilters)}
          >
            <Filter className="w-4 h-4 mr-1" />
            Filters
            <ChevronDown className={cn('w-4 h-4 ml-1 transition-transform', showFilters && 'rotate-180')} />
          </Button>
        </div>
      </motion.div>

      {/* Advanced Filters */}
      {showFilters && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="flex flex-wrap gap-3 p-4 bg-bg-tertiary/50 rounded-xl border border-border-secondary/50"
        >
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-text-secondary">Sort by:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'name' | 'category' | 'popularity')}
              className="px-3 py-2 bg-bg-secondary border border-border-secondary rounded-lg text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-green"
            >
              <option value="name">Name (A-Z)</option>
              <option value="category">Category</option>
              <option value="popularity">Most Used</option>
            </select>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('All');
              setSortBy('name');
            }}
          >
            Clear Filters
          </Button>
        </motion.div>
      )}

      {/* Stats */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {stats.map((stat, index) => (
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
        {filteredExercises.length === 0 ? (
          <Card className="py-12 text-center">
            <Dumbbell className="w-12 h-12 mx-auto text-text-muted mb-4" />
            <h3 className="text-lg font-bold text-text-primary">No exercises found</h3>
            <p className="mt-2 text-text-secondary">Try adjusting your search or filters</p>
          </Card>
        ) : (
          filteredExercises.map((exercise, index) => {
            const muscles = getMuscles(exercise.category, exercise.muscleGroup);
            const config = exercise.exerciseConfigs?.[0];
            const isFavorite = favorites.has(exercise.id) || !!config?.isFavorite;
            const usageCount = (exercise._count?.workoutSessionExercises || 0) + (exercise._count?.workoutRoutineExercises || 0);

            return (
              <motion.div
                key={exercise.id}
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
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-bold text-text-primary">{exercise.name}</h3>
                            {exercise.isCustom && <Badge variant="purple" size="xs">Custom</Badge>}
                            {usageCount > 0 && (
                              <Badge variant="gray" size="xs">
                                <ArrowUpDown className="w-3 h-3 mr-1" />
                                {usageCount}
                              </Badge>
                            )}
                          </div>
                          <p className="mt-1 text-sm text-text-secondary">
                            {exercise.category} • {exercise.equipment || 'N/A'}
                            {config && ` • ${config.defaultSets} sets × ${config.defaultReps}`}
                          </p>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {muscles.map((m) => (
                              <Badge key={m} variant="gray" size="xs">{m}</Badge>
                            ))}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="hidden md:flex"
                            onClick={() => toggleFavorite(exercise.id, isFavorite)}
                          >
                            {isFavorite ? (
                              <Star className="w-4 h-4 fill-current text-accent-yellow" />
                            ) : (
                              <StarOff className="w-4 h-4 text-text-muted" />
                            )}
                          </Button>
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
            );
          })
        )}
      </motion.div>

      {/* Feature Cards */}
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
              <span className="text-text-secondary">Coming Soon</span>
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
              <span className="text-text-secondary">Coming Soon</span>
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
              <span className="text-text-secondary">Coming Soon</span>
              <Badge variant="gray" size="sm">Pending</Badge>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>
    </div>
  );
}