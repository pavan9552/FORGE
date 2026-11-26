'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Dumbbell, Plus, Calendar, Search, Filter, ChevronDown, Clock, CheckCircle, AlertCircle, TrendingUp, BarChart2, Zap, GitBranch, Layout, Grid, FolderOpen, RotateCcw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { Button } from '@/components/ui';
import { Badge } from '@/components/ui';
import { Input } from '@/components/ui';
import { cn, formatDate } from '@/lib/utils';

interface Workout {
  id: string;
  name: string;
  date: string;
  duration: number;
  exercises: number;
  volume: number;
  rpe: number;
  completed: boolean;
  type: string;
}

const stats = [
  { label: 'This Week', value: '4/6', subtitle: 'Workouts completed', icon: Dumbbell, color: 'green' },
  { label: 'Total Volume', value: '41,340', subtitle: 'kg this week', icon: BarChart2, color: 'blue' },
  { label: 'Avg Duration', value: '74 min', subtitle: 'Per session', icon: Clock, color: 'orange' },
  { label: 'Avg RPE', value: '8.3', subtitle: 'Intensity', icon: TrendingUp, color: 'red' },
];

export default function WorkoutsPage() {
  const [currentDate, setCurrentDate] = useState<string>('');
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'history' | 'routines' | 'templates'>('history');

  useEffect(() => {
    setCurrentDate(formatDate(new Date()));
    loadWorkouts();
  }, []);

  const loadWorkouts = async () => {
    try {
      const res = await fetch('/api/workout-sessions?completed=true&limit=20');
      const data = await res.json();
      setWorkouts(data.map((w: any) => ({
        id: w.id,
        name: w.name,
        date: w.date,
        duration: w.duration || 0,
        exercises: w.exercises?.length || 0,
        volume: w.volume || 0,
        rpe: w.rpe || 0,
        completed: w.completed,
        type: w.routine?.type || 'custom',
      })));
    } catch (error) {
      console.error('Failed to load workouts:', error);
    } finally {
      setLoading(false);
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
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="lg">
            <Calendar className="w-5 h-5" />
            <span className="hidden sm:inline">{currentDate}</span>
          </Button>
          <Button variant="secondary" size="lg" onClick={() => window.location.href = '/workouts/session/new'}>
            <Plus className="w-5 h-5" />
            <span>New Workout</span>
          </Button>
        </div>
      </motion.div>

      {/* Tab Navigation */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.05 }}
        className="flex gap-2 bg-bg-tertiary rounded-xl p-1"
      >
        <button
          onClick={() => setActiveTab('history')}
          className={cn(
            'flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-all',
            activeTab === 'history'
              ? 'bg-bg-primary text-text-primary shadow-sm'
              : 'text-text-muted hover:text-text-primary'
          )}
        >
          <FolderOpen className="w-4 h-4 mr-1 inline" /> History
        </button>
        <button
          onClick={() => window.location.href = '/workouts/routines'}
          className={cn(
            'flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-all',
            activeTab === 'routines'
              ? 'bg-bg-primary text-text-primary shadow-sm'
              : 'text-text-muted hover:text-text-primary'
          )}
        >
          <GitBranch className="w-4 h-4 mr-1 inline" /> Routines
        </button>
        <button
          onClick={() => window.location.href = '/workouts/templates'}
          className={cn(
            'flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-all',
            activeTab === 'templates'
              ? 'bg-bg-primary text-text-primary shadow-sm'
              : 'text-text-muted hover:text-text-primary'
          )}
        >
          <Layout className="w-4 h-4 mr-1 inline" /> Templates
        </button>
      </motion.div>

      {/* Stats */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {stats.map((stat, index) => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 + index * 0.05 }}>
            <Card variant="hover">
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
          </motion.div>
        ))}
      </motion.div>

      {/* Filters */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="flex flex-col sm:flex-row gap-4"
      >
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
          <Input
            placeholder="Search workouts..."
            className="pl-10"
          />
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm">
            <Filter className="w-4 h-4 mr-1" />
            Filters
            <ChevronDown className="w-4 h-4 ml-1" />
          </Button>
          <Button variant="ghost" size="sm">
            <BarChart2 className="w-4 h-4" />
          </Button>
        </div>
      </motion.div>

      {/* Workout History List */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
        className="space-y-3"
      >
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse">
                <Card variant="hover" className="p-0 overflow-hidden">
                  <div className="flex flex-col md:flex-row p-4 md:p-5 gap-4">
                    <div className="w-14 h-14 rounded-xl bg-bg-tertiary flex items-center justify-center flex-shrink-0" />
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="h-4 bg-bg-tertiary rounded w-3/4" />
                      <div className="h-3 bg-bg-tertiary rounded w-1/2" />
                      <div className="h-3 bg-bg-tertiary rounded w-1/3" />
                    </div>
                  </div>
                </Card>
              </div>
            ))}
          </div>
        ) : workouts.length === 0 ? (
          <Card variant="default" className="py-12 text-center">
            <CardContent>
              <Dumbbell className="w-12 h-12 text-text-muted mx-auto mb-4" />
              <h3 className="text-lg font-bold text-text-primary mb-1">No Workouts Yet</h3>
              <p className="text-text-secondary mb-4">Start your first workout to see history here</p>
              <Button variant="secondary" onClick={() => window.location.href = '/workouts/session/new'}>
                <Plus className="w-4 h-4 mr-2" />
                Start Workout
              </Button>
            </CardContent>
          </Card>
        ) : (
          workouts.map((workout, index) => (
            <motion.div
              key={workout.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.3 + index * 0.05 }}
            >
              <Card variant="hover" className="p-0 overflow-hidden">
                <div className="flex flex-col md:flex-row p-4 md:p-5 gap-4">
                  <div className={cn(
                    'w-14 h-14 rounded-xl flex items-center justify-center flex-shrink-0',
                    workout.completed ? 'bg-accent-green-bg' : 'bg-accent-orange-bg'
                  )}>
                    <Dumbbell className={cn('w-7 h-7', workout.completed ? 'text-accent-green' : 'text-accent-orange')} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-bold text-text-primary">{workout.name}</h3>
                        <p className="mt-1 text-sm text-text-secondary">
                          {formatDate(workout.date)} • {workout.duration} min • {workout.exercises} exercises
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={workout.completed ? 'green' : 'orange'} size="sm" dot>
                          {workout.completed ? 'Completed' : 'In Progress'}
                        </Badge>
                        <Badge variant="gray" size="sm">{workout.type}</Badge>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-text-secondary">
                      <span className="flex items-center gap-1">
                        <BarChart2 className="w-4 h-4" />
                        {workout.volume.toLocaleString()} kg
                      </span>
                      <span className="flex items-center gap-1">
                        <TrendingUp className="w-4 h-4" />
                        RPE {workout.rpe}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {workout.duration} min
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 md:ml-auto">
                    <Button variant="ghost" size="sm" onClick={() => window.location.href = `/workouts/session/${workout.id}`} className="hidden md:flex">
                      View Details
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => window.location.href = `/workouts/session/new?routineId=${workout.id}`}>
                      <Zap className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))
        )}
      </motion.div>

      {/* Quick Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4 }}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.4 }}
        >
          <Button
            variant="default"
            className="h-28 flex-col gap-3 p-6 text-left w-full"
            onClick={() => window.location.href = '/workouts/session/new'}
          >
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-accent-blue-bg/30 flex items-center justify-center">
                <Zap className="w-6 h-6 text-accent-blue" />
              </div>
              <div>
                <p className="font-bold text-text-primary">New Workout</p>
                <p className="text-sm text-text-muted">Start a fresh session</p>
              </div>
            </div>
          </Button>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.45 }}
        >
          <Button
            variant="default"
            className="h-28 flex-col gap-3 p-6 text-left w-full"
            onClick={() => window.location.href = '/workouts/routines'}
          >
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-accent-purple-bg/30 flex items-center justify-center">
                <GitBranch className="w-6 h-6 text-accent-purple" />
              </div>
              <div>
                <p className="font-bold text-text-primary">Routines</p>
                <p className="text-sm text-text-muted">Manage workout templates</p>
              </div>
            </div>
          </Button>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.5 }}
        >
          <Button
            variant="default"
            className="h-28 flex-col gap-3 p-6 text-left w-full"
            onClick={() => window.location.href = '/workouts/session/new?template=push'}
          >
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-accent-green-bg/30 flex items-center justify-center">
                <Dumbbell className="w-6 h-6 text-accent-green" />
              </div>
              <div>
                <p className="font-bold text-text-primary">Push Day</p>
                <p className="text-sm text-text-muted">Chest, Shoulders, Triceps</p>
              </div>
            </div>
          </Button>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.55 }}
        >
          <Button
            variant="default"
            className="h-28 flex-col gap-3 p-6 text-left w-full"
            onClick={() => window.location.href = '/workouts/session/new?template=pull'}
          >
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-accent-orange-bg/30 flex items-center justify-center">
                <RotateCcw className="w-6 h-6 text-accent-orange" />
              </div>
              <div>
                <p className="font-bold text-text-primary">Pull Day</p>
                <p className="text-sm text-text-muted">Back, Biceps, Rear Delts</p>
              </div>
            </div>
          </Button>
        </motion.div>
      </motion.div>
    </div>
  );
}
