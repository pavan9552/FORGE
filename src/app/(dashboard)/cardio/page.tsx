'use client';

import { motion } from 'framer-motion';
import { Activity, Plus, Calendar, Search, Filter, ChevronDown, Clock, TrendingUp, Zap, Heart, Trophy, MapPin, Wind, Flame, Droplets, Footprints } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui';
import { Button } from '@/components/ui';
import { Badge } from '@/components/ui';
import { Input } from '@/components/ui';
import { cn } from '@/lib/utils';

const cardioSessions = [
  { id: '1', type: 'running', name: 'Morning Run', date: '2026-11-24', duration: 45, distance: 7.2, calories: 580, avgHr: 148, maxHr: 168, pace: '6:15', completed: true },
  { id: '2', type: 'cycling', name: 'Evening Ride', date: '2026-11-22', duration: 60, distance: 22.5, calories: 520, avgHr: 135, maxHr: 158, pace: '15.5 mph', completed: true },
  { id: '3', type: 'rowing', name: 'HIIT Rowing', date: '2026-11-20', duration: 25, distance: 5.0, calories: 340, avgHr: 162, maxHr: 178, pace: '2:00/500m', completed: true },
  { id: '4', type: 'running', name: 'Long Run', date: '2026-11-18', duration: 75, distance: 13.5, calories: 1020, avgHr: 142, maxHr: 165, pace: '5:33', completed: false },
  { id: '5', type: 'cycling', name: 'Hill Intervals', date: '2026-11-16', duration: 40, distance: 15.2, calories: 480, avgHr: 155, maxHr: 172, pace: '14.2 mph', completed: true },
  { id: '6', type: 'running', name: 'Recovery Jog', date: '2026-11-14', duration: 35, distance: 5.0, calories: 410, avgHr: 128, maxHr: 142, pace: '7:00', completed: true },
];

const types = ['All', 'Running', 'Cycling', 'Rowing', 'Swimming', 'Walking', 'HIIT'];

const weeklyStats = [
  { label: 'Total Distance', value: '68.4', unit: 'km', icon: MapPin, color: 'green' },
  { label: 'Total Time', value: '4h 40m', unit: '', icon: Clock, color: 'blue' },
  { label: 'Calories Burned', value: '3,350', unit: 'kcal', icon: Flame, color: 'orange' },
  { label: 'Avg Heart Rate', value: '145', unit: 'bpm', icon: Heart, color: 'red' },
];

const typeIcons: Record<string, React.ReactNode> = {
  running: <Activity className="w-5 h-5" />,
  cycling: <Wind className="w-5 h-5" />,
  rowing: <Zap className="w-5 h-5" />,
  swimming: <Droplets className="w-5 h-5" />,
  walking: <Footprints className="w-5 h-5" />,
  hiit: <TrendingUp className="w-5 h-5" />,
};

const typeColors: Record<string, string> = {
  running: 'red',
  cycling: 'blue',
  rowing: 'orange',
  swimming: 'blue',
  walking: 'green',
  hiit: 'purple',
};

export default function CardioPage() {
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
          <h1 className="text-3xl md:text-4xl font-bold text-text-primary">Cardio</h1>
          <p className="mt-1 text-text-secondary">Track your endurance sessions and performance</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="lg">
            <Calendar className="w-5 h-5" />
            <span className="hidden sm:inline">This Week</span>
          </Button>
          <Button variant="secondary" size="lg">
            <Plus className="w-5 h-5" />
            <span>Log Session</span>
          </Button>
        </div>
      </motion.div>

      {/* Type Filter */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4"
      >
        {types.map((type) => (
          <Button key={type} variant="ghost" size="sm" className="whitespace-nowrap">
            {type}
          </Button>
        ))}
      </motion.div>

      {/* Weekly Stats */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {weeklyStats.map((stat, index) => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 + index * 0.05 }}>
            <Card variant="hover">
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-text-secondary">{stat.label}</p>
                    <div className="mt-1 flex items-baseline gap-1">
                      <p className="text-2xl font-bold text-text-primary">{stat.value}</p>
                      {stat.unit && <span className="text-sm text-text-muted">{stat.unit}</span>}
                    </div>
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

      {/* Search and Filters */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="flex flex-col sm:flex-row gap-4"
      >
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
          <Input placeholder="Search cardio sessions..." className="pl-10" />
        </div>
        <Button variant="secondary" size="sm">
          <Filter className="w-4 h-4 mr-1" />
          Filters
          <ChevronDown className="w-4 h-4 ml-1" />
        </Button>
      </motion.div>

      {/* Cardio Sessions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
        className="space-y-3"
      >
        {cardioSessions.map((session, index) => (
          <motion.div
            key={session.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.3 + index * 0.05 }}
          >
            <Card variant="hover" className="p-0 overflow-hidden">
              <div className="flex flex-col md:flex-row p-4 md:p-5 gap-4">
                <div className={cn(
                  'w-14 h-14 rounded-xl flex items-center justify-center flex-shrink-0',
                  `bg-accent-${typeColors[session.type]}-bg`
                )}>
                  {typeIcons[session.type]}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-text-primary">{session.name}</h3>
                      <p className="mt-1 text-sm text-text-secondary">
                        {session.type.charAt(0).toUpperCase() + session.type.slice(1)} • {session.duration} min • {session.distance} km
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={session.completed ? 'green' : 'orange'} size="sm" dot>
                        {session.completed ? 'Completed' : 'Planned'}
                      </Badge>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-text-secondary">
                    <span className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      {session.calories} kcal
                    </span>
                    <span className="flex items-center gap-1">
                      <Heart className="w-4 h-4" />
                      Avg {session.avgHr} bpm
                    </span>
                    <span className="flex items-center gap-1">
                      <TrendingUp className="w-4 h-4" />
                      Max {session.maxHr} bpm
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="w-4 h-4" />
                      {session.pace}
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
                  <TrendingUp className="w-5 h-5 text-text-muted" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-text-primary">Pace Analytics</h3>
                  <p className="text-sm text-text-muted">Pace trends, splits, elevation profiles</p>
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
                  <Heart className="w-5 h-5 text-text-muted" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-text-primary">Heart Rate Zones</h3>
                  <p className="text-sm text-text-muted">Zone distribution & time in zone</p>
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
                  <Trophy className="w-5 h-5 text-text-muted" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-text-primary">PR Tracking</h3>
                  <p className="text-sm text-text-muted">Distance & time personal records</p>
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