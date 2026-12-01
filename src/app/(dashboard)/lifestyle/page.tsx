'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Footprints, Droplets, Moon, Activity, Heart, Zap, Target, Flame, Star, Plus, Check, X, Edit, Trash2,
  ChevronDown, ChevronUp, GlassWater, Coffee, Utensils, Pill, StretchHorizontal, Smartphone, Sunrise, Sunset,
  Undo2, Minus, AlertCircle,
} from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui';
import { Button } from '@/components/ui';
import { Badge } from '@/components/ui';
import { Input } from '@/components/ui';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui';
import React from 'react';
import { cn } from '@/lib/utils';
import { toDateKey, parseDateKey, addDays, startOfLocalDay } from '@/lib/dates';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type IconType = any;

const habitIcons: Record<string, IconType> = {
  Footprints, Droplets, Moon, Target, Star, Activity, Flame, Smartphone, Pill, StretchHorizontal, Coffee, GlassWater, Utensils, Sunrise, Sunset,
};

const habitColors = ['green', 'blue', 'purple', 'red', 'orange', 'teal', 'pink'];

const WEEK_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface Profile {
  id: string;
  targetWater: number | null;
  targetSteps: number | null;
  targetSleep: number | null;
  targetProtein: number | null;
}

interface HabitCompletion { id?: string; date: string; count: number; notes?: string | null }

interface Habit {
  id: string;
  name: string;
  description?: string | null;
  frequency: string;
  targetCount: number;
  unit?: string | null;
  color?: string | null;
  icon?: string | null;
  isActive: boolean;
  reminderTime?: string | null;
  completions?: HabitCompletion[];
  streak?: number;
  completedToday?: boolean;
}

interface WaterEntry { id: string; date: string; amount: number; goal: number }
interface StepsEntry { id: string; date: string; steps: number; goal: number }
interface CreatineEntry { id: string; date: string; amount: number; taken: boolean }

interface SleepEntry {
  id: string;
  date: string;
  bedTime: string;
  wakeTime: string;
  duration: number;
  quality?: number | null;
  hrv?: number | null;
  rhr?: number | null;
  notes?: string | null;
}

interface SocialMeal {
  id: string;
  name: string;
  date: string;
  type?: string;
  estimatedCalories?: number;
  estimatedProtein?: number;
  estimatedCarbs?: number;
  estimatedFat?: number;
  location?: string;
  notes?: string;
  isCheatMeal: boolean;
}

interface CheckIn {
  id: string;
  date: string;
  mood?: number | null;
  energy?: number | null;
  stress?: number | null;
  soreness?: number | null;
  motivation?: number | null;
  appetite?: number | null;
  digestion?: number | null;
  readinessScore?: number | null;
  notes?: string | null;
}

type HabitFormData = {
  name: string;
  description: string;
  frequency: string;
  targetCount: number;
  unit: string;
  color: string;
  icon: string;
  reminderTime: string;
  isActive: boolean;
};

const CHECKIN_ITEMS = [
  { key: 'mood', label: 'Mood', icon: '😊', invert: false },
  { key: 'energy', label: 'Energy', icon: '⚡', invert: false },
  { key: 'stress', label: 'Stress', icon: '😰', invert: true },
  { key: 'soreness', label: 'Soreness', icon: '💪', invert: true },
  { key: 'motivation', label: 'Motivation', icon: '🎯', invert: false },
  { key: 'appetite', label: 'Appetite', icon: '🍽️', invert: false },
  { key: 'digestion', label: 'Digestion', icon: '🌱', invert: false },
] as const;

function predefinedHabits(profile: Profile | null) {
  return [
    { name: 'Workout Completed', description: 'Complete a workout session', frequency: 'daily', targetCount: 1, unit: 'times', icon: 'Activity', color: 'green' },
    { name: 'Protein Target', description: 'Hit daily protein goal', frequency: 'daily', targetCount: Math.round(profile?.targetProtein ?? 150), unit: 'g', icon: 'Target', color: 'red' },
    { name: 'Calories Target', description: 'Stay within calorie target', frequency: 'daily', targetCount: 1, unit: 'times', icon: 'Flame', color: 'orange' },
    { name: 'Steps Target', description: 'Hit daily steps goal', frequency: 'daily', targetCount: profile?.targetSteps ?? 10000, unit: 'steps', icon: 'Footprints', color: 'green' },
    { name: 'Water Target', description: 'Drink target water amount', frequency: 'daily', targetCount: Math.round(profile?.targetWater ?? 3), unit: 'liters', icon: 'Droplets', color: 'blue' },
    { name: 'Sleep Target', description: `Sleep ${profile?.targetSleep ?? 8}h`, frequency: 'daily', targetCount: 1, unit: 'times', icon: 'Moon', color: 'purple' },
    { name: 'Creatine', description: '5g daily creatine', frequency: 'daily', targetCount: 5, unit: 'g', icon: 'Pill', color: 'purple' },
    { name: 'Cardio Session', description: 'Complete cardio workout', frequency: 'weekly', targetCount: 3, unit: 'times', icon: 'Activity', color: 'red' },
    { name: 'Stretching', description: '15 min mobility work', frequency: 'weekly', targetCount: 3, unit: 'times', icon: 'StretchHorizontal', color: 'green' },
    { name: 'Mobility', description: 'Joint mobility routine', frequency: 'weekly', targetCount: 2, unit: 'times', icon: 'Sunrise', color: 'blue' },
  ];
}

const SOCIAL_MEAL_TYPES = [
  { value: 'party', label: 'Party', icon: '🎉' },
  { value: 'birthday', label: 'Birthday', icon: '🎂' },
  { value: 'wedding', label: 'Wedding', icon: '💒' },
  { value: 'restaurant', label: 'Restaurant', icon: '🍽️' },
  { value: 'travel', label: 'Travel', icon: '✈️' },
  { value: 'festival', label: 'Festival', icon: '🎪' },
  { value: 'social', label: 'Social Meal', icon: '👥' },
  { value: 'treat', label: 'Treat Meal', icon: '🍫' },
];

/* ------------------------------------------------------------------ */
/* API + date helpers                                                  */
/* ------------------------------------------------------------------ */

/** fetch wrapper: throws Error with the server's message when !res.ok. */
async function api<T>(url: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(url, {
    method: init?.method ?? 'GET',
    cache: 'no-store',
    headers: init?.body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  let data: unknown = null;
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) {
    const msg = data && typeof data === 'object' && 'error' in data ? String((data as { error: unknown }).error) : `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return data as T;
}

function errMsg(e: unknown) {
  return e instanceof Error ? e.message : 'Something went wrong';
}

/** Day key of a stored date (rows are stored at local midnight). */
function keyOf(date: string) {
  return toDateKey(new Date(date));
}

/** `yyyy-mm-ddThh:mm` in LOCAL time for datetime-local inputs. */
function toLocalInput(date: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${toDateKey(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function calculateStreak(completions: { date: string }[], todayKey: string): number {
  const keys = new Set(completions.map(c => keyOf(c.date)));
  let cursor = parseDateKey(todayKey)!;
  if (!keys.has(todayKey)) cursor = addDays(cursor, -1); // not done yet today: count from yesterday
  let streak = 0;
  while (keys.has(toDateKey(cursor))) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/** Values for the current Monday-Sunday week. */
function getWeeklyData<T extends { date: string }>(entries: T[], getValue: (e: T) => number, todayKey: string): number[] {
  const today = parseDateKey(todayKey) ?? startOfLocalDay();
  const monday = addDays(today, -((today.getDay() + 6) % 7));
  const byKey = new Map(entries.map(e => [keyOf(e.date), e]));
  return WEEK_LABELS.map((_, i) => {
    const e = byKey.get(toDateKey(addDays(monday, i)));
    return e ? getValue(e) : 0;
  });
}

function ErrorText({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p className="mt-2 text-sm text-accent-red flex items-start gap-1" role="alert">
      <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />{message}
    </p>
  );
}

/* ------------------------------------------------------------------ */
/* Presentational components                                           */
/* ------------------------------------------------------------------ */

function Sparkline({ data, color, height = 60, labels }: { data: number[]; color: string; height?: number; labels?: string[] }) {
  const max = data.length ? Math.max(...data) : 0;
  const width = 280;
  const base = height - 10;
  const stepX = data.length > 1 ? width / (data.length - 1) : 0;
  const yOf = (v: number) => base - (max > 0 ? (v / max) * (height - 20) : 0);

  return (
    <div>
      {max === 0 ? (
        <div className="w-full flex items-center justify-center text-xs text-text-muted" style={{ height }}>No data this week</div>
      ) : (
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full" style={{ height }} role="img" aria-hidden="true" preserveAspectRatio="none">
          <defs>
            <linearGradient id={`sparklineGradient${color}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={`var(--color-accent-${color})`} stopOpacity={0.3} />
              <stop offset="100%" stopColor={`var(--color-accent-${color})`} stopOpacity={0} />
            </linearGradient>
          </defs>
          <path
            d={`M 0 ${base} ${data.map((v, i) => `L ${i * stepX} ${yOf(v)}`).join(' ')} L ${(data.length - 1) * stepX} ${base} Z`}
            fill={`url(#sparklineGradient${color})`}
          />
          <polyline
            points={data.map((v, i) => `${i * stepX},${yOf(v)}`).join(' ')}
            fill="none" stroke={`var(--color-accent-${color})`} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
          />
          {data.map((v, i) => v > 0 && (
            <circle key={i} cx={i * stepX} cy={yOf(v)} r="3" fill={`var(--color-accent-${color})`} stroke="var(--color-bg-primary)" strokeWidth="1.5" />
          ))}
        </svg>
      )}
      {labels && (
        <div className="mt-1 flex justify-between text-[10px] text-text-muted">
          {labels.map(l => <span key={l}>{l}</span>)}
        </div>
      )}
    </div>
  );
}

const ACCENTS: Record<string, { text: string; bg: string; border: string }> = {
  green: { text: 'var(--color-accent-green)', bg: 'var(--color-accent-green-bg)', border: 'var(--color-accent-green-border)' },
  blue: { text: 'var(--color-accent-blue)', bg: 'var(--color-accent-blue-bg)', border: 'var(--color-accent-blue-border)' },
  orange: { text: 'var(--color-accent-orange)', bg: 'var(--color-accent-orange-bg)', border: 'var(--color-accent-orange-border)' },
  red: { text: 'var(--color-accent-red)', bg: 'var(--color-accent-red-bg)', border: 'var(--color-accent-red-border)' },
  purple: { text: '#A855F7', bg: 'rgba(168, 85, 247, 0.1)', border: 'rgba(168, 85, 247, 0.3)' },
  teal: { text: '#14B8A6', bg: 'rgba(20, 184, 166, 0.1)', border: 'rgba(20, 184, 166, 0.3)' },
  pink: { text: '#EC4899', bg: 'rgba(236, 72, 153, 0.1)', border: 'rgba(236, 72, 153, 0.3)' },
};

/** Named accent, or a hex color (as stored by older habits). */
function accentFor(color?: string | null) {
  if (color && /^#[0-9a-fA-F]{6}$/.test(color)) return { text: color, bg: `${color}1A`, border: `${color}4D` };
  return ACCENTS[color ?? ''] ?? ACCENTS.blue;
}

function MetricCard({
  label, current, target, unit, icon: Icon, color, weeklyData, footnote,
}: {
  label: string;
  current: number;
  target: number | null;
  unit: string;
  icon: IconType;
  color: string;
  weeklyData?: number[];
  footnote?: string;
}) {
  const progress = target && target > 0 ? Math.min((current / target) * 100, 100) : 0;
  const styles = accentFor(color);

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
      <Card variant="hover">
        <CardContent className="p-5">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: styles.bg }}>
              <Icon className="w-5 h-5" style={{ color: styles.text }} />
            </div>
            <div>
              <p className="text-xs font-medium text-text-muted uppercase tracking-wider">{label}</p>
              <p className="text-2xl font-bold text-text-primary">{current}{unit && <span className="text-sm font-normal text-text-muted ml-1">{unit}</span>}</p>
            </div>
          </div>
          {target ? (
            <>
              <div className="mt-3 h-1.5 bg-bg-tertiary rounded-full overflow-hidden">
                <motion.div initial={{ width: 0 }} animate={{ width: `${progress}%` }} transition={{ duration: 1, delay: 0.3, ease: 'easeOut' }} className="h-full rounded-full" style={{ backgroundColor: styles.text }} />
              </div>
              <p className="mt-2 text-xs text-text-muted">{target.toLocaleString()} {unit} target</p>
            </>
          ) : (
            <p className="mt-3 text-xs text-text-muted">{footnote ?? 'No target set'}</p>
          )}
          {weeklyData && (
            <div className="mt-4">
              <Sparkline data={weeklyData} color={color} height={50} />
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

function HabitCard({ habit, pending, onToggle, onEdit, onDelete }: {
  habit: Habit;
  pending: boolean;
  onToggle: (habit: Habit) => void;
  onEdit: (habit: Habit) => void;
  onDelete: (habit: Habit) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const Icon = habitIcons[habit.icon || 'Target'] || Target;
  const styles = accentFor(habit.color);
  const badgeVariant = (['green', 'blue', 'orange', 'red', 'purple'].includes(habit.color ?? '') ? habit.color : 'gray') as 'green';
  const streak = habit.streak || 0;
  const completedToday = habit.completedToday;
  const completions = habit.completions ?? [];

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
      <Card variant="hover" className="overflow-hidden">
        <CardContent className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: styles.bg }}>
                <Icon className="w-6 h-6" style={{ color: styles.text }} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="min-w-0">
                  <h3 className="truncate text-[15px] font-semibold text-text-primary">{habit.name}</h3>
                  {habit.description && <p className="truncate text-[13px] text-text-muted">{habit.description}</p>}
                </div>
                <p className="text-sm text-text-secondary">Target: {habit.targetCount} {habit.unit || 'times'} • {habit.frequency}</p>
                <div className="mt-2 flex items-center gap-2">
                  <span className={cn('text-xs font-medium', completedToday ? 'text-accent-green' : 'text-accent-orange')}>
                    {completedToday ? '✓ Completed today' : '○ Not done yet'}
                  </span>
                  <Badge variant={badgeVariant} size="sm">{streak} day streak</Badge>
                  {!habit.isActive && <Badge variant="gray" size="sm">Paused</Badge>}
                </div>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button variant={completedToday ? 'ghost' : 'secondary'} size="sm" className="h-8" disabled={pending} onClick={() => onToggle(habit)} aria-label={completedToday ? 'Mark not done' : 'Mark done'}>
                {pending ? '…' : completedToday ? <Check className="w-4 h-4" /> : 'Mark Done'}
              </Button>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => setExpanded(!expanded)} aria-label="Details">
                {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </Button>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => onEdit(habit)} aria-label="Edit habit">
                <Edit className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-accent-red" onClick={() => onDelete(habit)} aria-label="Delete habit">
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {expanded && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} className="mt-4 pt-4 border-t border-border-secondary">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><p className="text-text-muted">Frequency</p><p className="font-medium capitalize">{habit.frequency}</p></div>
                <div><p className="text-text-muted">Target</p><p className="font-medium">{habit.targetCount} {habit.unit || 'times'}</p></div>
                <div><p className="text-text-muted">Reminder</p><p className="font-medium">{habit.reminderTime ? habit.reminderTime.slice(0, 5) : 'None'}</p></div>
                <div><p className="text-text-muted">Status</p><p className="font-medium">{habit.isActive ? 'Active' : 'Paused'}</p></div>
              </div>
              {completions.length > 0 && (
                <div className="mt-4">
                  <p className="text-sm text-text-muted mb-2">Recent completions:</p>
                  <div className="flex flex-wrap gap-1">
                    {completions.slice(0, 14).map((c) => (
                      <span key={c.id ?? c.date} title={keyOf(c.date)} className="w-6 h-6 rounded flex items-center justify-center text-xs font-medium bg-accent-green-bg text-accent-green">
                        {new Date(c.date).getDate()}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

const EMPTY_HABIT: HabitFormData = { name: '', description: '', frequency: 'daily', targetCount: 1, unit: 'times', color: 'blue', icon: 'Target', reminderTime: '', isActive: true };

function HabitModal({ initial, onClose, onSubmit, templates }: {
  initial: Habit | null;
  onClose: () => void;
  onSubmit: (data: HabitFormData) => Promise<void>;
  templates: ReturnType<typeof predefinedHabits>;
}) {
  const isEdit = !!initial;
  const [mode, setMode] = useState<'custom' | 'predefined'>(isEdit ? 'custom' : 'predefined');
  const [formData, setFormData] = useState<HabitFormData>(() => initial ? {
    name: initial.name,
    description: initial.description ?? '',
    frequency: initial.frequency,
    targetCount: initial.targetCount,
    unit: initial.unit ?? '',
    color: initial.color ?? 'blue',
    icon: initial.icon ?? 'Target',
    reminderTime: initial.reminderTime ?? '',
    isActive: initial.isActive,
  } : EMPTY_HABIT);
  const [selectedPredefined, setSelectedPredefined] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pickTemplate = (name: string | null) => {
    setSelectedPredefined(name);
    const t = templates.find(h => h.name === name);
    if (t) setFormData({ ...EMPTY_HABIT, ...t, description: t.description ?? '' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) { setError('Name is required'); return; }
    if (!Number.isInteger(formData.targetCount) || formData.targetCount < 1) { setError('Target count must be a whole number ≥ 1'); return; }
    setSaving(true);
    setError(null);
    try {
      await onSubmit(formData);
      onClose();
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  const selectCls = 'w-full px-3 py-2 bg-bg-tertiary border border-border-secondary rounded-lg text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-blue';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-md bg-bg-secondary rounded-2xl border border-border-secondary overflow-hidden">
        <div className="p-4 border-b border-border-secondary flex items-center justify-between">
          <h2 className="text-xl font-bold text-text-primary">{isEdit ? 'Edit Habit' : 'Add Habit'}</h2>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close"><X className="w-5 h-5" /></Button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="p-4 border-b border-border-secondary max-h-[65vh] overflow-y-auto">
            <Tabs value={mode} onValueChange={(v: string) => setMode(v as 'custom' | 'predefined')} className="w-full">
              {!isEdit && (
                <TabsList className="grid grid-cols-2 bg-bg-tertiary p-1">
                  <TabsTrigger value="predefined" className="text-sm">Templates</TabsTrigger>
                  <TabsTrigger value="custom" className="text-sm">Custom</TabsTrigger>
                </TabsList>
              )}

              {!isEdit && (
                <TabsContent value="predefined" className="mt-4 max-h-60 overflow-y-auto">
                  <div className="grid gap-2">
                    {templates.map((h) => {
                      const s = accentFor(h.color);
                      return (
                        <Button
                          key={h.name}
                          variant={selectedPredefined === h.name ? 'primary' : 'outline'}
                          className="w-full justify-start gap-3 text-left h-14 px-3"
                          type="button"
                          onClick={() => pickTemplate(selectedPredefined === h.name ? null : h.name)}
                        >
                          <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ backgroundColor: s.bg }}>
                            {habitIcons[h.icon] && React.createElement(habitIcons[h.icon], { className: 'w-5 h-5', style: { color: s.text } })}
                          </div>
                          <div className="flex-1 text-left">
                            <p className="font-medium text-text-primary">{h.name}</p>
                            <p className="text-xs text-text-muted">{h.targetCount} {h.unit} • {h.frequency}</p>
                          </div>
                          {selectedPredefined === h.name && <Check className="w-5 h-5 text-accent-green" />}
                        </Button>
                      );
                    })}
                  </div>
                </TabsContent>
              )}

              <TabsContent value="custom" className="mt-4 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1">Name</label>
                  <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="e.g., Morning Meditation" maxLength={100} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1">Description</label>
                  <Input value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="Optional description" maxLength={300} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-text-secondary mb-1">Frequency</label>
                    <select value={formData.frequency} onChange={(e) => setFormData({ ...formData, frequency: e.target.value })} className={selectCls}>
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="custom">Custom</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-text-secondary mb-1">Target Count</label>
                    <Input type="number" value={Number.isNaN(formData.targetCount) ? '' : formData.targetCount} onChange={(e) => setFormData({ ...formData, targetCount: parseInt(e.target.value) })} min="1" step="1" className="w-full" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-text-secondary mb-1">Unit</label>
                    <Input value={formData.unit} onChange={(e) => setFormData({ ...formData, unit: e.target.value })} placeholder="times" maxLength={30} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-text-secondary mb-1">Color</label>
                    <select value={formData.color} onChange={(e) => setFormData({ ...formData, color: e.target.value })} className={selectCls}>
                      {!habitColors.includes(formData.color) && <option value={formData.color}>{formData.color}</option>}
                      {habitColors.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1">Icon</label>
                  <select value={formData.icon} onChange={(e) => setFormData({ ...formData, icon: e.target.value })} className={selectCls}>
                    {Object.keys(habitIcons).map(key => <option key={key} value={key}>{key}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1">Reminder Time</label>
                  <Input type="time" value={formData.reminderTime} onChange={(e) => setFormData({ ...formData, reminderTime: e.target.value })} />
                </div>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={formData.isActive} onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })} className="w-4 h-4 rounded border-border-secondary text-accent-blue focus:ring-accent-blue" />
                  <span className="text-sm text-text-secondary">Active</span>
                </label>
              </TabsContent>
            </Tabs>
            <ErrorText message={error} />
          </div>

          <div className="p-4 flex justify-end gap-3">
            <Button variant="secondary" type="button" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={saving || (mode === 'predefined' && !selectedPredefined) || (mode === 'custom' && !formData.name.trim())}>
              {saving ? 'Saving…' : isEdit ? 'Save Changes' : mode === 'predefined' ? 'Add from Template' : 'Create Habit'}
            </Button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function AddSocialMealModal({ onClose, onSubmit }: {
  onClose: () => void;
  onSubmit: (data: Record<string, unknown>) => Promise<void>;
}) {
  const [formData, setFormData] = useState({
    name: '',
    date: toDateKey(),
    type: 'social',
    estimatedCalories: '',
    estimatedProtein: '',
    estimatedCarbs: '',
    estimatedFat: '',
    location: '',
    notes: '',
    isCheatMeal: false,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const optNum = (v: string, int = false) => {
    if (v.trim() === '') return undefined;
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0) throw new Error('Nutrition values must be non-negative numbers');
    return int ? Math.round(n) : n;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const typeLabel = SOCIAL_MEAL_TYPES.find(t => t.value === formData.type)?.label ?? 'Social Meal';
      const payload = {
        name: formData.name.trim() || typeLabel,
        date: formData.date,
        type: formData.type,
        estimatedCalories: optNum(formData.estimatedCalories, true),
        estimatedProtein: optNum(formData.estimatedProtein),
        estimatedCarbs: optNum(formData.estimatedCarbs),
        estimatedFat: optNum(formData.estimatedFat),
        location: formData.location.trim() || undefined,
        notes: formData.notes.trim() || undefined,
        isCheatMeal: formData.isCheatMeal,
      };
      setSaving(true);
      await onSubmit(payload);
      onClose();
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-md bg-bg-secondary rounded-2xl border border-border-secondary overflow-hidden">
        <div className="p-4 border-b border-border-secondary flex items-center justify-between">
          <h2 className="text-xl font-bold text-text-primary">Log Social Meal</h2>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close"><X className="w-5 h-5" /></Button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4 max-h-[70vh] overflow-y-auto">
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">Meal Type</label>
            <div className="grid grid-cols-4 gap-2">
              {SOCIAL_MEAL_TYPES.map(t => (
                <Button key={t.value} variant={formData.type === t.value ? 'primary' : 'outline'} type="button" className="h-20 flex-col gap-1 py-3" onClick={() => setFormData({ ...formData, type: t.value })}>
                  <span className="text-2xl">{t.icon}</span>
                  <span className="text-xs font-medium">{t.label}</span>
                </Button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">Custom Name</label>
            <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="e.g., Mom's Birthday Dinner" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Date</label>
              <Input type="date" value={formData.date} onChange={(e) => setFormData({ ...formData, date: e.target.value })} required />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Location</label>
              <Input value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })} placeholder="Restaurant, venue, etc." />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {([
              ['estimatedCalories', 'Calories (est.)', '500'],
              ['estimatedProtein', 'Protein (g)', '30'],
              ['estimatedCarbs', 'Carbs (g)', '50'],
              ['estimatedFat', 'Fat (g)', '20'],
            ] as const).map(([key, label, ph]) => (
              <div key={key}>
                <label className="block text-sm font-medium text-text-secondary mb-1">{label}</label>
                <Input type="number" min="0" step="any" value={formData[key]} onChange={(e) => setFormData({ ...formData, [key]: e.target.value })} placeholder={ph} />
              </div>
            ))}
          </div>

          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">Notes</label>
            <Input value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} placeholder="What did you eat? How did you feel?" />
          </div>

          <label className="flex items-center gap-2">
            <input type="checkbox" checked={formData.isCheatMeal} onChange={(e) => setFormData({ ...formData, isCheatMeal: e.target.checked })} className="w-4 h-4 rounded border-border-secondary text-accent-blue focus:ring-accent-blue" />
            <span className="text-sm text-text-secondary">Mark as treat/cheat meal (no guilt!)</span>
          </label>

          <ErrorText message={error} />
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" type="button" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Log Social Meal'}</Button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function WaterCard({ current, goal, canUndo, onAdd, onUndo, onSetGoal }: {
  current: number;
  goal: number;
  canUndo: boolean;
  onAdd: (liters: number) => Promise<void>;
  onUndo: () => Promise<void>;
  onSetGoal: (liters: number) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [customMl, setCustomMl] = useState('');
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalInput, setGoalInput] = useState(String(goal));

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try { await fn(); } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  };

  const addCustom = () => run(async () => {
    const ml = Number(customMl);
    if (!Number.isFinite(ml) || ml <= 0 || ml > 5000) throw new Error('Enter an amount between 1 and 5000 ml');
    await onAdd(ml / 1000);
    setCustomMl('');
  });

  const saveGoal = () => run(async () => {
    const g = Number(goalInput);
    if (!Number.isFinite(g) || g < 0.5 || g > 10) throw new Error('Goal must be between 0.5 and 10 L');
    await onSetGoal(g);
    setEditingGoal(false);
  });

  return (
    <Card variant="default">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-accent-blue-bg flex items-center justify-center">
            <Droplets className="w-5 h-5 text-accent-blue" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-bold text-text-primary">Water Intake</h3>
            {editingGoal ? (
              <div className="flex items-center gap-2 mt-1">
                <Input type="number" step="0.1" min="0.5" max="10" value={goalInput} onChange={(e) => setGoalInput(e.target.value)} className="h-8 w-20" aria-label="Daily water goal (liters)" />
                <span className="text-sm text-text-muted">L</span>
                <Button size="sm" className="h-8" disabled={busy} onClick={saveGoal}>Save</Button>
                <Button size="sm" variant="ghost" className="h-8" onClick={() => { setEditingGoal(false); setGoalInput(String(goal)); }}>Cancel</Button>
              </div>
            ) : (
              <p className="text-sm text-text-muted">
                {current.toFixed(2)}L / {goal}L
                <button type="button" className="ml-1 inline-flex min-h-[32px] items-center rounded-md px-2 text-accent-blue hover:underline" onClick={() => { setGoalInput(String(goal)); setEditingGoal(true); }}>Edit goal</button>
              </p>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="mb-4 h-4 bg-bg-tertiary rounded-full overflow-hidden">
          <div className="h-full bg-accent-blue rounded-full transition-all duration-500" style={{ width: `${goal > 0 ? Math.min((current / goal) * 100, 100) : 0}%` }} />
        </div>
        <div className="flex flex-wrap gap-2">
          {[0.25, 0.5, 1].map(amt => (
            <Button key={amt} variant="outline" size="sm" disabled={busy} onClick={() => run(() => onAdd(amt))} className="h-10 px-3">
              +{amt >= 1 ? `${amt}L` : `${amt * 1000}ml`}
            </Button>
          ))}
          <Button variant="ghost" size="sm" disabled={busy || current <= 0} onClick={() => run(() => onAdd(-0.25))} className="h-10 px-3" aria-label="Remove 250ml">
            <Minus className="w-4 h-4" />250ml
          </Button>
          {canUndo && (
            <Button variant="ghost" size="sm" disabled={busy} onClick={() => run(onUndo)} className="h-10 px-3">
              <Undo2 className="w-4 h-4" />Undo
            </Button>
          )}
        </div>
        <div className="mt-3 flex gap-2">
          <Input type="number" min="1" max="5000" placeholder="Custom ml" value={customMl} onChange={(e) => setCustomMl(e.target.value)} className="h-10" aria-label="Custom amount in ml" />
          <Button variant="secondary" size="sm" className="h-10" disabled={busy || !customMl} onClick={addCustom}>Add</Button>
        </div>
        <ErrorText message={error} />
      </CardContent>
    </Card>
  );
}

function StepsCard({ today, goal, onSave }: { today: StepsEntry | null; goal: number; onSave: (steps: number) => Promise<void> }) {
  const [value, setValue] = useState(today ? String(today.steps) : '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(value);
    if (!Number.isInteger(n) || n < 0 || n > 200000) { setError('Enter a whole number between 0 and 200,000'); return; }
    setBusy(true);
    setError(null);
    try { await onSave(n); } catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };

  const current = today?.steps ?? 0;
  return (
    <Card variant="default">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-accent-green-bg flex items-center justify-center"><Footprints className="w-5 h-5 text-accent-green" /></div>
          <div>
            <h3 className="text-lg font-bold text-text-primary">Steps Today</h3>
            <p className="text-sm text-text-muted">{current.toLocaleString()} / {goal.toLocaleString()}</p>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="mb-4 h-4 bg-bg-tertiary rounded-full overflow-hidden">
          <div className="h-full bg-accent-green rounded-full transition-all duration-500" style={{ width: `${goal > 0 ? Math.min((current / goal) * 100, 100) : 0}%` }} />
        </div>
        <form onSubmit={save} className="flex gap-2">
          <Input type="number" min="0" max="200000" step="1" placeholder="Total steps today" value={value} onChange={(e) => setValue(e.target.value)} className="h-10" aria-label="Total steps today" />
          <Button type="submit" size="sm" className="h-10" disabled={busy || value === ''}>{busy ? 'Saving…' : today ? 'Update' : 'Save'}</Button>
        </form>
        <ErrorText message={error} />
      </CardContent>
    </Card>
  );
}

function CreatineCard({ today, streak, onLog, onRemove }: {
  today: CreatineEntry | null;
  streak: number;
  onLog: (grams: number) => Promise<void>;
  onRemove: () => Promise<void>;
}) {
  const [grams, setGrams] = useState(today ? String(today.amount) : '5');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try { await fn(); } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  };

  const taken = !!today?.taken;
  return (
    <Card variant="default">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: ACCENTS.purple.bg }}><Pill className="w-5 h-5" style={{ color: ACCENTS.purple.text }} /></div>
          <div>
            <h3 className="text-lg font-bold text-text-primary">Creatine</h3>
            <p className="text-sm text-text-muted">{taken ? `✓ ${today!.amount}g taken today` : 'Not logged today'} • {streak} day streak</p>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex gap-2 items-center">
          <Input type="number" min="0.5" max="50" step="0.5" value={grams} onChange={(e) => setGrams(e.target.value)} className="h-10 w-24" aria-label="Creatine grams" />
          <span className="text-sm text-text-muted">g</span>
          <Button size="sm" className="h-10" disabled={busy} onClick={() => run(async () => {
            const g = Number(grams);
            if (!Number.isFinite(g) || g <= 0 || g > 50) throw new Error('Enter grams between 0.5 and 50');
            await onLog(g);
          })}>{taken ? 'Update' : 'Log'}</Button>
          {taken && <Button size="sm" variant="ghost" className="h-10" disabled={busy} onClick={() => run(onRemove)}>Undo</Button>}
        </div>
        <ErrorText message={error} />
      </CardContent>
    </Card>
  );
}

function SleepLogger({ todaySleep, targetSleep, onLog }: {
  todaySleep: SleepEntry | null;
  targetSleep: number;
  onLog: (data: { bedTime: string; wakeTime: string; quality: number; hrv: string; rhr: string; notes: string }) => Promise<void>;
}) {
  const [showForm, setShowForm] = useState(!todaySleep);
  const initialForm = () => {
    const wake = todaySleep ? new Date(todaySleep.wakeTime) : new Date();
    const bed = todaySleep ? new Date(todaySleep.bedTime) : new Date(wake.getTime() - targetSleep * 3600 * 1000);
    return {
      bedTime: toLocalInput(bed),
      wakeTime: toLocalInput(wake),
      quality: todaySleep?.quality || 7,
      hrv: todaySleep?.hrv ? String(todaySleep.hrv) : '',
      rhr: todaySleep?.rhr ? String(todaySleep.rhr) : '',
      notes: todaySleep?.notes || '',
    };
  };
  const [formData, setFormData] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onLog(formData);
      setShowForm(false);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  if (todaySleep && !showForm) {
    const bedTime = new Date(todaySleep.bedTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const wakeTime = new Date(todaySleep.wakeTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    return (
      <Card variant="default">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent-purple-bg flex items-center justify-center"><Moon className="w-5 h-5 text-accent-purple" /></div>
            <div>
              <h3 className="text-lg font-bold text-text-primary">Sleep</h3>
              <p className="text-sm text-text-muted">{todaySleep.duration.toFixed(1)}h of {targetSleep}h • {bedTime} - {wakeTime}</p>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="p-3 bg-bg-tertiary rounded-xl"><p className="text-2xl font-bold text-accent-purple">{todaySleep.quality ?? '--'}/10</p><p className="text-xs text-text-muted">Quality</p></div>
            <div className="p-3 bg-bg-tertiary rounded-xl"><p className="text-2xl font-bold text-accent-blue">{todaySleep.hrv ?? '--'}ms</p><p className="text-xs text-text-muted">HRV</p></div>
            <div className="p-3 bg-bg-tertiary rounded-xl"><p className="text-2xl font-bold text-accent-red">{todaySleep.rhr ?? '--'}bpm</p><p className="text-xs text-text-muted">RHR</p></div>
          </div>
          <Button variant="ghost" size="sm" className="w-full mt-3" onClick={() => { setFormData(initialForm()); setShowForm(true); }}>Edit Sleep</Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card variant="default">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-accent-purple-bg flex items-center justify-center"><Moon className="w-5 h-5 text-accent-purple" /></div>
          <div>
            <h3 className="text-lg font-bold text-text-primary">Sleep Log</h3>
            <p className="text-sm text-text-muted">Last night&apos;s sleep (target {targetSleep}h)</p>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Bed Time</label>
              <Input type="datetime-local" value={formData.bedTime} onChange={(e) => setFormData({ ...formData, bedTime: e.target.value })} required />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Wake Time</label>
              <Input type="datetime-local" value={formData.wakeTime} onChange={(e) => setFormData({ ...formData, wakeTime: e.target.value })} required />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">Quality: {formData.quality}/10</label>
            <input type="range" min="1" max="10" value={formData.quality} onChange={(e) => setFormData({ ...formData, quality: parseInt(e.target.value) })} className="w-full h-2 bg-bg-tertiary rounded-lg appearance-none accent-accent-purple" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">HRV (ms, optional)</label>
              <Input type="number" min="1" max="500" step="1" value={formData.hrv} onChange={(e) => setFormData({ ...formData, hrv: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Resting HR (optional)</label>
              <Input type="number" min="20" max="250" step="1" value={formData.rhr} onChange={(e) => setFormData({ ...formData, rhr: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">Notes</label>
            <Input value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} placeholder="How did you sleep?" />
          </div>
          <ErrorText message={error} />
          <div className="flex gap-2">
            <Button type="submit" className="flex-1" disabled={saving}>{saving ? 'Saving…' : 'Save Sleep'}</Button>
            {todaySleep && <Button type="button" variant="ghost" onClick={() => setShowForm(false)}>Cancel</Button>}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function CheckInModal({ initial, onClose, onSubmit }: {
  initial: CheckIn | null;
  onClose: () => void;
  onSubmit: (data: Record<string, number | string | null>) => Promise<void>;
}) {
  const [values, setValues] = useState<Record<string, number>>(() => Object.fromEntries(
    CHECKIN_ITEMS.map(i => [i.key, (initial?.[i.key as keyof CheckIn] as number | null | undefined) ?? 5])
  ));
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSubmit({ ...values, notes: notes.trim() || null });
      onClose();
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-md bg-bg-secondary rounded-2xl border border-border-secondary overflow-hidden">
        <div className="p-4 border-b border-border-secondary flex items-center justify-between">
          <h2 className="text-xl font-bold text-text-primary">Daily Check-in</h2>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close"><X className="w-5 h-5" /></Button>
        </div>
        <form onSubmit={submit} className="p-4 space-y-4 max-h-[70vh] overflow-y-auto">
          {CHECKIN_ITEMS.map(item => (
            <div key={item.key}>
              <label className="block text-sm font-medium text-text-secondary mb-1">
                {item.icon} {item.label}: {values[item.key]}/10 {item.invert && <span className="text-text-muted">(higher = worse)</span>}
              </label>
              <input type="range" min="1" max="10" value={values[item.key]} onChange={(e) => setValues({ ...values, [item.key]: parseInt(e.target.value) })} className="w-full h-2 bg-bg-tertiary rounded-lg appearance-none accent-accent-green" />
            </div>
          ))}
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">Notes</label>
            <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Anything notable today?" maxLength={1000} />
          </div>
          <ErrorText message={error} />
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" type="button" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save Check-in'}</Button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function ReadinessCard({ checkIn, onOpen }: { checkIn: CheckIn | null; onOpen: () => void }) {
  const header = (subtitle: string) => (
    <CardHeader className="pb-3">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-accent-green-bg flex items-center justify-center"><Zap className="w-5 h-5 text-accent-green" /></div>
        <div>
          <h3 className="text-lg font-bold text-text-primary">Readiness Score</h3>
          <p className="text-sm text-text-muted">{subtitle}</p>
        </div>
      </div>
    </CardHeader>
  );

  if (!checkIn || checkIn.readinessScore == null) {
    return (
      <Card variant="default">
        {header('Complete your daily check-in')}
        <CardContent className="text-center py-8">
          <div className="relative w-32 h-32 mx-auto mb-4">
            <svg className="w-full h-full transform -rotate-90">
              <circle cx="64" cy="64" r="50" fill="none" stroke="var(--color-border-primary)" strokeWidth="8" />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center"><span className="text-3xl font-bold text-text-primary">--</span></div>
          </div>
          <Button variant="secondary" size="sm" className="w-full" onClick={onOpen}>Log Check-in</Button>
        </CardContent>
      </Card>
    );
  }

  const score = checkIn.readinessScore;
  let color = 'green';
  let label = 'Ready to train hard';
  if (score < 50) { color = 'red'; label = 'Prioritize recovery'; }
  else if (score < 70) { color = 'orange'; label = 'Moderate training'; }
  else if (score < 85) { color = 'blue'; label = 'Good to train'; }
  const styles = ACCENTS[color];

  return (
    <Card variant="default">
      {header('From mood, energy, stress, soreness & more')}
      <CardContent className="text-center py-8">
        <div className="relative w-32 h-32 mx-auto mb-4">
          <svg className="w-full h-full transform -rotate-90">
            <circle cx="64" cy="64" r="50" fill="none" stroke="var(--color-border-primary)" strokeWidth="8" />
            <circle cx="64" cy="64" r="50" fill="none" stroke={styles.text} strokeWidth="8" strokeLinecap="round" strokeDasharray={2 * Math.PI * 50} strokeDashoffset={2 * Math.PI * 50 * (1 - score / 100)} />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-3xl font-bold" style={{ color: styles.text }}>{Math.round(score)}</span>
          </div>
        </div>
        <p className="text-sm text-text-muted">{label}</p>
        <div className="mt-4 grid grid-cols-7 gap-2 text-center text-xs">
          {CHECKIN_ITEMS.map(item => {
            const value = checkIn[item.key as keyof CheckIn] as number | null | undefined;
            // Score shown as "goodness" (stress/soreness inverted onto the same 1-10 scale).
            const good = value == null ? null : item.invert ? 11 - value : value;
            return (
              <div key={item.key} className="p-2 bg-bg-tertiary rounded-lg" title={value != null ? `${item.label}: ${value}/10` : undefined}>
                <span className="text-lg">{item.icon}</span>
                <div className="font-bold" style={{ color: good == null ? 'var(--color-text-muted)' : good >= 7 ? 'var(--color-accent-green)' : good >= 5 ? 'var(--color-accent-orange)' : 'var(--color-accent-red)' }}>
                  {value ?? '--'}/10
                </div>
                <span className="text-xs text-text-muted">{item.label}</span>
              </div>
            );
          })}
        </div>
        <Button variant="ghost" size="sm" className="w-full mt-3" onClick={onOpen}>Edit Check-in</Button>
      </CardContent>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

const avgNonZero = (arr: number[]) => {
  const xs = arr.filter(d => d > 0);
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
};

export default function LifestylePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [waterEntries, setWaterEntries] = useState<WaterEntry[]>([]);
  const [sleepEntries, setSleepEntries] = useState<SleepEntry[]>([]);
  const [socialMeals, setSocialMeals] = useState<SocialMeal[]>([]);
  const [checkIns, setCheckIns] = useState<CheckIn[]>([]);
  const [stepsEntries, setStepsEntries] = useState<StepsEntry[]>([]);
  const [creatineEntries, setCreatineEntries] = useState<CreatineEntry[]>([]);
  const [showAddHabit, setShowAddHabit] = useState(false);
  const [showAddSocialMeal, setShowAddSocialMeal] = useState(false);
  const [showCheckIn, setShowCheckIn] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [pendingHabits, setPendingHabits] = useState<Set<string>>(new Set());
  const [habitError, setHabitError] = useState<string | null>(null);
  const [loadErrors, setLoadErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [todayKey, setTodayKey] = useState('');
  // Water adds made in this session (liters), for "Undo".
  const [waterUndo, setWaterUndo] = useState<number[]>([]);

  useEffect(() => { setTodayKey(toDateKey()); }, []);

  const byToday = <T extends { date: string }>(arr: T[]) => (todayKey ? arr.find(e => keyOf(e.date) === todayKey) ?? null : null);
  const todayWater = byToday(waterEntries);
  const todaySleep = byToday(sleepEntries);
  const todayCheckIn = byToday(checkIns);
  const todaySteps = byToday(stepsEntries);
  const todayCreatine = byToday(creatineEntries);

  const zeros = [0, 0, 0, 0, 0, 0, 0];
  const weeklySteps = todayKey ? getWeeklyData(stepsEntries, e => e.steps, todayKey) : zeros;
  const weeklyWater = todayKey ? getWeeklyData(waterEntries, e => e.amount, todayKey) : zeros;
  const weeklySleep = todayKey ? getWeeklyData(sleepEntries, e => e.duration, todayKey) : zeros;
  const weeklyHrv = todayKey ? getWeeklyData(sleepEntries, e => e.hrv || 0, todayKey) : zeros;

  const targetWater = profile?.targetWater ?? 3;
  const targetSteps = profile?.targetSteps ?? 10000;
  const targetSleep = profile?.targetSleep ?? 8;
  const waterGoal = todayWater?.goal ?? targetWater;

  const creatineStreak = todayKey ? calculateStreak(creatineEntries.filter(c => c.taken), todayKey) : 0;

  const processedHabits = habits.map(h => {
    const completions = h.completions ?? [];
    return {
      ...h,
      completions,
      streak: todayKey ? calculateStreak(completions, todayKey) : 0,
      completedToday: todayKey ? completions.some(c => keyOf(c.date) === todayKey) : false,
    };
  }).sort((a, b) => {
    if (a.completedToday !== b.completedToday) return a.completedToday ? -1 : 1;
    return (b.streak || 0) - (a.streak || 0);
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    const sources = [
      ['profile', '/api/profiles'],
      ['habits', '/api/habits?activeOnly=false'],
      ['water', '/api/water?limit=30'],
      ['sleep', '/api/sleep?limit=30'],
      ['social meals', '/api/social-meals?limit=30'],
      ['check-ins', '/api/checkins?limit=30'],
      ['steps', '/api/steps?limit=30'],
      ['creatine', '/api/creatine?limit=60'],
    ] as const;
    const results = await Promise.allSettled(sources.map(([, url]) => api<unknown>(url)));
    const errors: string[] = [];
    results.forEach((r, i) => {
      if (r.status === 'rejected') errors.push(`Couldn't load ${sources[i][0]}: ${errMsg(r.reason)}`);
    });
    const val = <T,>(i: number, fallback: T): T => (results[i].status === 'fulfilled' ? (results[i] as PromiseFulfilledResult<T>).value ?? fallback : fallback);
    const pr = val<{ profiles?: Profile[]; activeProfileId?: string } | null>(0, null);
    setProfile(pr?.profiles?.find(p => p.id === pr.activeProfileId) ?? pr?.profiles?.[0] ?? null);
    setHabits(val<Habit[]>(1, []));
    setWaterEntries(val<WaterEntry[]>(2, []));
    setSleepEntries(val<SleepEntry[]>(3, []));
    setSocialMeals(val<SocialMeal[]>(4, []));
    setCheckIns(val<CheckIn[]>(5, []));
    setStepsEntries(val<StepsEntry[]>(6, []));
    setCreatineEntries(val<CreatineEntry[]>(7, []));
    setLoadErrors(errors);
    setLoading(false);
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const replaceByDay = <T extends { date: string }>(setter: React.Dispatch<React.SetStateAction<T[]>>, entry: T) => {
    const k = keyOf(entry.date);
    setter(prev => [entry, ...prev.filter(e => keyOf(e.date) !== k)]);
  };

  // ---- Habits ----
  const habitPayload = (d: HabitFormData) => ({
    name: d.name.trim(),
    description: d.description.trim() || null,
    frequency: d.frequency,
    targetCount: d.targetCount,
    unit: d.unit.trim() || null,
    color: d.color,
    icon: d.icon,
    reminderTime: d.reminderTime || null,
    isActive: d.isActive,
  });

  const handleAddHabit = async (data: HabitFormData) => {
    const result = await api<Habit>('/api/habits', { method: 'POST', body: habitPayload(data) });
    setHabits(prev => [...prev, { ...result, completions: result.completions ?? [] }]);
  };

  const handleUpdateHabit = async (id: string, data: HabitFormData) => {
    const result = await api<Habit>(`/api/habits/${id}`, { method: 'PUT', body: habitPayload(data) });
    setHabits(prev => prev.map(h => h.id === id ? { ...result, completions: result.completions ?? h.completions ?? [] } : h));
  };

  const handleDeleteHabit = async (habit: Habit) => {
    if (!window.confirm(`Delete habit "${habit.name}" and its history?`)) return;
    setHabitError(null);
    try {
      await api(`/api/habits/${habit.id}`, { method: 'DELETE' });
      setHabits(prev => prev.filter(h => h.id !== habit.id));
    } catch (e) {
      setHabitError(`Couldn't delete "${habit.name}": ${errMsg(e)}`);
    }
  };

  const handleToggleHabit = async (habit: Habit) => {
    if (!todayKey || pendingHabits.has(habit.id)) return;
    const done = (habit.completions ?? []).some(c => keyOf(c.date) === todayKey);
    setPendingHabits(prev => new Set(prev).add(habit.id));
    setHabitError(null);
    try {
      if (done) {
        await api(`/api/habits/${habit.id}/complete?date=${todayKey}`, { method: 'DELETE' });
        setHabits(prev => prev.map(h => h.id === habit.id
          ? { ...h, completions: (h.completions ?? []).filter(c => keyOf(c.date) !== todayKey) } : h));
      } else {
        const completion = await api<HabitCompletion>(`/api/habits/${habit.id}/complete`, { method: 'POST', body: { date: todayKey, count: habit.targetCount } });
        setHabits(prev => prev.map(h => h.id === habit.id
          ? { ...h, completions: [completion, ...(h.completions ?? []).filter(c => keyOf(c.date) !== todayKey)] } : h));
      }
    } catch (e) {
      setHabitError(`Couldn't update "${habit.name}": ${errMsg(e)}`);
    } finally {
      setPendingHabits(prev => { const n = new Set(prev); n.delete(habit.id); return n; });
    }
  };

  // ---- Water ----
  const handleAddWater = async (liters: number) => {
    const result = await api<WaterEntry>('/api/water', { method: 'POST', body: { date: todayKey, delta: liters } });
    replaceByDay(setWaterEntries, result);
    if (liters > 0) setWaterUndo(prev => [...prev, liters]);
  };

  const handleUndoWater = async () => {
    const last = waterUndo[waterUndo.length - 1];
    if (last === undefined) return;
    const result = await api<WaterEntry>('/api/water', { method: 'POST', body: { date: todayKey, delta: -last } });
    replaceByDay(setWaterEntries, result);
    setWaterUndo(prev => prev.slice(0, -1));
  };

  const handleSetWaterGoal = async (liters: number) => {
    if (!profile) throw new Error('No active profile loaded');
    const updated = await api<Profile>(`/api/profiles/${profile.id}`, { method: 'PUT', body: { targetWater: liters } });
    setProfile(prev => prev ? { ...prev, targetWater: updated.targetWater ?? liters } : prev);
    const entry = await api<WaterEntry>('/api/water', { method: 'POST', body: { date: todayKey, goal: liters } });
    replaceByDay(setWaterEntries, entry);
  };

  // ---- Steps ----
  const handleSaveSteps = async (steps: number) => {
    const result = await api<StepsEntry>('/api/steps', { method: 'POST', body: { date: todayKey, steps } });
    replaceByDay(setStepsEntries, result);
  };

  // ---- Creatine ----
  const handleLogCreatine = async (grams: number) => {
    const result = await api<CreatineEntry>('/api/creatine', { method: 'POST', body: { date: todayKey, amount: grams, taken: true } });
    replaceByDay(setCreatineEntries, result);
  };

  const handleRemoveCreatine = async () => {
    if (!todayCreatine) return;
    await api(`/api/creatine/${todayCreatine.id}`, { method: 'DELETE' });
    setCreatineEntries(prev => prev.filter(c => c.id !== todayCreatine.id));
  };

  // ---- Sleep ----
  const handleLogSleep = async (data: { bedTime: string; wakeTime: string; quality: number; hrv: string; rhr: string; notes: string }) => {
    const bedTime = new Date(data.bedTime); // datetime-local value parses as local time
    const wakeTime = new Date(data.wakeTime);
    if (isNaN(bedTime.getTime()) || isNaN(wakeTime.getTime())) throw new Error('Enter valid bed and wake times');
    if (wakeTime <= bedTime) throw new Error('Wake time must be after bed time');
    const optInt = (v: string) => (v.trim() === '' ? null : Number(v));
    const result = await api<SleepEntry>('/api/sleep', {
      method: 'POST',
      body: {
        date: toDateKey(wakeTime), // sleep belongs to the day you woke up
        bedTime: bedTime.toISOString(),
        wakeTime: wakeTime.toISOString(),
        quality: data.quality,
        hrv: optInt(data.hrv),
        rhr: optInt(data.rhr),
        notes: data.notes.trim() || null,
      },
    });
    replaceByDay(setSleepEntries, result);
  };

  // ---- Check-in ----
  const handleSaveCheckIn = async (data: Record<string, number | string | null>) => {
    const result = await api<CheckIn>('/api/checkins', { method: 'POST', body: { ...data, date: todayKey } });
    replaceByDay(setCheckIns, result);
  };

  // ---- Social meals ----
  const handleAddSocialMeal = async (data: Record<string, unknown>) => {
    if (!parseDateKey(data.date)) throw new Error('Pick a valid date');
    // Send the local yyyy-mm-dd key; the server parses it as local midnight.
    const result = await api<SocialMeal>('/api/social-meals', { method: 'POST', body: data });
    setSocialMeals(prev => [result, ...prev]);
  };

  const templates = predefinedHabits(profile);

  if (loading) {
    return (
      <div className="p-4 md:p-6 lg:p-8 space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
          {[...Array(6)].map((_, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: i * 0.05 }}>
              <Card variant="default"><CardContent className="p-5 h-32"><div className="animate-pulse space-y-3"><div className="h-4 bg-bg-tertiary rounded w-1/3"></div><div className="h-8 bg-bg-tertiary rounded w-1/2"></div><div className="h-3 bg-bg-tertiary rounded w-full"></div></div></CardContent></Card>
            </motion.div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6">
      {showAddHabit && <HabitModal initial={null} onClose={() => setShowAddHabit(false)} onSubmit={handleAddHabit} templates={templates} />}
      {editingHabit && (
        <HabitModal key={editingHabit.id} initial={editingHabit} onClose={() => setEditingHabit(null)} onSubmit={(data) => handleUpdateHabit(editingHabit.id, data)} templates={templates} />
      )}
      {showAddSocialMeal && <AddSocialMealModal onClose={() => setShowAddSocialMeal(false)} onSubmit={handleAddSocialMeal} />}
      {showCheckIn && <CheckInModal initial={todayCheckIn} onClose={() => setShowCheckIn(false)} onSubmit={handleSaveCheckIn} />}

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold text-text-primary">Lifestyle</h1>
          <p className="mt-1 text-text-secondary">Daily habits, recovery, and wellness tracking</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="secondary" size="lg" onClick={() => setShowAddSocialMeal(true)}>
            <Utensils className="w-5 h-5" /><span>Log Social Meal</span>
          </Button>
          <Button variant="primary" size="lg" onClick={() => setShowAddHabit(true)}>
            <Plus className="w-5 h-5" /><span>Add Habit</span>
          </Button>
        </div>
      </motion.div>

      {loadErrors.length > 0 && (
        <Card variant="default" className="border border-accent-red">
          <CardContent className="p-4">
            {loadErrors.map(e => <ErrorText key={e} message={e} />)}
            <Button variant="ghost" size="sm" className="mt-2" onClick={loadData}>Retry</Button>
          </CardContent>
        </Card>
      )}

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard label="Steps" current={todaySteps?.steps || 0} target={todaySteps?.goal || targetSteps} unit="" icon={Footprints} color="green" />
        <MetricCard label="Water" current={Math.round((todayWater?.amount || 0) * 100) / 100} target={waterGoal} unit="L" icon={Droplets} color="blue" />
        <MetricCard label="Sleep" current={Math.round((todaySleep?.duration || 0) * 10) / 10} target={targetSleep} unit="h" icon={Moon} color="purple" />
        <MetricCard label="HRV" current={todaySleep?.hrv || 0} target={null} unit="ms" icon={Heart} color="red"
          footnote={weeklyHrv.some(v => v > 0) ? `Week avg ${Math.round(avgNonZero(weeklyHrv))} ms` : 'Log HRV with your sleep'} />
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.15 }} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {([
          { title: 'Weekly Steps', icon: Footprints, color: 'green', data: weeklySteps, fmt: (v: number) => Math.round(v).toLocaleString() },
          { title: 'Weekly Water', icon: Droplets, color: 'blue', data: weeklyWater, fmt: (v: number) => `${v.toFixed(1)}L` },
          { title: 'Weekly Sleep', icon: Moon, color: 'purple', data: weeklySleep, fmt: (v: number) => `${v.toFixed(1)}h` },
          { title: 'HRV Trend', icon: Heart, color: 'red', data: weeklyHrv, fmt: (v: number) => `${Math.round(v)}ms` },
        ]).map(({ title, icon: Icon, color, data, fmt }) => (
          <Card key={title} variant="default">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: accentFor(color).bg }}><Icon className="w-5 h-5" style={{ color: accentFor(color).text }} /></div>
                <div><h3 className="text-lg font-bold text-text-primary">{title}</h3><p className="text-sm text-text-muted">Avg: {fmt(avgNonZero(data))} • Best: {fmt(Math.max(...data))}</p></div>
              </div>
            </CardHeader>
            <CardContent><Sparkline data={data} color={color} height={80} labels={WEEK_LABELS} /></CardContent>
          </Card>
        ))}
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <WaterCard current={todayWater?.amount || 0} goal={waterGoal} canUndo={waterUndo.length > 0} onAdd={handleAddWater} onUndo={handleUndoWater} onSetGoal={handleSetWaterGoal} />
        <StepsCard key={`steps-${todaySteps?.id ?? 'none'}`} today={todaySteps} goal={todaySteps?.goal || targetSteps} onSave={handleSaveSteps} />
        <CreatineCard key={`creatine-${todayCreatine?.id ?? 'none'}`} today={todayCreatine} streak={creatineStreak} onLog={handleLogCreatine} onRemove={handleRemoveCreatine} />
        <SleepLogger key={`sleep-${todaySleep?.id ?? 'none'}`} todaySleep={todaySleep} targetSleep={targetSleep} onLog={handleLogSleep} />
        <ReadinessCard checkIn={todayCheckIn} onOpen={() => setShowCheckIn(true)} />
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.25 }}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-text-primary">Daily Habits</h2>
          <Button variant="ghost" size="sm" onClick={() => setShowAddHabit(true)}><Plus className="w-4 h-4 mr-1" />Add Habit</Button>
        </div>
        <ErrorText message={habitError} />
        {processedHabits.length === 0 ? (
          <Card variant="default" className="text-center py-12">
            <CardContent>
              <div className="w-16 h-16 rounded-full bg-bg-tertiary flex items-center justify-center mx-auto mb-4"><Target className="w-8 h-8 text-text-muted" /></div>
              <h3 className="text-lg font-bold text-text-primary mb-2">No habits yet</h3>
              <p className="text-text-muted mb-4">Build consistency with daily habits</p>
              <Button onClick={() => setShowAddHabit(true)}>Create Your First Habit</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {processedHabits.map((habit) => (
              <HabitCard
                key={habit.id}
                habit={habit}
                pending={pendingHabits.has(habit.id)}
                onToggle={handleToggleHabit}
                onEdit={(h) => setEditingHabit(h)}
                onDelete={handleDeleteHabit}
              />
            ))}
          </div>
        )}
      </motion.div>

      {socialMeals.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.3 }}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-text-primary">Recent Social Meals</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {socialMeals.slice(0, 6).map((meal, index) => (
              <motion.div key={meal.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.3 + index * 0.05 }}>
                <Card variant="hover" className={cn('border-l-4', meal.isCheatMeal ? 'border-accent-orange' : 'border-accent-blue')}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-2xl" style={{ backgroundColor: meal.isCheatMeal ? 'var(--color-accent-orange-bg)' : 'var(--color-accent-blue-bg)' }}>
                          {SOCIAL_MEAL_TYPES.find(t => t.value === meal.type)?.icon || '🍽️'}
                        </div>
                        <div>
                          <h3 className="font-bold text-text-primary">{meal.name}</h3>
                          <p className="text-sm text-text-muted">{new Date(meal.date).toLocaleDateString()} {meal.location ? `• ${meal.location}` : ''}</p>
                          {meal.estimatedCalories != null && (
                            <p className="text-xs text-text-secondary mt-1">
                              ~{meal.estimatedCalories} kcal
                              {meal.estimatedProtein != null && ` • ${meal.estimatedProtein}g protein`}
                              {meal.estimatedCarbs != null && ` • ${meal.estimatedCarbs}g carbs`}
                              {meal.estimatedFat != null && ` • ${meal.estimatedFat}g fat`}
                            </p>
                          )}
                          {meal.notes && <p className="text-xs text-text-muted mt-1 line-clamp-1">{meal.notes}</p>}
                        </div>
                      </div>
                      {meal.isCheatMeal && <Badge variant="orange" size="sm">Treat Meal</Badge>}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}
