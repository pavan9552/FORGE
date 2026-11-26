'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Dumbbell, Plus, Calendar, Search, Filter, ChevronDown, Clock, CheckCircle, AlertCircle, TrendingUp, BarChart2, Zap } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { Button } from '@/components/ui';
import { Badge } from '@/components/ui';
import { Input } from '@/components/ui';
import { cn, formatDate } from '@/lib/utils';

const workouts = [
  { id: '1', name: 'Push Day - Strength', date: '2026-11-24', duration: 75, exercises: 6, volume: 8420, rpe: 8.5, completed: true, type: 'strength' },
  { id: '2', name: 'Pull Day - Hypertrophy', date: '2026-11-22', duration: 68, exercises: 7, volume: 7180, rpe: 8, completed: true, type: 'hypertrophy' },
  { id: '3', name: 'Leg Day - Squat Focus', date: '2026-11-20', duration: 82, exercises: 5, volume: 9650, rpe: 9, completed: true, type: 'strength' },
  { id: '4', name: 'Push Day - Volume', date: '2026-11-18', duration: 70, exercises: 6, volume: 7890, rpe: 7.5, completed: false, type: 'hypertrophy' },
  { id: '5', name: 'Pull Day - Strength', date: '2026-11-16', duration: 72, exercises: 6, volume: 8100, rpe: 8.5, completed: true, type: 'strength' },
  { id: '6', name: 'Leg Day - Deadlift Focus', date: '2026-11-14', duration: 85, exercises: 5, volume: 10200, rpe: 9, completed: true, type: 'strength' },
];

const stats = [
  { label: 'This Week', value: '4/6', subtitle: 'Workouts completed', icon: Dumbbell, color: 'green' },
  { label: 'Total Volume', value: '41,340', subtitle: 'kg this week', icon: BarChart2, color: 'blue' },
  { label: 'Avg Duration', value: '74 min', subtitle: 'Per session', icon: Clock, color: 'orange' },
  { label: 'Avg RPE', value: '8.3', subtitle: 'Intensity', icon: TrendingUp, color: 'red' },
];

export default function WorkoutsPage() {
  const [currentDate, setCurrentDate] = useState<string>('');

  useEffect(() => {
    setCurrentDate(formatDate(new Date()));
  }, []);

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
          <Button variant="secondary" size="lg">
            <Plus className="w-5 h-5" />
            <span>New Workout</span>
          </Button>
        </div>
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

      {/* Workout List */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
        className="space-y-3"
      >
        {workouts.map((workout, index) => (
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
                  <Button variant="ghost" size="sm" className="hidden md:flex">
                    View Details
                  </Button>
                  <Button variant="secondary" size="sm">
                    <Zap className="w-4 h-4" />
                  </Button>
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
                  <h3 className="text-lg font-bold text-text-primary">Workout Builder</h3>
                  <p className="text-sm text-text-muted">Create custom workout programs</p>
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
                  <BarChart2 className="w-5 h-5 text-text-muted" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-text-primary">Progress Analytics</h3>
                  <p className="text-sm text-text-muted">Volume trends, PR tracking, deload detection</p>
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
                  <Dumbbell className="w-5 h-5 text-text-muted" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-text-primary">Exercise Library</h3>
                  <p className="text-sm text-text-muted">Browse 30+ exercises with instructions</p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="flex items-center justify-between">
              <span className="text-text-secondary">See Exercises tab</span>
              <Badge variant="green" size="sm">Available</Badge>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>
    </div>
  );
}
