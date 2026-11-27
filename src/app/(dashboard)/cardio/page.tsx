'use client';

import { motion, useMotionValue, useSpring } from 'framer-motion';
import { useState, useEffect, useCallback, useRef } from 'react';
import { Activity, Plus, Calendar, Search, Filter, ChevronDown, Clock, TrendingUp, Zap, Heart, Trophy, MapPin, Wind, Flame, Droplets, Footprints, Play, Pause, RotateCcw, Flag, Target, BarChart2, Dumbbell, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui';
import { Button } from '@/components/ui';
import { Badge } from '@/components/ui';
import { Input } from '@/components/ui';
import { cn } from '@/lib/utils';

const types = ['All', 'Running', 'Cycling', 'Rowing', 'Swimming', 'Walking', 'HIIT', 'Treadmill', 'Incline Walking', 'Stationary Cycling', 'Stair Climber', 'Elliptical'];

const typeIcons: Record<string, React.ReactNode> = {
  running: <Activity className="w-5 h-5" />,
  cycling: <Wind className="w-5 h-5" />,
  rowing: <Zap className="w-5 h-5" />,
  swimming: <Droplets className="w-5 h-5" />,
  walking: <Footprints className="w-5 h-5" />,
  hiit: <TrendingUp className="w-5 h-5" />,
  treadmill: <Activity className="w-5 h-5" />,
  incline_walking: <Footprints className="w-5 h-5" />,
  stationary_cycling: <Wind className="w-5 h-5" />,
  stair_climber: <Dumbbell className="w-5 h-5" />,
  elliptical: <Wind className="w-5 h-5" />,
};

const typeColors: Record<string, string> = {
  running: 'red',
  cycling: 'blue',
  rowing: 'orange',
  swimming: 'blue',
  walking: 'green',
  hiit: 'purple',
  treadmill: 'red',
  incline_walking: 'green',
  stationary_cycling: 'blue',
  stair_climber: 'orange',
  elliptical: 'blue',
};

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins >= 60) {
    const hours = Math.floor(mins / 60);
    const remainingMins = mins % 60;
    return `${hours}h ${remainingMins}m`;
  }
  return `${mins}m ${secs}s`;
}

function formatPace(pace?: number | null): string {
  if (!pace) return '--';
  const mins = Math.floor(pace);
  const secs = Math.round((pace - mins) * 60);
  return `${mins}:${secs.toString().padStart(2, '0')}/km`;
}

function formatSpeed(speed?: number | null): string {
  if (!speed) return '--';
  return `${speed.toFixed(1)} km/h`;
}

interface CardioSession {
  id: string;
  type: string;
  name?: string | null;
  date: string;
  duration: number;
  distance?: number | null;
  speed?: number | null;
  pace?: number | null;
  incline?: number | null;
  resistance?: number | null;
  calories?: number | null;
  estimatedCalories?: number | null;
  avgHeartRate?: number | null;
  maxHeartRate?: number | null;
  minHeartRate?: number | null;
  avgPace?: number | null;
  completed: boolean;
}

interface WeeklyStats {
  totalSessions: number;
  totalDuration: number;
  totalDistance: number;
  totalCalories: number;
  avgHeartRate: number;
}

export default function CardioPage() {
  const [sessions, setSessions] = useState<CardioSession[]>([]);
  const [weeklyStats, setWeeklyStats] = useState<WeeklyStats | null>(null);
  const [monthlyStats, setMonthlyStats] = useState<WeeklyStats | null>(null);
  const [typeBreakdown, setTypeBreakdown] = useState<Record<string, { count: number; totalDuration: number; totalDistance: number; totalCalories: number }>>({});
  const [selectedType, setSelectedType] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'list' | 'timer' | 'stats'>('list');
  const [showTimerModal, setShowTimerModal] = useState(false);
  const [timerType, setTimerType] = useState<string>('running');
  const [timerName, setTimerName] = useState('');
  const [timerDistance, setTimerDistance] = useState('');
  const [timerSpeed, setTimerSpeed] = useState('');
  const [timerIncline, setTimerIncline] = useState('');
  const [timerResistance, setTimerResistance] = useState('');
  const [timerAvgHr, setTimerAvgHr] = useState('');
  const [timerMaxHr, setTimerMaxHr] = useState('');
  const [timerMinHr, setTimerMinHr] = useState('');

  // Timer state
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [timerStartTime, setTimerStartTime] = useState<number | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const [liveDistance, setLiveDistance] = useState(0);
  const [liveCalories, setLiveCalories] = useState(0);

  // Animation values for timer
  const secondsMotion = useMotionValue(0);
  const springSeconds = useSpring(secondsMotion, { stiffness: 100, damping: 20 });

  useEffect(() => {
    secondsMotion.set(timerSeconds);
  }, [timerSeconds]);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedType !== 'All') params.set('type', selectedType.toLowerCase().replace(' ', '_'));
      params.set('limit', '50');

      const [sessionsRes, weeklyRes, monthlyRes, breakdownRes] = await Promise.all([
        fetch(`/api/cardio?${params.toString()}`),
        fetch('/api/cardio?stats=weekly'),
        fetch('/api/cardio?stats=monthly'),
        fetch('/api/cardio?typeBreakdown=true'),
      ]);

      if (sessionsRes.ok) {
        const data = await sessionsRes.json();
        setSessions(data);
      }
      if (weeklyRes.ok) setWeeklyStats(await weeklyRes.json());
      if (monthlyRes.ok) setMonthlyStats(await monthlyRes.json());
      if (breakdownRes.ok) setTypeBreakdown(await breakdownRes.json());
    } catch (error) {
      console.error('Failed to fetch cardio data:', error);
    } finally {
      setIsLoading(false);
    }
  }, [selectedType]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Timer logic
  useEffect(() => {
    if (isTimerRunning) {
      timerRef.current = setInterval(() => {
        setTimerSeconds(prev => prev + 1);
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isTimerRunning]);

  // Calculate live distance and calories based on speed
  useEffect(() => {
    if (isTimerRunning && timerSpeed) {
      const speed = parseFloat(timerSpeed);
      const distance = (speed * timerSeconds) / 3600; // km
      setLiveDistance(distance);

      // Rough calorie estimation
      const weight = 75; // default weight, could come from settings
      const met = speed * 1.2; // rough MET for running
      const calories = (met * weight * timerSeconds) / 3600;
      setLiveCalories(Math.round(calories));
    }
  }, [isTimerRunning, timerSeconds, timerSpeed]);

  const handleStartTimer = () => {
    setTimerSeconds(0);
    setTimerStartTime(Date.now());
    setIsTimerRunning(true);
  };

  const handlePauseTimer = () => {
    setIsTimerRunning(false);
  };

  const handleResetTimer = () => {
    setIsTimerRunning(false);
    setTimerSeconds(0);
    setLiveDistance(0);
    setLiveCalories(0);
  };

  const handleSaveSession = async () => {
    if (timerSeconds === 0) return;

    try {
      const res = await fetch('/api/cardio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: timerType,
          name: timerName || `${timerType.charAt(0).toUpperCase() + timerType.slice(1)} Session`,
          date: new Date().toISOString(),
          duration: timerSeconds,
          distance: parseFloat(timerDistance) || liveDistance || null,
          speed: parseFloat(timerSpeed) || null,
          pace: timerSpeed ? 60 / parseFloat(timerSpeed) : null,
          incline: parseFloat(timerIncline) || null,
          resistance: parseInt(timerResistance) || null,
          avgHeartRate: parseInt(timerAvgHr) || null,
          maxHeartRate: parseInt(timerMaxHr) || null,
          minHeartRate: parseInt(timerMinHr) || null,
          completed: true,
        }),
      });

      if (res.ok) {
        handleResetTimer();
        setShowTimerModal(false);
        fetchData();
      }
    } catch (error) {
      console.error('Failed to save session:', error);
    }
  };

  const filteredSessions = sessions.filter(s => {
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return s.name?.toLowerCase().includes(query) || s.type.toLowerCase().includes(query);
    }
    return true;
  });

  const displayStats = activeTab === 'stats' ? (weeklyStats || monthlyStats) : weeklyStats;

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
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="ghost" size="lg" onClick={() => setActiveTab('list')}>
            <Calendar className="w-5 h-5 mr-1" />
            Sessions
          </Button>
          <Button variant="ghost" size="lg" onClick={() => setActiveTab('timer')}>
            <Play className="w-5 h-5 mr-1" />
            Timer
          </Button>
          <Button variant="ghost" size="lg" onClick={() => setActiveTab('stats')}>
            <BarChart2 className="w-5 h-5 mr-1" />
            Stats
          </Button>
          <Button variant="secondary" size="lg" onClick={() => { setTimerType('running'); setShowTimerModal(true); }}>
            <Plus className="w-5 h-5 mr-1" />
            Log Session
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
          <Button
            key={type}
            variant={selectedType === type ? 'secondary' : 'ghost'}
            size="sm"
            className="whitespace-nowrap"
            onClick={() => setSelectedType(type)}
          >
            {type}
          </Button>
        ))}
      </motion.div>

      {/* Timer Tab */}
      {activeTab === 'timer' && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="space-y-4"
        >
          {/* Quick Start Timer */}
          <Card variant="hover">
            <CardContent className="p-6">
              <h3 className="text-lg font-bold text-text-primary mb-4">Quick Start Timer</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {['running', 'cycling', 'rowing', 'walking', 'hiit', 'swimming', 'treadmill', 'stationary_cycling'].map(type => (
                  <Button
                    key={type}
                    variant="outline"
                    size="lg"
                    className="flex flex-col items-center gap-2 p-4 h-auto min-h-[100px]"
                    onClick={() => { setTimerType(type); setShowTimerModal(true); }}
                  >
                    {typeIcons[type]}
                    <span className="text-sm font-medium capitalize">{type.replace('_', ' ')}</span>
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Active Timer Display */}
          {(isTimerRunning || timerSeconds > 0) && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="relative"
            >
              <Card variant="hover" className="ring-2 ring-accent-green">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-bold text-text-primary">Active Session</h3>
                    <Badge variant={isTimerRunning ? 'green' : 'orange'} dot size="md">
                      {isTimerRunning ? 'Recording' : 'Paused'}
                    </Badge>
                  </div>

                  {/* Large Timer Display */}
                  <div className="text-center mb-6">
                    <motion.span
                      style={{ fontSize: 'clamp(3rem, 10vw, 6rem)', fontWeight: 700, fontVariantNumeric: 'tabular-nums', fontFamily: 'monospace' }}
                      className="text-text-primary"
                    >
                      {formatDuration(timerSeconds)}
                    </motion.span>
                  </div>

                  {/* Live Metrics */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                    <div className="text-center p-3 bg-bg-tertiary rounded-xl">
                      <p className="text-2xl font-bold text-text-primary">{liveDistance.toFixed(2)}</p>
                      <p className="text-xs text-text-muted">km</p>
                    </div>
                    <div className="text-center p-3 bg-bg-tertiary rounded-xl">
                      <p className="text-2xl font-bold text-text-primary">{formatPace(timerSpeed ? 60 / parseFloat(timerSpeed) : null)}</p>
                      <p className="text-xs text-text-muted">min/km</p>
                    </div>
                    <div className="text-center p-3 bg-bg-tertiary rounded-xl">
                      <p className="text-2xl font-bold text-text-primary">{formatSpeed(timerSpeed ? parseFloat(timerSpeed) : null)}</p>
                      <p className="text-xs text-text-muted">km/h</p>
                    </div>
                    <div className="text-center p-3 bg-bg-tertiary rounded-xl">
                      <p className="text-2xl font-bold text-text-primary">{liveCalories}</p>
                      <p className="text-xs text-text-muted">kcal</p>
                    </div>
                  </div>

                  {/* Timer Controls */}
                  <div className="flex items-center justify-center gap-4">
                    {isTimerRunning ? (
                      <Button variant="secondary" size="xl" onClick={handlePauseTimer} className="w-16 h-16 rounded-full">
                        <Pause className="w-7 h-7" />
                      </Button>
                    ) : timerSeconds > 0 ? (
                      <Button variant="secondary" size="xl" onClick={handleStartTimer} className="w-16 h-16 rounded-full">
                        <Play className="w-7 h-7" />
                      </Button>
                    ) : null}
                    <Button variant="outline" size="lg" onClick={handleSaveSession} disabled={timerSeconds === 0} className="flex-1 max-w-xs">
                      <Flag className="w-5 h-5 mr-2" />
                      Save Session
                    </Button>
                    <Button variant="ghost" size="lg" onClick={handleResetTimer}>
                      <RotateCcw className="w-5 h-5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </motion.div>
      )}

      {/* Stats Tab */}
      {activeTab === 'stats' && displayStats && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="space-y-6"
        >
          {/* Weekly/Monthly Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card variant="hover">
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-text-secondary">Total Sessions</p>
                    <p className="mt-1 text-3xl font-bold text-text-primary">{displayStats.totalSessions}</p>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-accent-blue-bg flex items-center justify-center">
                    <Target className="w-6 h-6 text-accent-blue" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card variant="hover">
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-text-secondary">Total Time</p>
                    <p className="mt-1 text-3xl font-bold text-text-primary">{formatDuration(displayStats.totalDuration)}</p>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-accent-green-bg flex items-center justify-center">
                    <Clock className="w-6 h-6 text-accent-green" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card variant="hover">
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-text-secondary">Total Distance</p>
                    <p className="mt-1 text-3xl font-bold text-text-primary">{displayStats.totalDistance.toFixed(1)} km</p>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-accent-orange-bg flex items-center justify-center">
                    <MapPin className="w-6 h-6 text-accent-orange" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card variant="hover">
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-text-secondary">Calories Burned</p>
                    <p className="mt-1 text-3xl font-bold text-text-primary">{displayStats.totalCalories.toLocaleString()}</p>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-accent-red-bg flex items-center justify-center">
                    <Flame className="w-6 h-6 text-accent-red" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Type Breakdown */}
          {Object.keys(typeBreakdown).length > 0 && (
            <Card variant="hover">
              <CardHeader>
                <h3 className="text-lg font-bold text-text-primary">Activity Breakdown</h3>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {Object.entries(typeBreakdown)
                    .sort(([, a], [, b]) => b.totalCalories - a.totalCalories)
                    .map(([type, data]) => (
                      <div key={type} className="flex items-center gap-4 p-3 bg-bg-tertiary rounded-xl">
                        <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center', `bg-accent-${typeColors[type] || 'blue'}-bg`)}>
                          {typeIcons[type] || <Activity className="w-5 h-5" />}
                        </div>
                        <div className="flex-1">
                          <p className="font-medium text-text-primary capitalize">{type.replace('_', ' ')}</p>
                          <p className="text-sm text-text-secondary">
                            {data.count} sessions • {formatDuration(data.totalDuration)} • {data.totalDistance.toFixed(1)} km • {data.totalCalories} kcal
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-accent-green">{((data.totalCalories / displayStats.totalCalories) * 100).toFixed(0)}%</p>
                          <p className="text-xs text-text-muted">of calories</p>
                        </div>
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Heart Rate Zone */}
          {displayStats.avgHeartRate > 0 && (
            <Card variant="hover">
              <CardHeader>
                <h3 className="text-lg font-bold text-text-primary">Heart Rate</h3>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center p-4 bg-accent-red-bg/20 rounded-xl">
                    <p className="text-3xl font-bold text-accent-red">{displayStats.avgHeartRate}</p>
                    <p className="text-sm text-text-secondary">Avg HR (bpm)</p>
                  </div>
                  <div className="text-center p-4 bg-accent-orange-bg/20 rounded-xl">
                    <p className="text-3xl font-bold text-accent-orange">
                      {Math.round(displayStats.avgHeartRate * 0.6)}-{Math.round(displayStats.avgHeartRate * 0.9)}
                    </p>
                    <p className="text-sm text-text-secondary">Fat Burn Zone</p>
                  </div>
                  <div className="text-center p-4 bg-accent-green-bg/20 rounded-xl">
                    <p className="text-3xl font-bold text-accent-green">
                      {Math.round(displayStats.avgHeartRate * 0.7)}-{Math.round(displayStats.avgHeartRate * 0.85)}
                    </p>
                    <p className="text-sm text-text-secondary">Cardio Zone</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </motion.div>
      )}

      {/* Sessions List Tab */}
      {activeTab === 'list' && (
        <>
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
                placeholder="Search cardio sessions..."
                className="pl-10"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Button variant="secondary" size="sm" onClick={() => { setTimerType('running'); setShowTimerModal(true); }}>
              <Plus className="w-4 h-4 mr-1" />
              Add Session
            </Button>
          </motion.div>

          {/* Cardio Sessions */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="space-y-3"
          >
            {isLoading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.3 + i * 0.05 }}>
                  <Card variant="hover" className="p-0 overflow-hidden animate-pulse">
                    <div className="flex flex-col md:flex-row p-4 md:p-5 gap-4">
                      <div className="w-14 h-14 rounded-xl bg-bg-tertiary flex-shrink-0" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 bg-bg-tertiary rounded w-3/4" />
                        <div className="h-3 bg-bg-tertiary rounded w-1/2" />
                        <div className="h-3 bg-bg-tertiary rounded w-full" />
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ))
            ) : filteredSessions.length === 0 ? (
              <Card variant="hover" className="text-center py-12">
                <AlertTriangle className="w-12 h-12 text-text-muted mx-auto mb-4" />
                <p className="text-text-secondary">No cardio sessions found</p>
                <Button variant="secondary" size="sm" className="mt-4" onClick={() => { setTimerType('running'); setShowTimerModal(true); }}>
                  <Plus className="w-4 h-4 mr-1" />
                  Log Your First Session
                </Button>
              </Card>
            ) : (
              filteredSessions.map((session, index) => (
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
                        `bg-accent-${typeColors[session.type] || 'blue'}-bg`
                      )}>
                        {typeIcons[session.type] || <Activity className="w-5 h-5" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="font-bold text-text-primary">{session.name || session.type.charAt(0).toUpperCase() + session.type.slice(1).replace('_', ' ')}</h3>
                            <p className="mt-1 text-sm text-text-secondary">
                              {session.type.replace('_', ' ')} • {formatDuration(session.duration)}
                              {session.distance && ` • ${session.distance.toFixed(1)} km`}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant={session.completed ? 'green' : 'orange'} size="sm" dot>
                              {session.completed ? 'Completed' : 'Planned'}
                            </Badge>
                          </div>
                        </div>
                        <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-text-secondary">
                          {(session.estimatedCalories ?? session.calories) && (
                            <span className="flex items-center gap-1">
                              <Flame className="w-4 h-4" />
                              {session.estimatedCalories ?? session.calories} kcal
                            </span>
                          )}
                          {session.avgHeartRate && (
                            <span className="flex items-center gap-1">
                              <Heart className="w-4 h-4" />
                              Avg {session.avgHeartRate} bpm
                            </span>
                          )}
                          {session.maxHeartRate && (
                            <span className="flex items-center gap-1">
                              <TrendingUp className="w-4 h-4" />
                              Max {session.maxHeartRate} bpm
                            </span>
                          )}
                          {session.pace && (
                            <span className="flex items-center gap-1">
                              <MapPin className="w-4 h-4" />
                              {formatPace(session.pace)}
                            </span>
                          )}
                          {session.speed && (
                            <span className="flex items-center gap-1">
                              <Wind className="w-4 h-4" />
                              {formatSpeed(session.speed)}
                            </span>
                          )}
                          {session.incline !== null && session.incline !== undefined && (
                            <span className="flex items-center gap-1">
                              <Activity className="w-4 h-4" />
                              {session.incline}% incline
                            </span>
                          )}
                          {session.resistance !== null && session.resistance !== undefined && (
                            <span className="flex items-center gap-1">
                              <Dumbbell className="w-4 h-4" />
                              Resistance {session.resistance}
                            </span>
                          )}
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
              ))
            )}
          </motion.div>
        </>
      )}

      {/* Timer Modal */}
      {showTimerModal && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
          onClick={() => setShowTimerModal(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="bg-bg-secondary rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 border-b border-border-primary">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold text-text-primary">Log Cardio Session</h3>
                <Button variant="ghost" size="icon" onClick={() => setShowTimerModal(false)}>
                  <RotateCcw className="w-5 h-5" />
                </Button>
              </div>
            </div>

            <div className="p-6 space-y-4">
              {/* Type Selector */}
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-2">Activity Type</label>
                <div className="grid grid-cols-3 gap-2">
                  {['running', 'cycling', 'rowing', 'walking', 'hiit', 'swimming', 'treadmill', 'stationary_cycling', 'incline_walking', 'stair_climber', 'elliptical'].map(type => (
                    <Button
                      key={type}
                      variant={timerType === type ? 'secondary' : 'outline'}
                      size="sm"
                      className="flex flex-col items-center gap-1 p-3 h-auto"
                      onClick={() => setTimerType(type)}
                    >
                      {typeIcons[type]}
                      <span className="text-xs capitalize">{type.replace('_', ' ')}</span>
                    </Button>
                  ))}
                </div>
              </div>

              {/* Session Name */}
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-2">Session Name</label>
                <Input
                  value={timerName}
                  onChange={(e) => setTimerName(e.target.value)}
                  placeholder="e.g., Morning Run"
                />
              </div>

              {/* Duration */}
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-2">Duration</label>
                <Input
                  type="number"
                  value={timerSeconds}
                  onChange={(e) => setTimerSeconds(parseInt(e.target.value) || 0)}
                  placeholder="Duration in seconds"
                />
                <p className="text-xs text-text-muted mt-1">{formatDuration(timerSeconds)}</p>
              </div>

              {/* Distance */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-2">Distance (km)</label>
                  <Input
                    type="number"
                    step="0.01"
                    value={timerDistance}
                    onChange={(e) => setTimerDistance(e.target.value)}
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-2">Speed (km/h)</label>
                  <Input
                    type="number"
                    step="0.1"
                    value={timerSpeed}
                    onChange={(e) => setTimerSpeed(e.target.value)}
                    placeholder="0.0"
                  />
                </div>
              </div>

              {/* Incline/Resistance */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-2">Incline %</label>
                  <Input
                    type="number"
                    step="0.5"
                    value={timerIncline}
                    onChange={(e) => setTimerIncline(e.target.value)}
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-2">Resistance Level</label>
                  <Input
                    type="number"
                    value={timerResistance}
                    onChange={(e) => setTimerResistance(e.target.value)}
                    placeholder="1-20"
                  />
                </div>
              </div>

              {/* Heart Rate */}
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-2">Avg HR (bpm)</label>
                  <Input
                    type="number"
                    value={timerAvgHr}
                    onChange={(e) => setTimerAvgHr(e.target.value)}
                    placeholder="140"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-2">Max HR (bpm)</label>
                  <Input
                    type="number"
                    value={timerMaxHr}
                    onChange={(e) => setTimerMaxHr(e.target.value)}
                    placeholder="165"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-2">Min HR (bpm)</label>
                  <Input
                    type="number"
                    value={timerMinHr}
                    onChange={(e) => setTimerMinHr(e.target.value)}
                    placeholder="110"
                  />
                </div>
              </div>

              {/* Save Button */}
              <Button variant="secondary" size="lg" className="w-full" onClick={handleSaveSession} disabled={timerSeconds === 0}>
                Save Session
              </Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}