'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Footprints, Droplets, Moon, Activity, Heart, TrendingUp, Zap, Target, BarChart2,
  Clock, Flame, Star, Plus, Check, X, Edit, Trash2, ChevronDown, ChevronUp,
  GlassWater, Coffee, Utensils, Pill, StretchHorizontal, Smartphone, Sunrise, Sunset
} from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui';
import { Button } from '@/components/ui';
import { Badge } from '@/components/ui';
import { Input } from '@/components/ui';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui';
import React from 'react';
import { cn } from '@/lib/utils';

const habitIcons: Record<string, any> = {
  Footprints, Droplets, Moon, Target, Star, Activity, Smartphone, Pill, StretchHorizontal, Coffee, GlassWater, Utensils, Sunrise, Sunset
};

const habitColors = ['green', 'blue', 'purple', 'red', 'orange', 'teal', 'pink', 'indigo', 'amber', 'emerald', 'violet', 'rose'];

interface LifestyleMetric {
  metricKey: string;
  label: string;
  current: number;
  target: number;
  unit: string;
  icon: any;
  color: string;
  trend?: string;
  trendLabel?: string;
  weeklyData?: number[];
  sparklineColor?: string;
}

interface Habit {
  id: string;
  name: string;
  description?: string;
  frequency: string;
  targetCount: number;
  unit?: string;
  color?: string;
  icon?: string;
  isActive: boolean;
  reminderTime?: string;
  completions: { date: string; count: number; notes?: string }[];
  streak?: number;
  completedToday?: boolean;
}

interface WaterEntry {
  id: string;
  date: string;
  amount: number;
  goal: number;
}

interface SleepEntry {
  id: string;
  date: string;
  bedTime: string;
  wakeTime: string;
  duration: number;
  quality?: number;
  deepSleep?: number;
  remSleep?: number;
  lightSleep?: number;
  awakeTime?: number;
  hrv?: number;
  rhr?: number;
  notes?: string;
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
  mood?: number;
  energy?: number;
  stress?: number;
  soreness?: number;
  motivation?: number;
  appetite?: number;
  digestion?: number;
  readinessScore?: number;
  notes?: string;
}

const PREDEFINED_HABITS = [
  { name: 'Workout Completed', description: 'Complete a workout session', frequency: 'daily', targetCount: 1, unit: 'times', icon: 'Activity', color: 'green' },
  { name: 'Protein Target', description: 'Hit daily protein goal', frequency: 'daily', targetCount: 180, unit: 'g', icon: 'Target', color: 'red' },
  { name: 'Calories Target', description: 'Stay within calorie target', frequency: 'daily', targetCount: 1, unit: 'times', icon: 'Flame', color: 'orange' },
  { name: 'Steps Target', description: 'Hit daily steps goal', frequency: 'daily', targetCount: 10000, unit: 'steps', icon: 'Footprints', color: 'green' },
  { name: 'Water Target', description: 'Drink target water amount', frequency: 'daily', targetCount: 3, unit: 'liters', icon: 'Droplets', color: 'blue' },
  { name: 'Sleep Target', description: 'Get 7-9 hours of sleep', frequency: 'daily', targetCount: 1, unit: 'times', icon: 'Moon', color: 'purple' },
  { name: 'Creatine', description: '5g daily creatine', frequency: 'daily', targetCount: 5, unit: 'g', icon: 'Pill', color: 'purple' },
  { name: 'Cardio Session', description: 'Complete cardio workout', frequency: 'weekly', targetCount: 3, unit: 'times', icon: 'Activity', color: 'red' },
  { name: 'Stretching', description: '15 min mobility work', frequency: 'weekly', targetCount: 3, unit: 'times', icon: 'StretchHorizontal', color: 'green' },
  { name: 'Mobility', description: 'Joint mobility routine', frequency: 'weekly', targetCount: 2, unit: 'times', icon: 'Sunrise', color: 'blue' },
];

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

async function fetchAPI<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function postAPI<T>(url: string, data: any): Promise<T | null> {
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function putAPI<T>(url: string, data: any): Promise<T | null> {
  try {
    const res = await fetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function deleteAPI(url: string): Promise<boolean> {
  try {
    const res = await fetch(url, { method: 'DELETE' });
    return res.ok;
  } catch {
    return false;
  }
}

function calculateStreak(completions: { date: string }[], todayStr: string): number {
  if (!completions.length) return 0;

  const sorted = [...completions].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  let streak = 0;
  let currentDate = new Date(todayStr);
  currentDate.setHours(0, 0, 0, 0);

  for (const completion of sorted) {
    const completionDate = new Date(completion.date);
    completionDate.setHours(0, 0, 0, 0);
    const diffDays = Math.floor((currentDate.getTime() - completionDate.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays === streak) {
      streak++;
      currentDate.setDate(currentDate.getDate() - 1);
    } else if (diffDays > streak) {
      break;
    }
  }

  return streak;
}

function isCompletedToday(completions: { date: string }[], todayStr: string): boolean {
  return completions.some(c => c.date.startsWith(todayStr));
}

function getWeeklyData<T extends { date: string; value?: number; amount?: number; duration?: number; steps?: number }>(
  entries: T[],
  getValue: (e: T) => number,
  todayStr: string
): { data: number[]; labels: string[] } {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const today = new Date(todayStr);
  const startOfWeek = new Date(today);
  startOfWeek.setDate(today.getDate() - today.getDay());
  startOfWeek.setHours(0, 0, 0, 0);

  const data: number[] = [];
  const labels: string[] = [];

  for (let i = 0; i < 7; i++) {
    const date = new Date(startOfWeek);
    date.setDate(startOfWeek.getDate() + i);
    const dateStr = date.toISOString().split('T')[0];

    const entry = entries.find(e => e.date.startsWith(dateStr));
    data.push(entry ? getValue(entry) : 0);
    labels.push(days[i]);
  }

  return { data, labels };
}

function Sparkline({ data, color, height = 60 }: { data: number[]; color: string; height?: number }) {
  if (!data.length || Math.max(...data) === 0) {
    return <div className="h-[60px] w-full" />;
  }

  const max = Math.max(...data);
  const min = Math.min(...data.filter(d => d > 0));
  const range = max - (min || 0) || 1;
  const width = 280;
  const stepX = width / (data.length - 1);

  const points = data.map((value, i) => {
    const x = i * stepX;
    const y = height - 10 - (value > 0 ? ((value - (min || 0)) / range) * (height - 20) : 0);
    return `${x} ${y}`;
  }).join(' ');

  const areaPoints = `M ${width} ${height - 10} ${points.split(' ').map((p, i) => i % 2 === 0 ? `L ${p}` : p).join(' ')} L 0 ${height - 10} Z`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-[60px]" role="img" aria-hidden="true">
      <defs>
        <linearGradient id={`sparklineGradient${color}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={`var(--color-accent-${color})`} stopOpacity={0.3} />
          <stop offset="100%" stopColor={`var(--color-accent-${color})`} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={areaPoints} fill={`url(#sparklineGradient${color})`} />
      <polyline points={points} fill="none" stroke={`var(--color-accent-${color})`} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      {data.map((value, i) => value > 0 && (
        <circle key={i} cx={i * stepX} cy={height - 10 - (value > 0 ? ((value - (min || 0)) / range) * (height - 20) : 0)} r="3" fill={`var(--color-accent-${color})`} stroke="var(--color-bg-primary)" strokeWidth="1.5" />
      ))}
    </svg>
  );
}

function MetricCard({
  label, current, target, unit, icon: Icon, color, trend, trendLabel, weeklyData, sparklineColor
}: {
  label: string;
  current: number;
  target: number;
  unit: string;
  icon: any;
  color: string;
  trend?: string;
  trendLabel?: string;
  weeklyData?: number[];
  sparklineColor?: string;
}) {
  const progress = Math.min((current / target) * 100, 100);
  const colorStyles = {
    green: { text: 'var(--color-accent-green)', bg: 'var(--color-accent-green-bg)', border: 'var(--color-accent-green-border)' },
    blue: { text: 'var(--color-accent-blue)', bg: 'var(--color-accent-blue-bg)', border: 'var(--color-accent-blue-border)' },
    orange: { text: 'var(--color-accent-orange)', bg: 'var(--color-accent-orange-bg)', border: 'var(--color-accent-orange-border)' },
    red: { text: 'var(--color-accent-red)', bg: 'var(--color-accent-red-bg)', border: 'var(--color-accent-red-border)' },
    purple: { text: '#A855F7', bg: 'rgba(168, 85, 247, 0.1)', border: 'rgba(168, 85, 247, 0.3)' },
    teal: { text: '#14B8A6', bg: 'rgba(20, 184, 166, 0.1)', border: 'rgba(20, 184, 166, 0.3)' },
    pink: { text: '#EC4899', bg: 'rgba(236, 72, 153, 0.1)', border: 'rgba(236, 72, 153, 0.3)' },
  };
  const styles = colorStyles[color as keyof typeof colorStyles] || colorStyles.blue;
  const sparkColor = sparklineColor || color;

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
      <Card variant="hover">
        <CardContent className="p-5">
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: styles.bg }}>
                  <Icon className="w-5 h-5" style={{ color: styles.text }} />
                </div>
                <div>
                  <p className="text-xs font-medium text-text-muted uppercase tracking-wider">{label}</p>
                  <div className="flex items-baseline gap-1">
                    <p className="text-2xl font-bold text-text-primary">{current}{unit && <span className="text-sm font-normal text-text-muted ml-1">{unit}</span>}</p>
                  </div>
                </div>
              </div>
              <div className="mt-3 h-1.5 bg-bg-tertiary rounded-full overflow-hidden">
                <motion.div initial={{ width: 0 }} animate={{ width: `${progress}%` }} transition={{ duration: 1, delay: 0.3, ease: 'easeOut' }} className="h-full rounded-full" style={{ backgroundColor: styles.text }} />
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-xs text-text-muted">{target} {unit} target</span>
                {trend && <span className="text-xs font-medium text-accent-green flex items-center gap-1">{trend} {trendLabel}</span>}
              </div>
            </div>
          </div>
          {weeklyData && (
            <div className="mt-4">
              <Sparkline data={weeklyData} color={sparkColor} height={50} />
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

function HabitCard({ habit, onToggle, onEdit, onDelete, predefinedHabits }: {
  habit: Habit;
  onToggle: (id: string) => void;
  onEdit: (habit: Habit) => void;
  onDelete: (id: string) => void;
  predefinedHabits: typeof PREDEFINED_HABITS;
}) {
  const [expanded, setExpanded] = useState(false);
  const Icon = habitIcons[habit.icon || 'Target'] || Target;
  const color = habit.color || 'blue';
  const colorStyles = {
    green: { bg: 'var(--color-accent-green-bg)', text: 'var(--color-accent-green)', border: 'var(--color-accent-green-border)' },
    blue: { bg: 'var(--color-accent-blue-bg)', text: 'var(--color-accent-blue)', border: 'var(--color-accent-blue-border)' },
    purple: { bg: 'rgba(168, 85, 247, 0.1)', text: '#A855F7', border: 'rgba(168, 85, 247, 0.3)' },
    red: { bg: 'var(--color-accent-red-bg)', text: 'var(--color-accent-red)', border: 'var(--color-accent-red-border)' },
    orange: { bg: 'var(--color-accent-orange-bg)', text: 'var(--color-accent-orange)', border: 'var(--color-accent-orange-border)' },
    teal: { bg: 'rgba(20, 184, 166, 0.1)', text: '#14B8A6', border: 'rgba(20, 184, 166, 0.3)' },
    pink: { bg: 'rgba(236, 72, 153, 0.1)', text: '#EC4899', border: 'rgba(236, 72, 153, 0.3)' },
  };
  const styles = colorStyles[color as keyof typeof colorStyles] || colorStyles.blue;
  const streak = habit.streak || 0;
  const completedToday = habit.completedToday;

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
      <Card variant="hover" className="overflow-hidden">
        <CardContent className="p-5">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: styles.bg }}>
                <Icon className="w-6 h-6" style={{ color: styles.text }} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-text-primary truncate">{habit.name}</h3>
                  {habit.description && <span className="text-xs text-text-muted px-2 py-0.5 rounded bg-bg-tertiary">{habit.description}</span>}
                </div>
                <p className="text-sm text-text-secondary">Target: {habit.targetCount} {habit.unit || 'times'} • {habit.frequency}</p>
                <div className="mt-2 flex items-center gap-2">
                  <span className={cn('text-xs font-medium', completedToday ? 'text-accent-green' : 'text-accent-orange')}>
                    {completedToday ? '✓ Completed today' : '○ Not done yet'}
                  </span>
                  <Badge variant={color as any} size="sm">{streak} day streak</Badge>
                  {!habit.isActive && <Badge variant="gray" size="sm">Paused</Badge>}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant={completedToday ? 'ghost' : 'secondary'}
                size="sm"
                className="h-8"
                onClick={() => onToggle(habit.id)}
              >
                {completedToday ? <Check className="w-4 h-4" /> : 'Mark Done'}
              </Button>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => setExpanded(!expanded)}>
                {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </Button>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => onEdit(habit)}>
                <Edit className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-accent-red" onClick={() => onDelete(habit.id)}>
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {expanded && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} className="mt-4 pt-4 border-t border-border-secondary">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-text-muted">Frequency</p>
                  <p className="font-medium capitalize">{habit.frequency}</p>
                </div>
                <div>
                  <p className="text-text-muted">Target</p>
                  <p className="font-medium">{habit.targetCount} {habit.unit || 'times'}</p>
                </div>
                <div>
                  <p className="text-text-muted">Reminder</p>
                  <p className="font-medium">{habit.reminderTime ? habit.reminderTime.slice(0, 5) : 'None'}</p>
                </div>
                <div>
                  <p className="text-text-muted">Status</p>
                  <p className="font-medium capitalize">{habit.isActive ? 'Active' : 'Paused'}</p>
                </div>
              </div>
              {habit.completions.length > 0 && (
                <div className="mt-4">
                  <p className="text-sm text-text-muted mb-2">Recent completions:</p>
                  <div className="flex flex-wrap gap-1">
                    {habit.completions.slice(0, 14).map((c, i) => (
                      <span key={i} className="w-6 h-6 rounded flex items-center justify-center text-xs font-medium bg-accent-green-bg text-accent-green">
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

function AddHabitModal({ isOpen, onClose, onSubmit, habits, predefinedHabits }: {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: any) => void;
  habits: Habit[];
  predefinedHabits: typeof PREDEFINED_HABITS;
}) {
  const [mode, setMode] = useState<'custom' | 'predefined'>('predefined');
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    frequency: 'daily',
    targetCount: 1,
    unit: 'times',
    color: 'blue',
    icon: 'Target',
    reminderTime: '',
    isActive: true,
  });
  const [selectedPredefined, setSelectedPredefined] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && mode === 'predefined' && !selectedPredefined) {
      setSelectedPredefined(predefinedHabits[0].name);
    }
  }, [isOpen, mode, selectedPredefined, predefinedHabits]);

  useEffect(() => {
    if (selectedPredefined) {
      const predefined = predefinedHabits.find(h => h.name === selectedPredefined);
      if (predefined) {
        setFormData({
          name: predefined.name,
          description: predefined.description || '',
          frequency: predefined.frequency,
          targetCount: predefined.targetCount,
          unit: predefined.unit,
          color: predefined.color,
          icon: predefined.icon,
          reminderTime: '',
          isActive: true,
        });
      }
    }
  }, [selectedPredefined, predefinedHabits]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ ...formData });
    onClose();
    setFormData({ name: '', description: '', frequency: 'daily', targetCount: 1, unit: 'times', color: 'blue', icon: 'Target', reminderTime: '', isActive: true });
    setSelectedPredefined(null);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-md bg-bg-secondary rounded-2xl border border-border-secondary overflow-hidden">
        <div className="p-4 border-b border-border-secondary flex items-center justify-between">
          <h2 className="text-xl font-bold text-text-primary">Add Habit</h2>
          <Button variant="ghost" size="sm" onClick={onClose}><X className="w-5 h-5" /></Button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="p-4 border-b border-border-secondary">
            <Tabs value={mode} onValueChange={(v: string) => setMode(v as 'custom' | 'predefined')} className="w-full">
              <TabsList className="grid grid-cols-2 bg-bg-tertiary p-1">
                <TabsTrigger value="predefined" className="text-sm">Templates</TabsTrigger>
                <TabsTrigger value="custom" className="text-sm">Custom</TabsTrigger>
              </TabsList>

              <TabsContent value="predefined" className="mt-4 max-h-60 overflow-y-auto">
                <div className="grid gap-2">
                  {predefinedHabits.map((h, i) => (
                    <Button
                      key={h.name}
                      variant={selectedPredefined === h.name ? 'primary' : 'outline'}
                      className="w-full justify-start gap-3 text-left h-14 px-3"
                      type="button"
                      onClick={() => setSelectedPredefined(selectedPredefined === h.name ? null : h.name)}
                    >
                      <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ backgroundColor: `var(--color-accent-${h.color}-bg)` }}>
                        {habitIcons[h.icon] && React.createElement(habitIcons[h.icon], { className: "w-5 h-5", style: { color: `var(--color-accent-${h.color})` } })}
                      </div>
                      <div className="flex-1 text-left">
                        <p className="font-medium text-text-primary">{h.name}</p>
                        <p className="text-xs text-text-muted">{h.targetCount} {h.unit} • {h.frequency}</p>
                      </div>
                      {selectedPredefined === h.name && <Check className="w-5 h-5 text-accent-green" />}
                    </Button>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="custom" className="mt-4 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1">Name</label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g., Morning Meditation"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1">Description</label>
                  <Input
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Optional description"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-text-secondary mb-1">Frequency</label>
                    <select
                      value={formData.frequency}
                      onChange={(e) => setFormData({ ...formData, frequency: e.target.value })}
                      className="w-full px-3 py-2 bg-bg-tertiary border border-border-secondary rounded-lg text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-blue"
                    >
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="custom">Custom</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-text-secondary mb-1">Target Count</label>
                    <Input
                      type="number"
                      value={formData.targetCount}
                      onChange={(e) => setFormData({ ...formData, targetCount: parseInt(e.target.value) })}
                      min="1"
                      className="w-full"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-text-secondary mb-1">Unit</label>
                    <Input
                      value={formData.unit}
                      onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                      placeholder="times"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-text-secondary mb-1">Color</label>
                    <select
                      value={formData.color}
                      onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                      className="w-full px-3 py-2 bg-bg-tertiary border border-border-secondary rounded-lg text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-blue"
                    >
                      {habitColors.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1">Icon</label>
                  <select
                    value={formData.icon}
                    onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                    className="w-full px-3 py-2 bg-bg-tertiary border border-border-secondary rounded-lg text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-blue"
                  >
                    {Object.keys(habitIcons).map(key => <option key={key} value={key}>{key}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1">Reminder Time</label>
                  <Input
                    type="time"
                    value={formData.reminderTime}
                    onChange={(e) => setFormData({ ...formData, reminderTime: e.target.value })}
                  />
                </div>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="w-4 h-4 rounded border-border-secondary text-accent-blue focus:ring-accent-blue"
                  />
                  <span className="text-sm text-text-secondary">Active</span>
                </label>
              </TabsContent>
            </Tabs>
          </div>

          <div className="p-4 flex justify-end gap-3">
            <Button variant="secondary" type="button" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={mode === 'predefined' && !selectedPredefined || mode === 'custom' && !formData.name}>
              {mode === 'predefined' ? 'Add from Template' : 'Create Habit'}
            </Button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function AddSocialMealModal({ isOpen, onClose, onSubmit }: {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: any) => void;
}) {
  const [formData, setFormData] = useState({
    name: '',
    date: new Date().toISOString().split('T')[0],
    type: 'social',
    estimatedCalories: '',
    estimatedProtein: '',
    estimatedCarbs: '',
    estimatedFat: '',
    location: '',
    notes: '',
    isCheatMeal: false,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      ...formData,
      estimatedCalories: formData.estimatedCalories ? parseInt(formData.estimatedCalories) : undefined,
      estimatedProtein: formData.estimatedProtein ? parseFloat(formData.estimatedProtein) : undefined,
      estimatedCarbs: formData.estimatedCarbs ? parseFloat(formData.estimatedCarbs) : undefined,
      estimatedFat: formData.estimatedFat ? parseFloat(formData.estimatedFat) : undefined,
      isCheatMeal: formData.isCheatMeal,
    });
    onClose();
    setFormData({ name: '', date: new Date().toISOString().split('T')[0], type: 'social', estimatedCalories: '', estimatedProtein: '', estimatedCarbs: '', estimatedFat: '', location: '', notes: '', isCheatMeal: false });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-md bg-bg-secondary rounded-2xl border border-border-secondary overflow-hidden">
        <div className="p-4 border-b border-border-secondary flex items-center justify-between">
          <h2 className="text-xl font-bold text-text-primary">Log Social Meal</h2>
          <Button variant="ghost" size="sm" onClick={onClose}><X className="w-5 h-5" /></Button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4 max-h-[70vh] overflow-y-auto">
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">Meal Type</label>
            <div className="grid grid-cols-4 gap-2">
              {SOCIAL_MEAL_TYPES.map(t => (
                <Button
                  key={t.value}
                  variant={formData.type === t.value ? 'primary' : 'outline'}
                  type="button"
                  className="h-20 flex-col gap-1 py-3"
                  onClick={() => setFormData({ ...formData, type: t.value })}
                >
                  <span className="text-2xl">{t.icon}</span>
                  <span className="text-xs font-medium">{t.label}</span>
                </Button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">Custom Name</label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., Mom's Birthday Dinner"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Date</label>
              <Input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Location</label>
              <Input
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                placeholder="Restaurant, venue, etc."
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Calories (est.)</label>
              <Input
                type="number"
                value={formData.estimatedCalories}
                onChange={(e) => setFormData({ ...formData, estimatedCalories: e.target.value })}
                placeholder="500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Protein (g)</label>
              <Input
                type="number"
                step="0.1"
                value={formData.estimatedProtein}
                onChange={(e) => setFormData({ ...formData, estimatedProtein: e.target.value })}
                placeholder="30"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Carbs (g)</label>
              <Input
                type="number"
                step="0.1"
                value={formData.estimatedCarbs}
                onChange={(e) => setFormData({ ...formData, estimatedCarbs: e.target.value })}
                placeholder="50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Fat (g)</label>
              <Input
                type="number"
                step="0.1"
                value={formData.estimatedFat}
                onChange={(e) => setFormData({ ...formData, estimatedFat: e.target.value })}
                placeholder="20"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">Notes</label>
            <Input
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="What did you eat? How did you feel?"
            />
          </div>

          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={formData.isCheatMeal}
              onChange={(e) => setFormData({ ...formData, isCheatMeal: e.target.checked })}
              className="w-4 h-4 rounded border-border-secondary text-accent-blue focus:ring-accent-blue"
            />
            <span className="text-sm text-text-secondary">Mark as treat/cheat meal (no guilt!)</span>
          </label>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" type="button" onClick={onClose}>Cancel</Button>
            <Button type="submit">Log Social Meal</Button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function QuickAddWater({ current, goal, onAdd }: { current: number; goal: number; onAdd: (amount: number) => void }) {
  const amounts = [0.25, 0.5, 1, 0.1]; // 250ml, 500ml, 1L, custom

  return (
    <Card variant="default">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-accent-blue-bg flex items-center justify-center">
            <Droplets className="w-5 h-5 text-accent-blue" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-text-primary">Water Intake</h3>
            <p className="text-sm text-text-muted">{current.toFixed(1)}L / {goal}L</p>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="mb-4 h-4 bg-bg-tertiary rounded-full overflow-hidden">
          <div className="h-full bg-accent-blue rounded-full transition-all duration-500" style={{ width: `${Math.min((current / goal) * 100, 100)}%` }} />
        </div>
        <div className="flex flex-wrap gap-2">
          {amounts.slice(0, 3).map(amt => (
            <Button
              key={amt}
              variant="outline"
              size="sm"
              onClick={() => onAdd(amt)}
              className="h-10 px-3"
            >
              {amt >= 1 ? `${amt}L` : `${amt * 1000}ml`}
            </Button>
          ))}
          <Button variant="secondary" size="sm" onClick={() => onAdd(0.25)} className="h-10 px-3">
            +250ml
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function SleepLogger({ todaySleep, onLog }: { todaySleep: SleepEntry | null; onLog: (data: any) => void }) {
  const [showForm, setShowForm] = useState(!todaySleep);
  const [formData, setFormData] = useState({
    bedTime: todaySleep ? new Date(todaySleep.bedTime).toISOString().slice(0, 16) : new Date(Date.now() - 8 * 3600 * 1000).toISOString().slice(0, 16),
    wakeTime: todaySleep ? new Date(todaySleep.wakeTime).toISOString().slice(0, 16) : new Date().toISOString().slice(0, 16),
    quality: todaySleep?.quality || 7,
    notes: todaySleep?.notes || '',
  });

  if (todaySleep && !showForm) {
    const duration = todaySleep.duration.toFixed(1);
    const bedTime = new Date(todaySleep.bedTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const wakeTime = new Date(todaySleep.wakeTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    return (
      <Card variant="default">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent-purple-bg flex items-center justify-center">
              <Moon className="w-5 h-5 text-accent-purple" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-text-primary">Sleep</h3>
              <p className="text-sm text-text-muted">{duration}h • {bedTime} - {wakeTime}</p>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="p-3 bg-bg-tertiary rounded-xl">
              <p className="text-2xl font-bold text-accent-purple">{todaySleep.quality}/10</p>
              <p className="text-xs text-text-muted">Quality</p>
            </div>
            <div className="p-3 bg-bg-tertiary rounded-xl">
              <p className="text-2xl font-bold text-accent-blue">{todaySleep.hrv || '--'}ms</p>
              <p className="text-xs text-text-muted">HRV</p>
            </div>
            <div className="p-3 bg-bg-tertiary rounded-xl">
              <p className="text-2xl font-bold text-accent-red">{todaySleep.rhr || '--'}bpm</p>
              <p className="text-xs text-text-muted">RHR</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" className="w-full mt-3" onClick={() => setShowForm(true)}>Edit Sleep</Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card variant="default">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-accent-purple-bg flex items-center justify-center">
            <Moon className="w-5 h-5 text-accent-purple" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-text-primary">Sleep Log</h3>
            <p className="text-sm text-text-muted">Track your sleep for better recovery</p>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={(e) => { e.preventDefault(); onLog(formData); setShowForm(false); }} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Bed Time</label>
              <Input type="datetime-local" value={formData.bedTime} onChange={(e) => setFormData({ ...formData, bedTime: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Wake Time</label>
              <Input type="datetime-local" value={formData.wakeTime} onChange={(e) => setFormData({ ...formData, wakeTime: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">Quality: {formData.quality}/10</label>
            <input
              type="range"
              min="1"
              max="10"
              value={formData.quality}
              onChange={(e) => setFormData({ ...formData, quality: parseInt(e.target.value) })}
              className="w-full h-2 bg-bg-tertiary rounded-lg appearance-none accent-accent-purple"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-1">Notes</label>
            <Input value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} placeholder="How did you sleep?" />
          </div>
          <div className="flex gap-2">
            <Button type="submit" className="flex-1">Save Sleep</Button>
            <Button type="button" variant="ghost" onClick={() => setShowForm(false)}>Cancel</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function ReadinessCard({ checkIn }: { checkIn: CheckIn | null }) {
  if (!checkIn || !checkIn.readinessScore) {
    return (
      <Card variant="default">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent-green-bg flex items-center justify-center">
              <Zap className="w-5 h-5 text-accent-green" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-text-primary">Readiness Score</h3>
              <p className="text-sm text-text-muted">Complete daily check-in</p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="text-center py-8">
          <div className="relative w-32 h-32 mx-auto mb-4">
            <svg className="w-full h-full transform -rotate-90">
              <circle cx="64" cy="64" r="50" fill="none" stroke="var(--color-border-primary)" strokeWidth="8" />
              <circle cx="64" cy="64" r="50" fill="none" stroke="var(--color-accent-green)" strokeWidth="8" strokeLinecap="round" strokeDasharray={2 * Math.PI * 50} strokeDashoffset={2 * Math.PI * 50 * 0.5} />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-3xl font-bold text-text-primary">--</span>
            </div>
          </div>
          <Button variant="secondary" size="sm" className="w-full">Log Check-in</Button>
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

  const colorStyles = {
    green: { text: 'var(--color-accent-green)', bg: 'var(--color-accent-green-bg)' },
    blue: { text: 'var(--color-accent-blue)', bg: 'var(--color-accent-blue-bg)' },
    orange: { text: 'var(--color-accent-orange)', bg: 'var(--color-accent-orange-bg)' },
    red: { text: 'var(--color-accent-red)', bg: 'var(--color-accent-red-bg)' },
  };
  const styles = colorStyles[color as keyof typeof colorStyles];

  return (
    <Card variant="default">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-accent-green-bg flex items-center justify-center">
            <Zap className="w-5 h-5 text-accent-green" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-text-primary">Readiness Score</h3>
            <p className="text-sm text-text-muted">Based on sleep, HRV, mood, energy</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="text-center py-8">
        <div className="relative w-32 h-32 mx-auto mb-4">
          <svg className="w-full h-full transform -rotate-90">
            <circle cx="64" cy="64" r="50" fill="none" stroke="var(--color-border-primary)" strokeWidth="8" />
            <circle cx="64" cy="64" r="50" fill="none" stroke={styles.text} strokeWidth="8" strokeLinecap="round" strokeDasharray={2 * Math.PI * 50} strokeDashoffset={2 * Math.PI * 50 * (1 - score / 100)} />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-3xl font-bold text-text-primary" style={{ color: styles.text }}>{score}</span>
          </div>
        </div>
        <p className="text-sm text-text-muted">{label}</p>
        <div className="mt-4 grid grid-cols-7 gap-2 text-center text-xs">
          {[
            { key: 'mood', label: 'Mood', icon: '😊' },
            { key: 'energy', label: 'Energy', icon: '⚡' },
            { key: 'stress', label: 'Stress', icon: '😰', invert: true },
            { key: 'soreness', label: 'Soreness', icon: '💪', invert: true },
            { key: 'motivation', label: 'Motivation', icon: '🎯' },
            { key: 'appetite', label: 'Appetite', icon: '🍽️' },
            { key: 'digestion', label: 'Digestion', icon: '🌱' },
          ].map(item => {
            const value = checkIn[item.key as keyof CheckIn] as number || 0;
            const displayValue = item.invert ? 10 - value : value;
            return (
              <div key={item.key} className="p-2 bg-bg-tertiary rounded-lg">
                <span className="text-lg">{item.icon}</span>
                <div className="font-bold" style={{ color: displayValue >= 7 ? 'var(--color-accent-green)' : displayValue >= 5 ? 'var(--color-accent-orange)' : 'var(--color-accent-red)' }}>
                  {displayValue}/10
                </div>
                <span className="text-xs text-text-muted">{item.label}</span>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

export default function LifestylePage() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [waterEntries, setWaterEntries] = useState<WaterEntry[]>([]);
  const [sleepEntries, setSleepEntries] = useState<SleepEntry[]>([]);
  const [socialMeals, setSocialMeals] = useState<SocialMeal[]>([]);
  const [checkIns, setCheckIns] = useState<CheckIn[]>([]);
  const [stepsEntries, setStepsEntries] = useState<any[]>([]);
  const [showAddHabit, setShowAddHabit] = useState(false);
  const [showAddSocialMeal, setShowAddSocialMeal] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [loading, setLoading] = useState(true);
  const [todayStr, setTodayStr] = useState('');

  useEffect(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    setTodayStr(today.toISOString().split('T')[0]);
  }, []);

  const todayWater = todayStr ? waterEntries.find(w => w.date.startsWith(todayStr)) : undefined;
  const todaySleep = todayStr ? sleepEntries.find(s => s.date.startsWith(todayStr)) : undefined;
  const todayCheckIn = todayStr ? checkIns.find(c => c.date.startsWith(todayStr)) : undefined;
  const todaySteps = todayStr ? stepsEntries.find(s => s.date.startsWith(todayStr)) : undefined;

  const weeklySteps = todayStr ? getWeeklyData(stepsEntries, e => e.steps, todayStr).data : [0,0,0,0,0,0,0];
  const weeklyWater = todayStr ? getWeeklyData(waterEntries, e => e.amount, todayStr).data : [0,0,0,0,0,0,0];
  const weeklySleep = todayStr ? getWeeklyData(sleepEntries, e => e.duration, todayStr).data : [0,0,0,0,0,0,0];
  const weeklyHrv = todayStr ? getWeeklyData(sleepEntries, e => e.hrv || 0, todayStr).data : [0,0,0,0,0,0,0];

  const processedHabits = habits.map(h => ({
    ...h,
    streak: todayStr ? calculateStreak(h.completions, todayStr) : 0,
    completedToday: todayStr ? isCompletedToday(h.completions, todayStr) : false,
  })).sort((a, b) => {
    if (a.completedToday !== b.completedToday) return a.completedToday ? -1 : 1;
    return (b.streak || 0) - (a.streak || 0);
  });

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [h, w, s, sm, ci, st] = await Promise.all([
          fetchAPI<Habit[]>('/api/habits?activeOnly=false'),
          fetchAPI<WaterEntry[]>('/api/water?limit=30'),
          fetchAPI<SleepEntry[]>('/api/sleep?limit=30'),
          fetchAPI<SocialMeal[]>('/api/social-meals?limit=30'),
          fetchAPI<CheckIn[]>('/api/checkins?limit=30'),
          fetchAPI<any[]>('/api/steps?limit=30'),
        ]);
        setHabits(h || []);
        setWaterEntries(w || []);
        setSleepEntries(s || []);
        setSocialMeals(sm || []);
        setCheckIns(ci || []);
        setStepsEntries(st || []);
      } catch (e) {
        console.error('Failed to load lifestyle data:', e);
      }
      setLoading(false);
    };
    loadData();
  }, []);

  const handleAddHabit = async (data: any) => {
    const result = await postAPI<Habit>('/api/habits', data);
    if (result) setHabits(prev => [...prev, result]);
  };

  const handleUpdateHabit = async (id: string, data: any) => {
    const result = await putAPI<Habit>(`/api/habits/${id}`, data);
    if (result) setHabits(prev => prev.map(h => h.id === id ? result : h));
  };

  const handleDeleteHabit = async (id: string) => {
    const success = await deleteAPI(`/api/habits/${id}`);
    if (success) setHabits(prev => prev.filter(h => h.id !== id));
  };

  const handleToggleHabit = async (id: string) => {
    const habit = habits.find(h => h.id === id);
    if (!habit) return;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStr = today.toISOString().split('T')[0];

    const isCompleted = habit.completions.some(c => c.date.startsWith(todayStr));

    if (isCompleted) {
      await deleteAPI(`/api/habits/${id}/completions/${todayStr}`);
      setHabits(prev => prev.map(h => h.id === id ? { ...h, completions: h.completions.filter(c => !c.date.startsWith(todayStr)) } : h));
    } else {
      await postAPI(`/api/habits/${id}/completions`, { date: todayStr, count: habit.targetCount });
      setHabits(prev => prev.map(h => h.id === id ? { ...h, completions: [...h.completions, { date: todayStr, count: habit.targetCount }] } : h));
    }
  };

  const handleAddWater = async (amount: number) => {
    const newAmount = (todayWater?.amount || 0) + amount;
    const result = await postAPI<WaterEntry>('/api/water', { date: todayStr, amount: newAmount, goal: todayWater?.goal || 3.5 });
    if (result) setWaterEntries(prev => {
      const filtered = prev.filter(w => !w.date.startsWith(todayStr));
      return [result, ...filtered];
    });
  };

  const handleLogSleep = async (data: any) => {
    const bedTime = new Date(data.bedTime);
    const wakeTime = new Date(data.wakeTime);
    const duration = (wakeTime.getTime() - bedTime.getTime()) / (1000 * 60 * 60);

    const result = await postAPI<SleepEntry>('/api/sleep', {
      date: todayStr,
      bedTime: bedTime.toISOString(),
      wakeTime: wakeTime.toISOString(),
      duration,
      quality: data.quality,
      notes: data.notes,
    });
    if (result) setSleepEntries(prev => {
      const filtered = prev.filter(s => !s.date.startsWith(todayStr));
      return [result, ...filtered];
    });
  };

  const handleAddSocialMeal = async (data: any) => {
    const result = await postAPI<SocialMeal>('/api/social-meals', {
      ...data,
      date: new Date(data.date + 'T00:00:00').toISOString(),
    });
    if (result) setSocialMeals(prev => [result, ...prev]);
  };

  const metrics: LifestyleMetric[] = [
    { metricKey: 'steps', label: 'Steps', current: todaySteps?.steps || 0, target: todaySteps?.goal || 10000, unit: '', icon: Footprints, color: 'green', weeklyData: weeklySteps, sparklineColor: 'green' },
    { metricKey: 'water', label: 'Water', current: todayWater?.amount || 0, target: todayWater?.goal || 3.5, unit: 'L', icon: Droplets, color: 'blue', weeklyData: weeklyWater, sparklineColor: 'blue' },
    { metricKey: 'sleep', label: 'Sleep', current: todaySleep?.duration || 0, target: 8, unit: 'h', icon: Moon, color: 'purple', weeklyData: weeklySleep, sparklineColor: 'purple' },
    { metricKey: 'hrv', label: 'HRV', current: todaySleep?.hrv || 0, target: 60, unit: 'ms', icon: Heart, color: 'red', weeklyData: weeklyHrv, sparklineColor: 'red' },
  ];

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
      <AddHabitModal isOpen={showAddHabit} onClose={() => setShowAddHabit(false)} onSubmit={handleAddHabit} habits={habits} predefinedHabits={PREDEFINED_HABITS} />
      <AddSocialMealModal isOpen={showAddSocialMeal} onClose={() => setShowAddSocialMeal(false)} onSubmit={handleAddSocialMeal} />

      {editingHabit && (
        <AddHabitModal
          isOpen={true}
          onClose={() => setEditingHabit(null)}
          onSubmit={(data) => { handleUpdateHabit(editingHabit.id, data); setEditingHabit(null); }}
          habits={habits}
          predefinedHabits={PREDEFINED_HABITS}
        />
      )}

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

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map((metric) => (
          <MetricCard key={metric.metricKey} {...metric} />
        ))}
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.15 }} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card variant="default">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-accent-green-bg flex items-center justify-center"><Footprints className="w-5 h-5 text-accent-green" /></div>
              <div><h3 className="text-lg font-bold text-text-primary">Weekly Steps</h3><p className="text-sm text-text-muted">Avg: {Math.round(weeklySteps.filter(d => d > 0).reduce((a, b) => a + b, 0) / (weeklySteps.filter(d => d > 0).length || 1))} • Best: {Math.max(...weeklySteps)}</p></div>
            </div>
          </CardHeader>
          <CardContent><Sparkline data={weeklySteps} color="green" height={80} /></CardContent>
        </Card>

        <Card variant="default">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-accent-blue-bg flex items-center justify-center"><Droplets className="w-5 h-5 text-accent-blue" /></div>
              <div><h3 className="text-lg font-bold text-text-primary">Weekly Water</h3><p className="text-sm text-text-muted">Avg: {(weeklyWater.filter(d => d > 0).reduce((a, b) => a + b, 0) / (weeklyWater.filter(d => d > 0).length || 1)).toFixed(1)}L • Best: {Math.max(...weeklyWater).toFixed(1)}L</p></div>
            </div>
          </CardHeader>
          <CardContent><Sparkline data={weeklyWater} color="blue" height={80} /></CardContent>
        </Card>

        <Card variant="default">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-accent-purple-bg flex items-center justify-center"><Moon className="w-5 h-5 text-accent-purple" /></div>
              <div><h3 className="text-lg font-bold text-text-primary">Weekly Sleep</h3><p className="text-sm text-text-muted">Avg: {(weeklySleep.filter(d => d > 0).reduce((a, b) => a + b, 0) / (weeklySleep.filter(d => d > 0).length || 1)).toFixed(1)}h • Best: {Math.max(...weeklySleep).toFixed(1)}h</p></div>
            </div>
          </CardHeader>
          <CardContent><Sparkline data={weeklySleep} color="purple" height={80} /></CardContent>
        </Card>

        <Card variant="default">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-accent-red-bg flex items-center justify-center"><Heart className="w-5 h-5 text-accent-red" /></div>
              <div><h3 className="text-lg font-bold text-text-primary">HRV Trend</h3><p className="text-sm text-text-muted">Avg: {Math.round(weeklyHrv.filter(d => d > 0).reduce((a, b) => a + b, 0) / (weeklyHrv.filter(d => d > 0).length || 1))}ms • Best: {Math.max(...weeklyHrv)}ms</p></div>
            </div>
          </CardHeader>
          <CardContent><Sparkline data={weeklyHrv} color="red" height={80} /></CardContent>
        </Card>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }} className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <QuickAddWater current={todayWater?.amount || 0} goal={todayWater?.goal || 3.5} onAdd={handleAddWater} />
        <SleepLogger todaySleep={todaySleep || null} onLog={handleLogSleep} />
        <ReadinessCard checkIn={todayCheckIn || null} />
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.25 }}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-text-primary">Daily Habits</h2>
          <Button variant="ghost" size="sm" onClick={() => setShowAddHabit(true)}><Plus className="w-4 h-4 mr-1" />Add Habit</Button>
        </div>
        {processedHabits.length === 0 ? (
          <Card variant="default" className="text-center py-12">
            <CardContent>
              <div className="w-16 h-16 rounded-full bg-bg-tertiary flex items-center justify-center mx-auto mb-4">
                <Target className="w-8 h-8 text-text-muted" />
              </div>
              <h3 className="text-lg font-bold text-text-primary mb-2">No habits yet</h3>
              <p className="text-text-muted mb-4">Build consistency with daily habits</p>
              <Button onClick={() => setShowAddHabit(true)}>Create Your First Habit</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {processedHabits.map((habit, index) => (
              <HabitCard
                key={habit.id}
                habit={habit}
                onToggle={handleToggleHabit}
                onEdit={(h) => setEditingHabit(h)}
                onDelete={handleDeleteHabit}
                predefinedHabits={PREDEFINED_HABITS}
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
                          {meal.estimatedCalories && (
                            <p className="text-xs text-text-secondary mt-1">
                              ~{meal.estimatedCalories} kcal
                              {meal.estimatedProtein && ` • ${meal.estimatedProtein}g protein`}
                              {meal.estimatedCarbs && ` • ${meal.estimatedCarbs}g carbs`}
                              {meal.estimatedFat && ` • ${meal.estimatedFat}g fat`}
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

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.35 }} className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card variant="hover" className="border-border-secondary/50">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-bg-tertiary flex items-center justify-center"><TrendingUp className="w-5 h-5 text-text-muted" /></div>
              <div><h3 className="text-lg font-bold text-text-primary">Correlation Analysis</h3><p className="text-sm text-text-muted">Sleep vs performance, steps vs HRV</p></div>
            </div>
          </CardHeader>
          <CardContent className="flex items-center justify-between"><span className="text-text-secondary">Available in Fat-Loss Intelligence</span><Badge variant="gray" size="sm">Phase 10</Badge></CardContent>
        </Card>
        <Card variant="hover" className="border-border-secondary/50">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-bg-tertiary flex items-center justify-center"><Clock className="w-5 h-5 text-text-muted" /></div>
              <div><h3 className="text-lg font-bold text-text-primary">Circadian Tracking</h3><p className="text-sm text-text-muted">Optimal training/eating windows</p></div>
            </div>
          </CardHeader>
          <CardContent className="flex items-center justify-between"><span className="text-text-secondary">Coming Soon</span><Badge variant="gray" size="sm">Pending</Badge></CardContent>
        </Card>
        <Card variant="hover" className="border-border-secondary/50">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-bg-tertiary flex items-center justify-center"><Star className="w-5 h-5 text-text-muted" /></div>
              <div><h3 className="text-lg font-bold text-text-primary">Habit Builder</h3><p className="text-sm text-text-muted">Streak tracking, reminders, templates</p></div>
            </div>
          </CardHeader>
          <CardContent className="flex items-center justify-between"><span className="text-text-secondary">Active Above</span><Badge variant="green" size="sm">Live</Badge></CardContent>
        </Card>
      </motion.div>
    </div>
  );
}