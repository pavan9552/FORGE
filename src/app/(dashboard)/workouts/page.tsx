'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Dumbbell, Plus, Search, Clock, TrendingUp, BarChart2, Zap, GitBranch, FolderOpen, RotateCcw, Play, Trash2, AlertCircle, Repeat } from 'lucide-react';
import { Card, CardContent } from '@/components/ui';
import { Button } from '@/components/ui';
import { Badge } from '@/components/ui';
import { Input } from '@/components/ui';
import { cn, formatDate } from '@/lib/utils';

interface ApiSession {
  id: string;
  name: string;
  date: string;
  status: string;
  completed: boolean;
  duration: number | null;
  volume: number | null;
  rpe: number | null;
  routine: { type: string } | null;
  exercises: Array<{
    exercise: { name: string };
    sets: Array<{ weight: number; reps: number; rpe: number | null; completed: boolean; isWarmup: boolean }>;
  }>;
}

interface SessionRow {
  id: string;
  name: string;
  date: string;
  status: string;
  finished: boolean;
  duration: number | null;
  exerciseCount: number;
  exerciseNames: string[];
  volume: number;
  rpe: number | null;
  type: string;
}

function toRow(s: ApiSession): SessionRow {
  const working = s.exercises.flatMap(e => e.sets).filter(x => x.completed && !x.isWarmup);
  const volume = working.reduce((sum, x) => sum + x.weight * x.reps, 0);
  const rpeSets = working.filter(x => x.rpe !== null);
  const rpe = s.rpe ?? (rpeSets.length ? rpeSets.reduce((sum, x) => sum + (x.rpe ?? 0), 0) / rpeSets.length : null);
  return {
    id: s.id,
    name: s.name,
    date: s.date,
    status: s.status,
    finished: s.completed || s.status === 'completed',
    duration: s.duration,
    exerciseCount: s.exercises.length,
    exerciseNames: s.exercises.map(e => e.exercise.name),
    volume,
    rpe: rpe || null,
    type: s.routine?.type ?? 'custom',
  };
}

const PERIODS = [
  { id: 'all', label: 'All time', days: null },
  { id: '7', label: 'Last 7 days', days: 7 },
  { id: '30', label: 'Last 30 days', days: 30 },
  { id: '90', label: 'Last 90 days', days: 90 },
] as const;

export default function WorkoutsPage() {
  const router = useRouter();
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [period, setPeriod] = useState<(typeof PERIODS)[number]['id']>('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadSessions = useCallback(async () => {
    try {
      const res = await fetch('/api/workout-sessions?limit=500');
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || `Request failed (${res.status})`);
      setSessions((data as ApiSession[]).map(toRow));
      setError(null);
    } catch (e) {
      setError(`Could not load workouts: ${(e as Error).message}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const inProgress = sessions.filter(s => !s.finished);
  const history = sessions.filter(s => s.finished);

  const stats = useMemo(() => {
    // Only compute on the client once data is loaded (avoids reading the clock during prerender).
    if (loading) return null;
    const startOfWeek = new Date();
    startOfWeek.setHours(0, 0, 0, 0);
    startOfWeek.setDate(startOfWeek.getDate() - ((startOfWeek.getDay() + 6) % 7)); // Monday
    const thisWeek = history.filter(s => new Date(s.date) >= startOfWeek);
    const withDuration = history.filter(s => s.duration && s.duration > 0);
    const withRpe = history.filter(s => s.rpe !== null);
    return [
      { label: 'This Week', value: String(thisWeek.length), subtitle: 'Workouts completed', icon: Dumbbell, color: 'green' },
      { label: 'Weekly Volume', value: Math.round(thisWeek.reduce((s, w) => s + w.volume, 0)).toLocaleString(), subtitle: 'kg this week', icon: BarChart2, color: 'blue' },
      {
        label: 'Avg Duration',
        value: withDuration.length ? `${Math.round(withDuration.reduce((s, w) => s + (w.duration ?? 0), 0) / withDuration.length)} min` : '—',
        subtitle: 'Per completed session',
        icon: Clock,
        color: 'orange',
      },
      {
        label: 'Avg RPE',
        value: withRpe.length ? (withRpe.reduce((s, w) => s + (w.rpe ?? 0), 0) / withRpe.length).toFixed(1) : '—',
        subtitle: 'Intensity',
        icon: TrendingUp,
        color: 'red',
      },
    ];
  }, [history, loading]);

  const types = useMemo(() => [...new Set(history.map(s => s.type))].sort(), [history]);

  const filteredHistory = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (loading) return [];
    const days = PERIODS.find(p => p.id === period)?.days ?? null;
    const since = days ? Date.now() - days * 86400000 : null;
    return history.filter(s => {
      if (since && new Date(s.date).getTime() < since) return false;
      if (typeFilter !== 'all' && s.type !== typeFilter) return false;
      if (q && !s.name.toLowerCase().includes(q) && !s.exerciseNames.some(n => n.toLowerCase().includes(q))) return false;
      return true;
    });
  }, [history, search, period, typeFilter, loading]);

  const discard = async (id: string) => {
    if (!confirm('Discard this in-progress workout? All logged sets in it will be permanently deleted.')) return;
    setBusyId(id);
    try {
      const res = await fetch(`/api/workout-sessions/${id}`, { method: 'DELETE' });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || `Request failed (${res.status})`);
      setSessions(prev => prev.filter(s => s.id !== id));
    } catch (e) {
      setError(`Could not discard workout: ${(e as Error).message}`);
    } finally {
      setBusyId(null);
    }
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
          <h1 className="text-3xl md:text-4xl font-bold text-text-primary">Workouts</h1>
          <p className="mt-1 text-text-secondary">Track your training sessions and progress</p>
        </div>
        <Button variant="secondary" size="lg" onClick={() => router.push('/workouts/session/new')}>
          <Plus className="w-5 h-5" />
          <span>New Workout</span>
        </Button>
      </motion.div>

      {/* Tab Navigation */}
      <div className="flex gap-2 bg-bg-tertiary rounded-xl p-1">
        <span className="flex-1 py-2 px-4 rounded-lg text-sm font-medium bg-bg-primary text-text-primary shadow-sm text-center">
          <FolderOpen className="w-4 h-4 mr-1 inline" /> History
        </span>
        <Link
          href="/workouts/routines"
          className="flex-1 py-2 px-4 rounded-lg text-sm font-medium text-text-muted hover:text-text-primary transition-all text-center"
        >
          <GitBranch className="w-4 h-4 mr-1 inline" /> Routines
        </Link>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 p-3 rounded-xl border border-accent-red/40 bg-accent-red-bg/20 text-sm text-accent-red">
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span className="flex-1">{error}</span>
          <button className="underline" onClick={() => { setLoading(true); loadSessions(); }}>Retry</button>
        </div>
      )}

      {/* In-progress sessions */}
      {inProgress.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-bold text-text-primary">In progress</h2>
          {inProgress.map(s => (
            <Card key={s.id} variant="default" className="p-0 overflow-hidden border-accent-orange/40">
              <div className="flex flex-col md:flex-row md:items-center p-4 gap-4">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-accent-orange-bg flex-shrink-0">
                  <Play className="w-6 h-6 text-accent-orange" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-text-primary">{s.name}</h3>
                    <Badge variant="orange" size="sm" dot>{s.status === 'paused' ? 'Paused' : 'Active'}</Badge>
                  </div>
                  <p className="text-sm text-text-secondary">
                    Started {formatDate(s.date)} • {s.exerciseCount} exercises
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="secondary" size="sm" onClick={() => router.push(`/workouts/session/${s.id}`)}>
                    <Play className="w-4 h-4 mr-1" /> Resume
                  </Button>
                  <Button variant="ghost" size="sm" className="text-accent-red" disabled={busyId === s.id} onClick={() => discard(s.id)} aria-label="Discard workout">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {(stats ?? []).map((stat) => (
          <Card key={stat.label} variant="hover">
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-text-secondary">{stat.label}</p>
                  <p className="mt-1 text-2xl font-bold text-text-primary">{stat.value}</p>
                  <p className="mt-1 text-sm text-text-muted">{stat.subtitle}</p>
                </div>
                <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: `var(--color-accent-${stat.color}-bg)` }}>
                  <stat.icon className="w-6 h-6" style={{ color: `var(--color-accent-${stat.color})` }} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
          <Input
            placeholder="Search by workout or exercise name..."
            className="pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as typeof period)}
            aria-label="Filter by period"
            className="px-3 py-2 bg-bg-tertiary border border-border-primary rounded-xl text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-accent-blue"
          >
            {PERIODS.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
          </select>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filter by routine type"
            className="px-3 py-2 bg-bg-tertiary border border-border-primary rounded-xl text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-accent-blue"
          >
            <option value="all">All types</option>
            {types.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
      </div>

      {/* Workout History List */}
      <div className="space-y-3">
        {loading ? (
          [1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse h-24 bg-bg-tertiary rounded-xl" />
          ))
        ) : history.length === 0 ? (
          <Card variant="default" className="py-12 text-center">
            <CardContent>
              <Dumbbell className="w-12 h-12 text-text-muted mx-auto mb-4" />
              <h3 className="text-lg font-bold text-text-primary mb-1">No Completed Workouts Yet</h3>
              <p className="text-text-secondary mb-4">Finish a workout to see it in your history</p>
              <Button variant="secondary" onClick={() => router.push('/workouts/session/new')}>
                <Plus className="w-4 h-4 mr-2" />
                Start Workout
              </Button>
            </CardContent>
          </Card>
        ) : filteredHistory.length === 0 ? (
          <p className="text-center text-text-muted py-8">No workouts match your filters.</p>
        ) : (
          filteredHistory.map((workout) => (
            <Card key={workout.id} variant="hover" className="p-0 overflow-hidden">
              <div className="flex flex-col md:flex-row p-4 md:p-5 gap-4">
                <div className="w-14 h-14 rounded-xl flex items-center justify-center flex-shrink-0 bg-accent-green-bg">
                  <Dumbbell className="w-7 h-7 text-accent-green" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-text-primary">{workout.name}</h3>
                      <p className="mt-1 text-sm text-text-secondary">
                        {formatDate(workout.date)} • {workout.exerciseCount} exercises
                      </p>
                    </div>
                    <Badge variant="gray" size="sm">{workout.type.replace(/_/g, ' ')}</Badge>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-text-secondary">
                    <span className="flex items-center gap-1">
                      <BarChart2 className="w-4 h-4" />
                      {Math.round(workout.volume).toLocaleString()} kg
                    </span>
                    <span className="flex items-center gap-1">
                      <TrendingUp className="w-4 h-4" />
                      RPE {workout.rpe !== null ? workout.rpe.toFixed(1) : '—'}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      {workout.duration != null ? `${workout.duration} min` : '—'}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 md:ml-auto">
                  <Button variant="ghost" size="sm" onClick={() => router.push(`/workouts/session/${workout.id}`)}>
                    View Details
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    title="Repeat this workout"
                    onClick={() => router.push(`/workouts/session/new?repeat=${workout.id}`)}
                  >
                    <Repeat className="w-4 h-4 mr-1" /> Repeat
                  </Button>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'New Workout', sub: 'Start a fresh session', href: '/workouts/session/new', icon: Zap, color: 'blue' },
          { label: 'Routines', sub: 'Create and edit routines', href: '/workouts/routines', icon: GitBranch, color: 'purple' },
          { label: 'Push Day', sub: 'Chest, Shoulders, Triceps', href: '/workouts/session/new?template=push', icon: Dumbbell, color: 'green' },
          { label: 'Pull Day', sub: 'Back, Biceps, Rear Delts', href: '/workouts/session/new?template=pull', icon: RotateCcw, color: 'orange' },
        ].map(a => (
          <Button
            key={a.label}
            variant="default"
            className="h-28 flex-col gap-3 p-6 text-left w-full"
            onClick={() => router.push(a.href)}
          >
            <div className="flex items-center gap-3">
              <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center', `bg-accent-${a.color}-bg/30`)}>
                <a.icon className={cn('w-6 h-6', `text-accent-${a.color}`)} />
              </div>
              <div>
                <p className="font-bold text-text-primary">{a.label}</p>
                <p className="text-sm text-text-muted">{a.sub}</p>
              </div>
            </div>
          </Button>
        ))}
      </div>
    </div>
  );
}
