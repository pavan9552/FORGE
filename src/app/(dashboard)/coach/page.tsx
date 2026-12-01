'use client';

import Link from 'next/link';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bot, MessageSquare, Target, Zap, TrendingUp, Brain, Lightbulb, CheckCircle, AlertCircle, Clock, Dumbbell, Apple, Moon, Heart, Trophy, Sparkles, ArrowRight, User, Droplets, Flame, ChevronDown, ChevronUp, RefreshCw
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ProgressionAnalysis } from '@/lib/services/progression';
import { Card, CardContent, CardHeader } from '@/components/ui';
import { Button } from '@/components/ui';
import { Badge } from '@/components/ui';
import { Input } from '@/components/ui';
import { cn } from '@/lib/utils';

interface DataPoint {
  label: string;
  value: string | number;
  unit?: string;
  trend?: 'up' | 'down' | 'stable';
  context?: string;
}

interface CoachInsight {
  id: string;
  type: string;
  priority: 'high' | 'medium' | 'low';
  title: string;
  message: string;
  dataPoints: DataPoint[];
  actionable: boolean;
  action?: string;
  relatedData?: Record<string, unknown>;
}

interface WeeklySummary {
  weekStart: string;
  weekEnd: string;
  workouts: {
    total: number;
    completed: number;
    totalVolume: number;
    totalDuration: number;
    avgRPE: number | null;
  };
  nutrition: {
    avgCalories: number;
    avgProtein: number;
    avgCarbs: number;
    avgFat: number;
    daysTracked: number;
    adherenceScore: number;
  };
  cardio: {
    sessions: number;
    totalMinutes: number;
    totalCalories: number;
    types: Record<string, number>;
  };
  steps: {
    avgSteps: number;
    daysOverGoal: number;
    totalDays: number;
  };
  sleep: {
    avgDuration: number;
    avgQuality: number;
    daysTracked: number;
  };
  water: {
    avgLiters: number;
    daysOverGoal: number;
    totalDays: number;
  };
  habits: {
    completionRate: number;
    activeHabits: number;
  };
  weight: {
    start: number | null;
    end: number | null;
    change: number | null;
    rollingAvgStart: number | null;
    rollingAvgEnd: number | null;
  };
  bodyFat: {
    start: number | null;
    end: number | null;
    change: number | null;
  };
  readiness: {
    avgScore: number;
    daysTracked: number;
  };
  socialMeals: number;
}

interface UserProfile {
  id: string;
  weight: number | null;
  height: number | null;
  age: number | null;
  gender: string | null;
  activityLevel: string | null;
  goal: string | null;
  targetCalories: number | null;
  targetProtein: number | null;
  targetCarbs: number | null;
  targetFat: number | null;
}

interface CoachData {
  insights: CoachInsight[];
  summary: WeeklySummary;
  profile: UserProfile;
  progressions: ProgressionAnalysis[];
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  time: string;
}

function getIconForType(type: string) {
  const icons: Record<string, LucideIcon> = {
    progressive_overload: Dumbbell,
    protein: Apple,
    consistency: Target,
    recovery: Heart,
    sleep: Moon,
    weight_trend: TrendingUp,
    strength_retention: Dumbbell,
    plateau: AlertCircle,
    weekly_summary: Trophy,
    training_balance: Zap,
  };
  return icons[type] || Lightbulb;
}

function getColorForType(type: string) {
  const colors: Record<string, string> = {
    progressive_overload: 'green',
    protein: 'red',
    consistency: 'blue',
    recovery: 'purple',
    sleep: 'purple',
    weight_trend: 'orange',
    strength_retention: 'red',
    plateau: 'orange',
    weekly_summary: 'green',
    training_balance: 'blue',
  };
  return colors[type] || 'blue';
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString();
}

export default function CoachPage() {
  const [data, setData] = useState<CoachData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedInsights, setExpandedInsights] = useState<Set<string>>(new Set());

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/coach?days=30&includeProgressions=true', { cache: 'no-store' });
      if (!res.ok) throw new Error('Failed to fetch coach data');
      const json = await res.json();
      setData(json);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load coach data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);


  const toggleInsight = (id: string) => {
    setExpandedInsights(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  if (loading) {
    return (
      <div className="p-4 md:p-6 lg:p-8 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: i * 0.05 }}>
              <Card variant="default"><CardContent className="p-5 h-32"><div className="animate-pulse space-y-3"><div className="h-4 bg-bg-tertiary rounded w-1/3"></div><div className="h-8 bg-bg-tertiary rounded w-1/2"></div><div className="h-3 bg-bg-tertiary rounded w-full"></div></div></CardContent></Card>
            </motion.div>
          ))}
        </div>
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: i * 0.05 }}>
              <Card variant="default"><CardContent className="p-5"><div className="animate-pulse space-y-2"><div className="h-4 bg-bg-tertiary rounded w-1/4"></div><div className="h-3 bg-bg-tertiary rounded w-3/4"></div></div></CardContent></Card>
            </motion.div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 md:p-6 lg:p-8 space-y-6">
        <Card variant="default"><CardContent className="p-6 text-center">
          <AlertCircle className="w-12 h-12 text-accent-red mx-auto mb-4" />
          <h3 className="text-lg font-bold text-text-primary mb-2">Unable to Load Coach Data</h3>
          <p className="text-text-secondary mb-4">{error}</p>
          <Button variant="primary" onClick={fetchData}><RefreshCw className="w-4 h-4 mr-2" />Retry</Button>
        </CardContent></Card>
      </div>
    );
  }

  const summary = data?.summary;
  const profile = data?.profile;
  const insights = data?.insights || [];
  const progressions = data?.progressions || [];

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold text-text-primary">AI Coach</h1>
          <p className="mt-1 text-text-secondary">Personalized insights from your training, nutrition, and recovery data</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="secondary" size="lg" onClick={fetchData} disabled={loading}><RefreshCw className={cn('w-5 h-5 mr-2', loading && 'animate-spin')} /><span>Refresh Analysis</span></Button>
        </div>
      </motion.div>

      {/* Coach Status Cards */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }} className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card variant="default" className="bg-gradient-to-br from-accent-purple-bg/30 to-accent-blue-bg/30 border-accent-purple-border/50">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <div><p className="text-sm font-medium text-text-secondary">Coach Status</p><p className="mt-1 text-xl font-bold text-text-primary">Active</p></div>
              <div className="w-14 h-14 rounded-xl bg-accent-purple-bg/50 flex items-center justify-center"><Bot className="w-7 h-7 text-accent-purple" /></div>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-text-muted">
              <span className="flex items-center gap-1"><Brain className="w-4 h-4" />{insights.length} Insights</span>
              <span className="flex items-center gap-1"><Lightbulb className="w-4 h-4" />{progressions.length} Exercises Analyzed</span>
              <span className="flex items-center gap-1"><MessageSquare className="w-4 h-4" />Chat Ready</span>
            </div>
          </CardContent>
        </Card>

        <Card variant="hover"><CardContent className="p-5"><div className="flex items-center justify-between"><div><p className="text-sm font-medium text-text-secondary">Readiness</p><p className="mt-1 text-2xl font-bold text-text-primary text-accent-green">{summary?.readiness.avgScore || '—'}</p></div><div className="w-14 h-14 rounded-xl bg-accent-green-bg flex items-center justify-center"><Zap className="w-7 h-7 text-accent-green" /></div></div><p className="mt-2 text-sm text-text-muted">{summary?.readiness.avgScore && summary.readiness.avgScore >= 80 ? 'Ready to train hard' : summary?.readiness.avgScore && summary.readiness.avgScore >= 50 ? 'Train smart' : 'Prioritize recovery'}</p></CardContent></Card>

        <Card variant="hover"><CardContent className="p-5"><div className="flex items-center justify-between"><div><p className="text-sm font-medium text-text-secondary">Recovery</p><p className="mt-1 text-2xl font-bold text-text-primary text-accent-blue">{Math.round((summary?.sleep.avgDuration || 0) * 10) || '—'}/10</p></div><div className="w-14 h-14 rounded-xl bg-accent-blue-bg flex items-center justify-center"><Heart className="w-7 h-7 text-accent-blue" /></div></div><p className="mt-2 text-sm text-text-muted">Sleep: {summary?.sleep.avgDuration || '—'}h • Quality: {summary?.sleep.avgQuality || '—'}/10</p></CardContent></Card>

        <Card variant="hover"><CardContent className="p-5"><div className="flex items-center justify-between"><div><p className="text-sm font-medium text-text-secondary">Strain</p><p className="mt-1 text-2xl font-bold text-text-primary text-accent-orange">{summary?.workouts.completed || 0} sessions</p></div><div className="w-14 h-14 rounded-xl bg-accent-orange-bg flex items-center justify-center"><Flame className="w-7 h-7 text-accent-orange" /></div></div><p className="mt-2 text-sm text-text-muted">Volume: {summary?.workouts.totalVolume?.toLocaleString() || 0}kg this week</p></CardContent></Card>
      </motion.div>

      {/* Insights */}
      {/* Insights */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }}>
        <div className="flex items-center justify-between mb-4"><h2 className="text-xl font-bold text-text-primary">Personalized Insights</h2><Badge variant="purple" size="sm">Rule-Based Analysis</Badge></div>
        <div className="space-y-3">
          {insights.length === 0 ? (
            <Card variant="default"><CardContent className="p-6 text-center text-text-secondary">No insights generated yet. Complete more workouts and track nutrition to get personalized recommendations.</CardContent></Card>
          ) : (
            insights.map((insight, index) => {
              const IconComponent = getIconForType(insight.type);
              const colorKey = getColorForType(insight.type);
              return (
                <motion.div key={insight.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: 0.2 + index * 0.05 }}>
                  <Card variant="hover" className={cn('border-l-4 overflow-hidden', insight.priority === 'high' && 'border-l-accent-red', insight.priority === 'medium' && 'border-l-accent-orange', insight.priority === 'low' && 'border-l-accent-green')}>
                    <CardContent className="p-5">
                      <div className="flex items-start gap-4">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `var(--color-accent-${colorKey}-bg)` }}>
                          <IconComponent className="w-5 h-5" style={{ color: `var(--color-accent-${colorKey})` }} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <h3 className="font-bold text-text-primary">{insight.title}</h3>
                              <p className="mt-1 text-sm text-text-secondary">{insight.message}</p>
                            </div>
                            <Badge variant={insight.priority === 'high' ? 'red' : insight.priority === 'medium' ? 'orange' : 'green'} size="sm">{insight.priority}</Badge>
                          </div>

                          {insight.dataPoints.length > 0 && (
                            <div className="mt-3 grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                              {insight.dataPoints.map((dp, i) => (
                                <div key={i} className="p-2 bg-bg-tertiary/50 rounded-lg">
                                  <p className="text-text-muted">{dp.label}</p>
                                  <p className="font-medium text-text-primary flex items-center gap-1">
                                    {dp.value}{dp.unit && <span className="text-text-muted">{dp.unit}</span>}
                                    {dp.trend === 'up' && <TrendingUp className="w-3 h-3 text-accent-green" />}
                                    {dp.trend === 'down' && <TrendingUp className="w-3 h-3 text-accent-red rotate-180" />}
                                    {dp.trend === 'stable' && <span className="w-3 h-3 text-text-muted">—</span>}
                                  </p>
                                  {dp.context && <p className="text-text-muted mt-1">{dp.context}</p>}
                                </div>
                              ))}
                            </div>
                          )}

                          {expandedInsights.has(insight.id) && insight.relatedData && (
                            <div className="mt-3 p-3 bg-bg-tertiary/30 rounded-lg text-xs text-text-secondary">
                              <pre>{JSON.stringify(insight.relatedData, null, 2)}</pre>
                            </div>
                          )}

                          <div className="mt-3 flex items-center gap-3">
                            {insight.actionable && insight.action && (
                              <Button variant="secondary" size="sm" onClick={() => { window.location.href = '/chat'; }}>
                                {insight.action}
                                <ArrowRight className="w-3 h-3 ml-1" />
                              </Button>
                            )}
                            <Button variant="ghost" size="sm" onClick={() => toggleInsight(insight.id)}>
                              {expandedInsights.has(insight.id) ? (
                                <>Show less <ChevronUp className="w-3 h-3 ml-1" /></>
                              ) : (
                                <>Show data <ChevronDown className="w-3 h-3 ml-1" /></>
                              )}
                            </Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })
          )}
        </div>
      </motion.div>

      {/* Weekly Summary */}
      {summary && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.3 }}>
          <Card variant="default" className="bg-gradient-to-r from-accent-green-bg/20 to-accent-blue-bg/20 border-accent-green-border/30">
            <CardHeader className="pb-3">
              <h3 className="text-lg font-bold text-text-primary">Weekly Summary ({formatDate(summary.weekStart)} - {formatDate(summary.weekEnd)})</h3>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4 text-center">
                <div><p className="text-2xl font-bold text-text-primary">{summary.workouts.completed}</p><p className="text-xs text-text-muted">Workouts</p></div>
                <div><p className="text-2xl font-bold text-text-primary">{summary.nutrition.avgCalories}</p><p className="text-xs text-text-muted">Avg Calories</p></div>
                <div><p className="text-2xl font-bold text-text-primary">{summary.nutrition.avgProtein}g</p><p className="text-xs text-text-muted">Avg Protein</p></div>
                <div><p className="text-2xl font-bold text-text-primary">{summary.nutrition.adherenceScore}%</p><p className="text-xs text-text-muted">Adherence</p></div>
                <div><p className="text-2xl font-bold text-text-primary">{summary.steps.avgSteps.toLocaleString()}</p><p className="text-xs text-text-muted">Avg Steps</p></div>
                <div><p className="text-2xl font-bold text-text-primary">{summary.sleep.avgDuration}h</p><p className="text-xs text-text-muted">Avg Sleep</p></div>
                <div><p className="text-2xl font-bold text-text-primary">{summary.water.avgLiters}L</p><p className="text-xs text-text-muted">Avg Water</p></div>
                <div><p className={cn('text-2xl font-bold text-text-primary', summary.weight.change !== null && summary.weight.change < 0 && 'text-accent-green', summary.weight.change !== null && summary.weight.change > 0 && 'text-accent-red')}>{summary.weight.change !== null ? (summary.weight.change > 0 ? '+' : '') + summary.weight.change.toFixed(1) : '—'}kg</p><p className="text-xs text-text-muted">Weight Δ</p></div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Assistant — the real chat lives on /chat (shared engine, persisted history). */}
      <Card variant="default" padding="md">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <h3 className="text-[17px] font-semibold text-text-primary">Ask the FORGE assistant</h3>
            <p className="mt-0.5 text-[13px] text-text-secondary">Questions about your data, workout and food logging, and coaching answers — with conversation history.</p>
          </div>
          <Link href="/chat" className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-accent-green px-4 text-[14px] font-medium text-text-inverse hover:opacity-90">
            Open assistant <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </Card>
    </div>
  );
}
