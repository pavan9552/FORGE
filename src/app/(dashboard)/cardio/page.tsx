'use client';

import { motion } from 'framer-motion';
import { useState, useEffect, useCallback, useRef } from 'react';
import { Activity, Plus, Calendar, Search, Clock, TrendingUp, Zap, Heart, MapPin, Wind, Flame, Droplets, Footprints, Play, Pause, RotateCcw, Square, Target, BarChart2, Dumbbell, AlertTriangle, Pencil, Trash2, X } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui';
import { Button } from '@/components/ui';
import { Badge } from '@/components/ui';
import { Input } from '@/components/ui';
import { cn } from '@/lib/utils';
import { toDateKey } from '@/lib/dates';
import { estimateCalories } from './met';

const ALL_TYPES = ['running', 'cycling', 'rowing', 'walking', 'hiit', 'swimming', 'treadmill', 'stationary_cycling', 'incline_walking', 'stair_climber', 'elliptical', 'custom'];
const FILTERS = ['All', 'Running', 'Cycling', 'Rowing', 'Swimming', 'Walking', 'HIIT', 'Treadmill', 'Incline Walking', 'Stationary Cycling', 'Stair Climber', 'Elliptical', 'Custom'];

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
  custom: <Activity className="w-5 h-5" />,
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
  custom: 'blue',
};

const typeLabel = (t: string) => t.replace(/_/g, ' ');

function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  if (mins >= 60) {
    const hours = Math.floor(mins / 60);
    return `${hours}h ${mins % 60}m`;
  }
  return `${mins}m ${secs}s`;
}

function formatClock(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

function formatPace(pace?: number | null): string {
  if (!pace || !Number.isFinite(pace) || pace <= 0) return '--';
  let mins = Math.floor(pace);
  let secs = Math.round((pace - mins) * 60);
  if (secs === 60) { mins += 1; secs = 0; }
  return `${mins}:${secs.toString().padStart(2, '0')}/km`;
}

function formatSpeed(speed?: number | null): string {
  if (!speed || !Number.isFinite(speed)) return '--';
  return `${speed.toFixed(1)} km/h`;
}

/** min/km from duration and distance, null when distance is 0/missing. */
function paceOf(durationSec: number, distanceKm?: number | null): number | null {
  if (!distanceKm || distanceKm <= 0 || durationSec <= 0) return null;
  return durationSec / 60 / distanceKm;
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
  notes?: string | null;
  completed: boolean;
}

interface PeriodStats {
  totalSessions: number;
  totalDuration: number;
  totalDistance: number;
  totalCalories: number;
  avgHeartRate: number;
  peakHeartRate?: number;
}

type Breakdown = Record<string, { count: number; totalDuration: number; totalDistance: number; totalCalories: number }>;

interface ProfileInfo { weight: number | null; age: number | null }

interface FormState {
  id: string | null;
  type: string;
  name: string;
  dateKey: string;
  /** Original timestamp; kept if the day is not changed so time-of-day isn't lost. */
  originalDate: string | null;
  hours: string;
  minutes: string;
  seconds: string;
  distance: string;
  speed: string;
  incline: string;
  resistance: string;
  calories: string;
  avgHr: string;
  maxHr: string;
  minHr: string;
  notes: string;
}

const emptyForm = (type = 'running'): FormState => ({
  id: null,
  type,
  name: '',
  dateKey: toDateKey(),
  originalDate: null,
  hours: '',
  minutes: '',
  seconds: '',
  distance: '',
  speed: '',
  incline: '',
  resistance: '',
  calories: '',
  avgHr: '',
  maxHr: '',
  minHr: '',
  notes: '',
});

function splitDuration(total: number) {
  return {
    hours: String(Math.floor(total / 3600) || ''),
    minutes: String(Math.floor((total % 3600) / 60) || ''),
    seconds: String(total % 60 || ''),
  };
}

const str = (v: number | null | undefined) => (v === null || v === undefined ? '' : String(v));

function sessionToForm(s: CardioSession): FormState {
  return {
    id: s.id,
    type: s.type,
    name: s.name ?? '',
    dateKey: toDateKey(new Date(s.date)),
    originalDate: s.date,
    ...splitDuration(s.duration),
    distance: str(s.distance),
    speed: str(s.speed),
    incline: str(s.incline),
    resistance: str(s.resistance),
    calories: str(s.calories),
    avgHr: str(s.avgHeartRate),
    maxHr: str(s.maxHeartRate),
    minHr: str(s.minHeartRate),
    notes: s.notes ?? '',
  };
}

async function readError(res: Response): Promise<string> {
  try {
    const data = await res.json();
    if (data?.error) return String(data.error);
  } catch { /* not JSON */ }
  return `Request failed (${res.status})`;
}

function ModalShell({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-bg-secondary rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 border-b border-border-primary">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-text-primary">{title}</h3>
            <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close">
              <X className="w-5 h-5" />
            </Button>
          </div>
        </div>
        {children}
      </motion.div>
    </motion.div>
  );
}

export default function CardioPage() {
  const [sessions, setSessions] = useState<CardioSession[]>([]);
  const [stats, setStats] = useState<{ week: PeriodStats | null; month: PeriodStats | null; all: PeriodStats | null }>({ week: null, month: null, all: null });
  const [typeBreakdown, setTypeBreakdown] = useState<Breakdown>({});
  const [profile, setProfile] = useState<ProfileInfo>({ weight: null, age: null });
  const [selectedType, setSelectedType] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'list' | 'timer' | 'stats'>('list');
  const [statsPeriod, setStatsPeriod] = useState<'week' | 'month' | 'all'>('week');

  // Log / edit form
  const [form, setForm] = useState<FormState | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Details modal
  const [detail, setDetail] = useState<CardioSession | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Live timer
  const [timerType, setTimerType] = useState('running');
  const [timerSpeed, setTimerSpeed] = useState('');
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const accumulatedMs = useRef(0);
  const runStartedAt = useRef<number | null>(null);
  const sessionStartedAt = useRef<Date | null>(null);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const params = new URLSearchParams();
      if (selectedType !== 'All') params.set('type', selectedType.toLowerCase().replace(/ /g, '_'));
      params.set('limit', '50');

      const [sessionsRes, weeklyRes, monthlyRes, allRes, breakdownRes, profilesRes] = await Promise.all([
        fetch(`/api/cardio?${params.toString()}`),
        fetch('/api/cardio?stats=weekly'),
        fetch('/api/cardio?stats=monthly'),
        fetch('/api/cardio?stats=all'),
        fetch('/api/cardio?typeBreakdown=true'),
        fetch('/api/profiles'),
      ]);

      const failed = [sessionsRes, weeklyRes, monthlyRes, allRes, breakdownRes].find(r => !r.ok);
      if (failed) throw new Error(await readError(failed));

      setSessions(await sessionsRes.json());
      setStats({ week: await weeklyRes.json(), month: await monthlyRes.json(), all: await allRes.json() });
      setTypeBreakdown(await breakdownRes.json());

      if (profilesRes.ok) {
        const data = await profilesRes.json();
        const active = (data.profiles ?? []).find((p: { id: string }) => p.id === data.activeProfileId) ?? data.profiles?.[0];
        setProfile({ weight: active?.weight ?? null, age: active?.age ?? null });
      }
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Failed to load cardio data');
    } finally {
      setIsLoading(false);
    }
  }, [selectedType]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Timer tick: derived from wall-clock so it stays accurate when the tab is throttled.
  useEffect(() => {
    if (!isTimerRunning) return;
    const tick = () => {
      const running = runStartedAt.current ? Date.now() - runStartedAt.current : 0;
      setTimerSeconds(Math.floor((accumulatedMs.current + running) / 1000));
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [isTimerRunning]);

  const speedNum = parseFloat(timerSpeed);
  const liveSpeed = Number.isFinite(speedNum) && speedNum > 0 ? speedNum : null;
  const liveDistance = liveSpeed ? (liveSpeed * timerSeconds) / 3600 : null;
  const liveCalories = profile.weight
    ? estimateCalories(timerType, timerSeconds / 60, profile.weight, liveSpeed)
    : null;

  const handleStartTimer = () => {
    if (!sessionStartedAt.current) sessionStartedAt.current = new Date();
    runStartedAt.current = Date.now();
    setIsTimerRunning(true);
  };

  const handlePauseTimer = () => {
    if (runStartedAt.current) accumulatedMs.current += Date.now() - runStartedAt.current;
    runStartedAt.current = null;
    setTimerSeconds(Math.floor(accumulatedMs.current / 1000));
    setIsTimerRunning(false);
  };

  const handleResetTimer = () => {
    accumulatedMs.current = 0;
    runStartedAt.current = null;
    sessionStartedAt.current = null;
    setIsTimerRunning(false);
    setTimerSeconds(0);
  };

  const handleStopTimer = () => {
    if (runStartedAt.current) accumulatedMs.current += Date.now() - runStartedAt.current;
    runStartedAt.current = null;
    setIsTimerRunning(false);
    const total = Math.floor(accumulatedMs.current / 1000);
    setTimerSeconds(total);
    if (total <= 0) return;
    const started = sessionStartedAt.current ?? new Date();
    setFormError(null);
    setForm({
      ...emptyForm(timerType),
      dateKey: toDateKey(started),
      originalDate: started.toISOString(),
      ...splitDuration(total),
      speed: liveSpeed ? String(liveSpeed) : '',
      distance: liveDistance ? liveDistance.toFixed(2) : '',
    });
  };

  const openCreate = (type = 'running') => {
    setFormError(null);
    setForm(emptyForm(type));
  };

  const openEdit = (s: CardioSession) => {
    setFormError(null);
    setDetail(null);
    setForm(sessionToForm(s));
  };

  const formDurationSec = form
    ? (parseInt(form.hours) || 0) * 3600 + (parseInt(form.minutes) || 0) * 60 + (parseInt(form.seconds) || 0)
    : 0;

  const handleSubmitForm = async () => {
    if (!form) return;
    setFormError(null);

    if (formDurationSec <= 0) {
      setFormError('Duration must be greater than 0');
      return;
    }
    const numOrNull = (v: string, label: string, min: number, max: number, int = false): number | null => {
      if (v.trim() === '') return null;
      const n = Number(v);
      if (!Number.isFinite(n) || n < min || n > max) throw new Error(`${label} must be between ${min} and ${max}`);
      return int ? Math.round(n) : n;
    };

    let payload: Record<string, unknown>;
    try {
      const keepOriginal = form.originalDate && toDateKey(new Date(form.originalDate)) === form.dateKey;
      payload = {
        type: form.type,
        name: form.name.trim() || null,
        date: keepOriginal ? form.originalDate : form.dateKey,
        duration: formDurationSec,
        distance: numOrNull(form.distance, 'Distance', 0, 1000),
        speed: numOrNull(form.speed, 'Speed', 0, 100),
        incline: numOrNull(form.incline, 'Incline', -10, 40),
        resistance: numOrNull(form.resistance, 'Resistance', 0, 50, true),
        calories: numOrNull(form.calories, 'Calories', 0, 10000, true),
        avgHeartRate: numOrNull(form.avgHr, 'Avg HR', 30, 250, true),
        maxHeartRate: numOrNull(form.maxHr, 'Max HR', 30, 250, true),
        minHeartRate: numOrNull(form.minHr, 'Min HR', 30, 250, true),
        notes: form.notes.trim() || null,
        completed: true,
      };
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Invalid input');
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch(form.id ? `/api/cardio/${form.id}` : '/api/cardio', {
        method: form.id ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        setFormError(await readError(res));
        return;
      }
      if (!form.id) handleResetTimer();
      setForm(null);
      fetchData();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Failed to save session');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (s: CardioSession) => {
    if (!window.confirm(`Delete "${s.name || typeLabel(s.type)}" from ${new Date(s.date).toLocaleDateString()}? This cannot be undone.`)) return;
    setActionError(null);
    try {
      const res = await fetch(`/api/cardio/${s.id}`, { method: 'DELETE' });
      if (!res.ok) {
        setActionError(await readError(res));
        return;
      }
      setDetail(null);
      fetchData();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Failed to delete session');
    }
  };

  const filteredSessions = sessions.filter(s => {
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return Boolean(s.name?.toLowerCase().includes(query) || s.type.toLowerCase().includes(query));
    }
    return true;
  });

  const displayStats = stats[statsPeriod];
  const breakdownTotalCalories = Object.values(typeBreakdown).reduce((a, b) => a + b.totalCalories, 0);
  const estimatedMaxHr = profile.age && profile.age > 0 ? 220 - profile.age : null;
  const hrZones = estimatedMaxHr
    ? [
        { name: 'Zone 1 · Recovery', lo: 0.5, hi: 0.6, color: 'blue' },
        { name: 'Zone 2 · Fat burn', lo: 0.6, hi: 0.7, color: 'green' },
        { name: 'Zone 3 · Aerobic', lo: 0.7, hi: 0.8, color: 'orange' },
        { name: 'Zone 4 · Threshold', lo: 0.8, hi: 0.9, color: 'red' },
        { name: 'Zone 5 · Max', lo: 0.9, hi: 1.0, color: 'purple' },
      ]
    : [];

  const formPace = form ? paceOf(formDurationSec, parseFloat(form.distance)) : null;
  const formEstimate = form && profile.weight && formDurationSec > 0
    ? estimateCalories(
        form.type,
        formDurationSec / 60,
        profile.weight,
        parseFloat(form.speed) > 0 ? parseFloat(form.speed) : parseFloat(form.distance) > 0 ? parseFloat(form.distance) / (formDurationSec / 3600) : null,
        parseFloat(form.incline) || null,
        parseInt(form.resistance) || null,
      )
    : null;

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
          <Button variant={activeTab === 'list' ? 'secondary' : 'ghost'} size="lg" onClick={() => setActiveTab('list')}>
            <Calendar className="w-5 h-5 mr-1" />
            Sessions
          </Button>
          <Button variant={activeTab === 'timer' ? 'secondary' : 'ghost'} size="lg" onClick={() => setActiveTab('timer')}>
            <Play className="w-5 h-5 mr-1" />
            Timer
          </Button>
          <Button variant={activeTab === 'stats' ? 'secondary' : 'ghost'} size="lg" onClick={() => setActiveTab('stats')}>
            <BarChart2 className="w-5 h-5 mr-1" />
            Stats
          </Button>
          <Button variant="secondary" size="lg" onClick={() => openCreate()}>
            <Plus className="w-5 h-5 mr-1" />
            Log Session
          </Button>
        </div>
      </motion.div>

      {loadError && (
        <div className="flex items-center justify-between gap-3 p-4 rounded-xl bg-accent-red-bg text-accent-red text-sm">
          <span>Couldn&apos;t load cardio data: {loadError}</span>
          <Button variant="ghost" size="sm" onClick={fetchData}>Retry</Button>
        </div>
      )}
      {actionError && !detail && (
        <div className="p-4 rounded-xl bg-accent-red-bg text-accent-red text-sm">{actionError}</div>
      )}

      {/* Timer Tab */}
      {activeTab === 'timer' && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="space-y-4"
        >
          <Card variant="hover">
            <CardContent className="p-6 space-y-4">
              <h3 className="text-lg font-bold text-text-primary">Live Timer</h3>
              <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
                {ALL_TYPES.map(type => (
                  <Button
                    key={type}
                    variant={timerType === type ? 'secondary' : 'outline'}
                    size="sm"
                    className="flex flex-col items-center gap-1 p-3 h-auto"
                    onClick={() => setTimerType(type)}
                  >
                    {typeIcons[type]}
                    <span className="text-xs capitalize">{typeLabel(type)}</span>
                  </Button>
                ))}
              </div>
              <div className="max-w-xs">
                <label className="block text-sm font-medium text-text-secondary mb-2">Speed (km/h, optional — used for live distance)</label>
                <Input type="number" step="0.1" min="0" value={timerSpeed} onChange={(e) => setTimerSpeed(e.target.value)} placeholder="e.g. 9.5" />
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm text-text-secondary capitalize">{typeLabel(timerType)}</span>
                <Badge variant={isTimerRunning ? 'green' : timerSeconds > 0 ? 'orange' : 'gray'} dot size="md">
                  {isTimerRunning ? 'Recording' : timerSeconds > 0 ? 'Paused' : 'Ready'}
                </Badge>
              </div>

              <div className="text-center">
                <span
                  style={{ fontSize: 'clamp(3rem, 10vw, 6rem)', fontWeight: 700, fontVariantNumeric: 'tabular-nums', fontFamily: 'monospace' }}
                  className="text-text-primary"
                >
                  {formatClock(timerSeconds)}
                </span>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center p-3 bg-bg-tertiary rounded-xl">
                  <p className="text-2xl font-bold text-text-primary">{liveDistance !== null ? liveDistance.toFixed(2) : '--'}</p>
                  <p className="text-xs text-text-muted">km</p>
                </div>
                <div className="text-center p-3 bg-bg-tertiary rounded-xl">
                  <p className="text-2xl font-bold text-text-primary">{formatPace(liveSpeed ? 60 / liveSpeed : null)}</p>
                  <p className="text-xs text-text-muted">pace</p>
                </div>
                <div className="text-center p-3 bg-bg-tertiary rounded-xl">
                  <p className="text-2xl font-bold text-text-primary">{formatSpeed(liveSpeed)}</p>
                  <p className="text-xs text-text-muted">speed</p>
                </div>
                <div className="text-center p-3 bg-bg-tertiary rounded-xl">
                  <p className="text-2xl font-bold text-text-primary">{liveCalories ?? '--'}</p>
                  <p className="text-xs text-text-muted">{profile.weight ? `kcal (est. @ ${profile.weight} kg)` : 'kcal — set weight in profile'}</p>
                </div>
              </div>

              <div className="flex items-center justify-center gap-4">
                {isTimerRunning ? (
                  <Button variant="secondary" size="xl" onClick={handlePauseTimer} className="w-16 h-16 rounded-full" aria-label="Pause">
                    <Pause className="w-7 h-7" />
                  </Button>
                ) : (
                  <Button variant="secondary" size="xl" onClick={handleStartTimer} className="w-16 h-16 rounded-full" aria-label={timerSeconds > 0 ? 'Resume' : 'Start'}>
                    <Play className="w-7 h-7" />
                  </Button>
                )}
                <Button variant="outline" size="lg" onClick={handleStopTimer} disabled={timerSeconds === 0 && !isTimerRunning} className="flex-1 max-w-xs">
                  <Square className="w-5 h-5 mr-2" />
                  Stop &amp; Save
                </Button>
                <Button variant="ghost" size="lg" onClick={handleResetTimer} aria-label="Reset">
                  <RotateCcw className="w-5 h-5" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Stats Tab */}
      {activeTab === 'stats' && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="space-y-6"
        >
          <div className="flex gap-2">
            {([['week', 'This Week'], ['month', 'This Month'], ['all', 'All Time']] as const).map(([key, label]) => (
              <Button key={key} variant={statsPeriod === key ? 'secondary' : 'ghost'} size="sm" onClick={() => setStatsPeriod(key)}>
                {label}
              </Button>
            ))}
          </div>

          {!displayStats ? (
            <p className="text-text-secondary">{isLoading ? 'Loading…' : 'No stats available.'}</p>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Total Sessions', value: String(displayStats.totalSessions), icon: <Target className="w-6 h-6 text-accent-blue" />, bg: 'bg-accent-blue-bg' },
                { label: 'Total Time', value: formatDuration(displayStats.totalDuration), icon: <Clock className="w-6 h-6 text-accent-green" />, bg: 'bg-accent-green-bg' },
                { label: 'Total Distance', value: `${displayStats.totalDistance.toFixed(1)} km`, icon: <MapPin className="w-6 h-6 text-accent-orange" />, bg: 'bg-accent-orange-bg' },
                { label: 'Calories Burned', value: displayStats.totalCalories.toLocaleString(), icon: <Flame className="w-6 h-6 text-accent-red" />, bg: 'bg-accent-red-bg' },
              ].map(card => (
                <Card key={card.label} variant="hover">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-sm font-medium text-text-secondary">{card.label}</p>
                        <p className="mt-1 text-3xl font-bold text-text-primary">{card.value}</p>
                      </div>
                      <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center', card.bg)}>{card.icon}</div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {Object.keys(typeBreakdown).length > 0 && (
            <Card variant="hover">
              <CardHeader>
                <h3 className="text-lg font-bold text-text-primary">Activity Breakdown <span className="text-sm font-normal text-text-muted">(all time)</span></h3>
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
                          <p className="font-medium text-text-primary capitalize">{typeLabel(type)}</p>
                          <p className="text-sm text-text-secondary">
                            {data.count} sessions • {formatDuration(data.totalDuration)} • {data.totalDistance.toFixed(1)} km • {data.totalCalories} kcal
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-accent-green">
                            {breakdownTotalCalories > 0 ? `${Math.round((data.totalCalories / breakdownTotalCalories) * 100)}%` : '--'}
                          </p>
                          <p className="text-xs text-text-muted">of calories</p>
                        </div>
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>
          )}

          <Card variant="hover">
            <CardHeader>
              <h3 className="text-lg font-bold text-text-primary">Heart Rate</h3>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-4 bg-bg-tertiary rounded-xl">
                  <p className="text-3xl font-bold text-accent-red">{displayStats && displayStats.avgHeartRate > 0 ? displayStats.avgHeartRate : '--'}</p>
                  <p className="text-sm text-text-secondary">Avg HR (bpm)</p>
                </div>
                <div className="text-center p-4 bg-bg-tertiary rounded-xl">
                  <p className="text-3xl font-bold text-accent-orange">{displayStats?.peakHeartRate ? displayStats.peakHeartRate : '--'}</p>
                  <p className="text-sm text-text-secondary">Peak HR (bpm)</p>
                </div>
              </div>
              {estimatedMaxHr ? (
                <div className="space-y-2">
                  <p className="text-sm text-text-secondary">Zones based on estimated max HR {estimatedMaxHr} bpm (220 − age {profile.age})</p>
                  {hrZones.map(z => (
                    <div key={z.name} className="flex items-center justify-between p-3 bg-bg-tertiary rounded-xl">
                      <span className={cn('text-sm font-medium', `text-accent-${z.color}`)}>{z.name}</span>
                      <span className="text-sm text-text-primary tabular-nums">
                        {Math.round(estimatedMaxHr * z.lo)}–{Math.round(estimatedMaxHr * z.hi)} bpm
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-text-muted">Heart-rate zones need your max HR — add your age to your profile to estimate it.</p>
              )}
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Sessions List Tab */}
      {activeTab === 'list' && (
        <>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4"
          >
            {FILTERS.map((type) => (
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
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="space-y-3"
          >
            {isLoading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <Card key={i} variant="hover" className="p-0 overflow-hidden animate-pulse">
                  <div className="flex flex-col md:flex-row p-4 md:p-5 gap-4">
                    <div className="w-14 h-14 rounded-xl bg-bg-tertiary flex-shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-bg-tertiary rounded w-3/4" />
                      <div className="h-3 bg-bg-tertiary rounded w-1/2" />
                    </div>
                  </div>
                </Card>
              ))
            ) : filteredSessions.length === 0 ? (
              <Card variant="hover" className="text-center py-12">
                <AlertTriangle className="w-12 h-12 text-text-muted mx-auto mb-4" />
                <p className="text-text-secondary">No cardio sessions found</p>
                <Button variant="secondary" size="sm" className="mt-4" onClick={() => openCreate()}>
                  <Plus className="w-4 h-4 mr-1" />
                  Log a Session
                </Button>
              </Card>
            ) : (
              filteredSessions.map((session) => {
                const pace = paceOf(session.duration, session.distance) ?? session.pace;
                const kcal = session.calories ?? session.estimatedCalories;
                return (
                  <Card key={session.id} variant="hover" className="p-0 overflow-hidden">
                    <div className="flex flex-col md:flex-row p-4 md:p-5 gap-4">
                      <div className={cn('w-14 h-14 rounded-xl flex items-center justify-center flex-shrink-0', `bg-accent-${typeColors[session.type] || 'blue'}-bg`)}>
                        {typeIcons[session.type] || <Activity className="w-5 h-5" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="font-bold text-text-primary capitalize">{session.name || typeLabel(session.type)}</h3>
                            <p className="mt-1 text-sm text-text-secondary">
                              {new Date(session.date).toLocaleDateString()} • <span className="capitalize">{typeLabel(session.type)}</span> • {formatDuration(session.duration)}
                              {session.distance ? ` • ${session.distance.toFixed(2)} km` : ''}
                            </p>
                          </div>
                          <Badge variant={session.completed ? 'green' : 'orange'} size="sm" dot>
                            {session.completed ? 'Completed' : 'Planned'}
                          </Badge>
                        </div>
                        <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-text-secondary">
                          {kcal != null && (
                            <span className="flex items-center gap-1">
                              <Flame className="w-4 h-4" />
                              {kcal} kcal{session.calories == null ? ' (est.)' : ''}
                            </span>
                          )}
                          {session.avgHeartRate != null && (
                            <span className="flex items-center gap-1"><Heart className="w-4 h-4" />Avg {session.avgHeartRate} bpm</span>
                          )}
                          {session.maxHeartRate != null && (
                            <span className="flex items-center gap-1"><TrendingUp className="w-4 h-4" />Max {session.maxHeartRate} bpm</span>
                          )}
                          {pace != null && (
                            <span className="flex items-center gap-1"><MapPin className="w-4 h-4" />{formatPace(pace)}</span>
                          )}
                          {session.speed != null && (
                            <span className="flex items-center gap-1"><Wind className="w-4 h-4" />{formatSpeed(session.speed)}</span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 md:ml-auto">
                        <Button variant="ghost" size="sm" onClick={() => { setActionError(null); setDetail(session); }}>
                          View Details
                        </Button>
                        <Button variant="secondary" size="sm" onClick={() => openEdit(session)} aria-label="Edit session">
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDelete(session)} aria-label="Delete session">
                          <Trash2 className="w-4 h-4 text-accent-red" />
                        </Button>
                      </div>
                    </div>
                  </Card>
                );
              })
            )}
          </motion.div>
        </>
      )}

      {/* Details Modal */}
      {detail && (
        <ModalShell title={detail.name || typeLabel(detail.type)} onClose={() => setDetail(null)}>
          <div className="p-6 space-y-3 text-sm">
            {[
              ['Type', <span key="t" className="capitalize">{typeLabel(detail.type)}</span>],
              ['Date', new Date(detail.date).toLocaleString()],
              ['Duration', formatDuration(detail.duration)],
              ['Distance', detail.distance ? `${detail.distance.toFixed(2)} km` : '--'],
              ['Pace', formatPace(paceOf(detail.duration, detail.distance) ?? detail.pace)],
              ['Speed', formatSpeed(detail.speed ?? (detail.distance ? detail.distance / (detail.duration / 3600) : null))],
              ['Incline', detail.incline != null ? `${detail.incline}%` : '--'],
              ['Resistance', detail.resistance != null ? String(detail.resistance) : '--'],
              ['Calories (entered)', detail.calories != null ? `${detail.calories} kcal` : '--'],
              ['Calories (estimated)', detail.estimatedCalories != null ? `${detail.estimatedCalories} kcal` : '--'],
              ['Heart rate (avg / max / min)', `${detail.avgHeartRate ?? '--'} / ${detail.maxHeartRate ?? '--'} / ${detail.minHeartRate ?? '--'} bpm`],
              ['Notes', detail.notes || '--'],
            ].map(([label, value]) => (
              <div key={String(label)} className="flex justify-between gap-4">
                <span className="text-text-secondary">{label}</span>
                <span className="text-text-primary text-right">{value}</span>
              </div>
            ))}
            {actionError && <p className="text-accent-red">{actionError}</p>}
            <div className="flex gap-3 pt-3">
              <Button variant="secondary" className="flex-1" onClick={() => openEdit(detail)}>
                <Pencil className="w-4 h-4 mr-2" />Edit
              </Button>
              <Button variant="danger" className="flex-1" onClick={() => handleDelete(detail)}>
                <Trash2 className="w-4 h-4 mr-2" />Delete
              </Button>
            </div>
          </div>
        </ModalShell>
      )}

      {/* Log / Edit Modal */}
      {form && (
        <ModalShell title={form.id ? 'Edit Cardio Session' : 'Log Cardio Session'} onClose={() => setForm(null)}>
          <div className="p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-2">Activity Type</label>
              <div className="grid grid-cols-3 gap-2">
                {ALL_TYPES.map(type => (
                  <Button
                    key={type}
                    variant={form.type === type ? 'secondary' : 'outline'}
                    size="sm"
                    className="flex flex-col items-center gap-1 p-3 h-auto"
                    onClick={() => setForm({ ...form, type })}
                  >
                    {typeIcons[type]}
                    <span className="text-xs capitalize">{typeLabel(type)}</span>
                  </Button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-2">Session Name</label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g., Morning Run" />
              </div>
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-2">Date</label>
                <Input type="date" value={form.dateKey} max={toDateKey()} onChange={(e) => setForm({ ...form, dateKey: e.target.value })} />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-text-secondary mb-2">Duration</label>
              <div className="grid grid-cols-3 gap-2">
                <Input type="number" min="0" value={form.hours} onChange={(e) => setForm({ ...form, hours: e.target.value })} placeholder="h" aria-label="Hours" />
                <Input type="number" min="0" max="59" value={form.minutes} onChange={(e) => setForm({ ...form, minutes: e.target.value })} placeholder="min" aria-label="Minutes" />
                <Input type="number" min="0" max="59" value={form.seconds} onChange={(e) => setForm({ ...form, seconds: e.target.value })} placeholder="sec" aria-label="Seconds" />
              </div>
              <p className="text-xs text-text-muted mt-1">{formatDuration(formDurationSec)}</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-2">Distance (km)</label>
                <Input type="number" step="0.01" min="0" value={form.distance} onChange={(e) => setForm({ ...form, distance: e.target.value })} placeholder="0.00" />
                <p className="text-xs text-text-muted mt-1">Pace {formatPace(formPace)}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-2">Speed (km/h)</label>
                <Input type="number" step="0.1" min="0" value={form.speed} onChange={(e) => setForm({ ...form, speed: e.target.value })} placeholder="0.0" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-2">Incline %</label>
                <Input type="number" step="0.5" value={form.incline} onChange={(e) => setForm({ ...form, incline: e.target.value })} placeholder="0" />
              </div>
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-2">Resistance Level</label>
                <Input type="number" min="0" value={form.resistance} onChange={(e) => setForm({ ...form, resistance: e.target.value })} placeholder="1-20" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-text-secondary mb-2">Calories (kcal, optional)</label>
              <Input type="number" min="0" value={form.calories} onChange={(e) => setForm({ ...form, calories: e.target.value })} placeholder={formEstimate != null ? `Estimated ${formEstimate}` : 'From your watch / machine'} />
              <p className="text-xs text-text-muted mt-1">
                {profile.weight
                  ? `Leave blank to use the estimate (${formEstimate ?? '--'} kcal at ${profile.weight} kg).`
                  : 'Set your weight in your profile to get calorie estimates.'}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-2">Avg HR</label>
                <Input type="number" value={form.avgHr} onChange={(e) => setForm({ ...form, avgHr: e.target.value })} placeholder="bpm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-2">Max HR</label>
                <Input type="number" value={form.maxHr} onChange={(e) => setForm({ ...form, maxHr: e.target.value })} placeholder="bpm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-text-secondary mb-2">Min HR</label>
                <Input type="number" value={form.minHr} onChange={(e) => setForm({ ...form, minHr: e.target.value })} placeholder="bpm" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-text-secondary mb-2">Notes</label>
              <Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Optional" />
            </div>

            {formError && <p className="text-sm text-accent-red">{formError}</p>}

            <Button variant="secondary" size="lg" className="w-full" onClick={handleSubmitForm} disabled={isSaving || formDurationSec <= 0}>
              {isSaving ? 'Saving…' : form.id ? 'Save Changes' : 'Save Session'}
            </Button>
          </div>
        </ModalShell>
      )}
    </div>
  );
}
