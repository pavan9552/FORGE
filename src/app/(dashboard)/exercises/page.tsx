'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Dumbbell, Plus, Search, Filter, ChevronDown, Target, BarChart2, ArrowUpDown, Star, StarOff, AlertCircle } from 'lucide-react';
import { Card, CardContent } from '@/components/ui';
import { Button } from '@/components/ui';
import { Badge } from '@/components/ui';
import { Input } from '@/components/ui';
import { cn } from '@/lib/utils';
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

// DB categories are lowercase.
const categories = ['all', 'chest', 'back', 'legs', 'shoulders', 'arms', 'core', 'cardio'];
const label = (c: string) => (c === 'all' ? 'All' : c.charAt(0).toUpperCase() + c.slice(1));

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

export default function ExercisesPage() {
  const router = useRouter();
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState<'name' | 'category' | 'popularity'>('name');
  const [showFilters, setShowFilters] = useState(false);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const fetchExercises = useCallback(async () => {
    try {
      setExercises(await readJson(await fetch('/api/exercises')));
      setError(null);
    } catch (e) {
      setError(`Could not load exercises: ${(e as Error).message}`);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchExercises();
  }, [fetchExercises]);

  const isFavorite = (ex: Exercise) => !!ex.exerciseConfigs?.[0]?.isFavorite;

  const toggleFavorite = async (exercise: Exercise) => {
    const currentlyFavorite = isFavorite(exercise);
    setBusyId(exercise.id);
    try {
      const res = currentlyFavorite
        ? await fetch(`/api/exercise-configs/favorite?exerciseId=${encodeURIComponent(exercise.id)}`, { method: 'DELETE' })
        : await fetch('/api/exercise-configs/favorite', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ exerciseId: exercise.id }),
          });
      await readJson(res);
      setExercises(prev => prev.map(ex => ex.id !== exercise.id ? ex : {
        ...ex,
        exerciseConfigs: ex.exerciseConfigs?.length
          ? [{ ...ex.exerciseConfigs[0], isFavorite: !currentlyFavorite }]
          : [{ isFavorite: !currentlyFavorite, defaultSets: 3, defaultReps: '8-12', defaultRest: 90, defaultRPE: 8, defaultWeight: null }],
      }));
    } catch (e) {
      setError(`Could not update favorite: ${(e as Error).message}`);
    } finally {
      setBusyId(null);
    }
  };

  /** Append to the in-progress workout, or start a new one containing this exercise. */
  const addToWorkout = async (exercise: Exercise) => {
    setBusyId(exercise.id);
    try {
      const active = await readJson(await fetch('/api/workout-sessions?status=active,paused&limit=1'));
      let sessionId: string;
      if (active.length > 0) {
        sessionId = active[0].id;
        await readJson(await fetch(`/api/workout-sessions/${sessionId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'addExercise', exerciseId: exercise.id }),
        }));
      } else {
        const created = await readJson(await fetch('/api/workout-sessions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: 'Custom Workout', exercises: [{ exerciseId: exercise.id }] }),
        }));
        sessionId = created.id;
      }
      router.push(`/workouts/session/${sessionId}`);
    } catch (e) {
      setError(`Could not add ${exercise.name} to a workout: ${(e as Error).message}`);
      setBusyId(null);
    }
  };

  const filteredExercises = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return exercises
      .filter(ex => {
        if (selectedCategory !== 'all' && ex.category.toLowerCase() !== selectedCategory) return false;
        if (onlyFavorites && !isFavorite(ex)) return false;
        if (q && !ex.name.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        if (sortBy === 'category') return a.category.localeCompare(b.category) || a.name.localeCompare(b.name);
        const aCount = (a._count?.workoutSessionExercises || 0) + (a._count?.workoutRoutineExercises || 0);
        const bCount = (b._count?.workoutSessionExercises || 0) + (b._count?.workoutRoutineExercises || 0);
        return bCount - aCount;
      });
  }, [exercises, searchQuery, selectedCategory, sortBy, onlyFavorites]);

  const stats = useMemo(() => {
    const count = (c: string) => exercises.filter(e => e.category.toLowerCase() === c).length;
    return [
      { label: 'Total Exercises', value: exercises.length.toString(), icon: Dumbbell, color: 'green' },
      { label: 'Chest', value: count('chest').toString(), icon: Target, color: 'red' },
      { label: 'Back', value: count('back').toString(), icon: Target, color: 'blue' },
      { label: 'Legs', value: count('legs').toString(), icon: Target, color: 'green' },
    ];
  }, [exercises]);

  if (isLoading) {
    return (
      <div className="p-4 md:p-6 lg:p-8 space-y-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-bg-tertiary rounded w-1/4"></div>
          <div className="h-10 bg-bg-tertiary rounded w-1/2"></div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map(i => <div key={i} className="h-24 bg-bg-tertiary rounded-xl"></div>)}
          </div>
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map(i => <div key={i} className="h-20 bg-bg-tertiary rounded-xl"></div>)}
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
        <Button variant="secondary" size="lg" onClick={() => setShowCreate(true)}>
          <Plus className="w-5 h-5" />
          <span>Add Exercise</span>
        </Button>
      </motion.div>

      {error && (
        <div role="alert" className="flex items-start gap-2 p-3 rounded-xl border border-accent-red/40 bg-accent-red-bg/20 text-sm text-accent-red">
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span className="flex-1">{error}</span>
          <button className="underline" onClick={() => setError(null)}>Dismiss</button>
        </div>
      )}

      {/* Category Filter */}
      <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4">
        {categories.map((category) => (
          <Button
            key={category}
            variant={selectedCategory === category ? 'primary' : 'ghost'}
            size="sm"
            className="whitespace-nowrap"
            onClick={() => setSelectedCategory(category)}
          >
            {label(category)}
          </Button>
        ))}
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
          <Input
            placeholder="Search exercises..."
            className="pl-10"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <Button variant="secondary" size="sm" onClick={() => setShowFilters(!showFilters)}>
          <Filter className="w-4 h-4 mr-1" />
          Filters
          <ChevronDown className={cn('w-4 h-4 ml-1 transition-transform', showFilters && 'rotate-180')} />
        </Button>
      </div>

      {showFilters && (
        <div className="flex flex-wrap items-center gap-3 p-4 bg-bg-tertiary/50 rounded-xl border border-border-secondary/50">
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
          <label className="flex items-center gap-2 text-sm text-text-secondary cursor-pointer">
            <input type="checkbox" checked={onlyFavorites} onChange={(e) => setOnlyFavorites(e.target.checked)} />
            Favorites only
          </label>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('all');
              setSortBy('name');
              setOnlyFavorites(false);
            }}
          >
            Clear Filters
          </Button>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Card key={stat.label} variant="hover">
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
        ))}
      </div>

      {/* Exercise List */}
      <div className="space-y-3">
        {filteredExercises.length === 0 ? (
          <Card className="py-12 text-center">
            <Dumbbell className="w-12 h-12 mx-auto text-text-muted mb-4" />
            <h3 className="text-lg font-bold text-text-primary">No exercises found</h3>
            <p className="mt-2 text-text-secondary">Try adjusting your search or filters</p>
          </Card>
        ) : (
          filteredExercises.map((exercise) => {
            const muscles = getMuscles(exercise.category, exercise.muscleGroup);
            const config = exercise.exerciseConfigs?.[0];
            const favorite = isFavorite(exercise);
            const usageCount = (exercise._count?.workoutSessionExercises || 0) + (exercise._count?.workoutRoutineExercises || 0);
            const color = categoryColors[exercise.category.toLowerCase()] ?? 'blue';

            return (
              <Card key={exercise.id} variant="hover" className="p-0 overflow-hidden">
                <div className="flex flex-col md:flex-row p-4 md:p-5 gap-4">
                  <Link href={`/exercises/${exercise.id}`} className={cn('w-14 h-14 rounded-xl flex items-center justify-center flex-shrink-0', `bg-accent-${color}-bg`)}>
                    <Dumbbell className={cn('w-7 h-7', `text-accent-${color}`)} />
                  </Link>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <Link href={`/exercises/${exercise.id}`} className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-bold text-text-primary hover:underline">{exercise.name}</h3>
                          {exercise.isCustom && <Badge variant="purple" size="xs">Custom</Badge>}
                          {usageCount > 0 && (
                            <Badge variant="gray" size="xs">
                              <ArrowUpDown className="w-3 h-3 mr-1" />
                              Used {usageCount}×
                            </Badge>
                          )}
                        </div>
                        <p className="mt-1 text-sm text-text-secondary capitalize">
                          {exercise.category} • {exercise.equipment || 'bodyweight'}
                          {config && <span className="normal-case">{` • ${config.defaultSets} sets × ${config.defaultReps}`}</span>}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {muscles.map((m) => (
                            <Badge key={m} variant="gray" size="xs">{m}</Badge>
                          ))}
                        </div>
                      </Link>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={busyId === exercise.id}
                          onClick={() => toggleFavorite(exercise)}
                          aria-label={favorite ? 'Remove from favorites' : 'Add to favorites'}
                        >
                          {favorite ? (
                            <Star className="w-4 h-4 fill-current text-accent-yellow" />
                          ) : (
                            <StarOff className="w-4 h-4 text-text-muted" />
                          )}
                        </Button>
                        <Button variant="ghost" size="sm" className="hidden md:flex" onClick={() => router.push(`/exercises/${exercise.id}?tab=history`)}>
                          <BarChart2 className="w-4 h-4 mr-1" />
                          History
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={busyId === exercise.id}
                          onClick={() => addToWorkout(exercise)}
                          title="Adds to your in-progress workout, or starts a new one"
                        >
                          <Plus className="w-4 h-4 mr-1" />
                          {busyId === exercise.id ? 'Adding…' : 'Add to Workout'}
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })
        )}
      </div>

      {showCreate && (
        <ExerciseFormModal
          title="Add Custom Exercise"
          submitLabel="Create Exercise"
          initial={{ category: selectedCategory !== 'all' ? selectedCategory : 'chest' }}
          onClose={() => setShowCreate(false)}
          onSubmit={async (values) => {
            const created = await readJson(await fetch('/api/exercises', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(values),
            }));
            setShowCreate(false);
            await fetchExercises();
            router.push(`/exercises/${created.id}`);
          }}
        />
      )}
    </div>
  );
}
