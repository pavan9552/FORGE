'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bot, MessageSquare, Target, Zap, TrendingUp, Brain, Lightbulb, CheckCircle, AlertCircle, Clock, Dumbbell, Apple, Moon, Heart, Trophy, Sparkles, ArrowRight, User, Droplets, Flame, ChevronDown, ChevronUp, RefreshCw
} from 'lucide-react';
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
  relatedData?: Record<string, any>;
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
  progressions: any[];
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  time: string;
}

function getIconForType(type: string) {
  const icons: Record<string, any> = {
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
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    { role: 'assistant', content: "Hey! I'm your FORGE coach. I've analyzed your data and have personalized insights for you. What would you like to focus on?", time: '—' },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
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

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || chatLoading) return;

    const userMessage = chatInput.trim();
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    setChatMessages(prev => [...prev, { role: 'user', content: userMessage, time }]);
    setChatInput('');
    setChatLoading(true);

    // Simple rule-based responses for common questions
    let response = "I'm analyzing your data to give you a personalized answer. Try asking about protein, sleep, workout progression, or recovery.";

    const lower = userMessage.toLowerCase();
    if (!data) {
      response = "No data loaded yet. Please refresh the page.";
    } else if (lower.includes('protein') || lower.includes('macro')) {
      response = `Your protein target is ${data.profile.targetProtein || 'N/A'}g. You're averaging ${data.summary.nutrition.avgProtein || 'N/A'}g (${data.summary.nutrition.adherenceScore || 0}% adherence). ${data.summary.nutrition.avgProtein < (data.profile.targetProtein || 180) ? 'Gap: ' + Math.round((data.profile.targetProtein || 180) - data.summary.nutrition.avgProtein) + 'g. Add protein to each meal.' : 'Great job hitting your target!'}`;
    } else if (lower.includes('sleep') || lower.includes('hrv')) {
      response = `Sleep: ${data.summary.sleep.avgDuration || 'N/A'}h avg, quality ${data.summary.sleep.avgQuality || 'N/A'}/10. ${data.summary.sleep.avgDuration < 7 ? 'Below 7h target - prioritize sleep window.' : 'Good sleep duration.'} Readiness: ${data.summary.readiness.avgScore || 'N/A'}/100.`;
    } else if (lower.includes('workout') || lower.includes('train') || lower.includes('progression') || lower.includes('overload')) {
      const ready = data.progressions?.filter((p: any) => p.recommendation.progressionStatus === 'ready_for_weight').length || 0;
      const needsReps = data.progressions?.filter((p: any) => p.recommendation.progressionStatus === 'needs_more_reps').length || 0;
      response = `Workout frequency: ${data.summary.workouts.completed || 0}/week. ${ready > 0 ? ready + ' exercise(s) ready for weight increase. ' : ''}${needsReps > 0 ? needsReps + ' need more reps first. ' : ''}Volume: ${data.summary.workouts.totalVolume || 0}kg this week.`;
    } else if (lower.includes('weight') || lower.includes('fat loss') || lower.includes('recomp')) {
      response = `Weight: ${data.summary.weight.change !== null ? (data.summary.weight.change > 0 ? '+' : '') + data.summary.weight.change.toFixed(1) + 'kg' : 'N/A'} this week. 7-day avg: ${data.summary.weight.rollingAvgStart?.toFixed(1) || 'N/A'} → ${data.summary.weight.rollingAvgEnd?.toFixed(1) || 'N/A'}kg. Protein: ${data.summary.nutrition.avgProtein || 'N/A'}g.`;
    } else if (lower.includes('recover') || lower.includes('readiness') || lower.includes('deload')) {
      response = `Readiness: ${data.summary.readiness.avgScore || 'N/A'}/100 (${data.summary.readiness.daysTracked || 0} days tracked). ${data.summary.readiness.avgScore < 50 ? 'Low - consider deload or active recovery.' : data.summary.readiness.avgScore > 80 ? 'High - good week to push intensity.' : 'Moderate - train smart.'}`;
    }

    setChatMessages(prev => [...prev, { role: 'assistant', content: response, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }]);
    setChatLoading(false);
  };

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
                              <Button variant="secondary" size="sm" onClick={() => setChatInput(insight.action || '')}>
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
                <div><p className="text-2xl font-bold text-text-primary {summary.weight.change !== null && summary.weight.change < 0 ? 'text-accent-green' : summary.weight.change !== null && summary.weight.change > 0 ? 'text-accent-red' : ''}">{summary.weight.change !== null ? (summary.weight.change > 0 ? '+' : '') + summary.weight.change.toFixed(1) : '—'}kg</p><p className="text-xs text-text-muted">Weight Δ</p></div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Chat Interface */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.4 }}>
        <Card variant="default">
          <CardHeader className="pb-3"><h3 className="text-lg font-bold text-text-primary">Chat with Coach</h3></CardHeader>
          <CardContent className="p-0">
            <div className="h-96 flex flex-col">
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {chatMessages.map((msg, index) => (
                  <motion.div key={index} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: index * 0.05 }} className={cn('flex gap-3', msg.role === 'user' && 'flex-row-reverse')}>
                    <div className={cn('w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0', msg.role === 'assistant' ? 'bg-accent-purple-bg' : 'bg-accent-green-bg')}>
                      {msg.role === 'assistant' ? <Bot className="w-4 h-4 text-accent-purple" /> : <User className="w-4 h-4 text-accent-green" />}
                    </div>
                    <div className={cn('max-w-[75%]', msg.role === 'user' ? 'text-right' : '')}>
                      <div className={cn('inline-block px-4 py-2 rounded-2xl text-sm', msg.role === 'assistant' ? 'bg-bg-tertiary text-text-primary' : 'bg-accent-green text-bg-primary')}>{msg.content}</div>
                      <p className={cn('mt-1 text-xs text-text-muted', msg.role === 'user' ? 'text-right' : '')}>{msg.time}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
              <div className="border-t border-border-primary p-4">
                <form onSubmit={handleChatSubmit} className="flex gap-2">
                  <Input
                    placeholder="Ask about protein, sleep, progression, recovery, weight trends..."
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    className="flex-1"
                    disabled={chatLoading}
                  />
                  <Button variant="secondary" size="sm" type="submit" disabled={chatLoading || !chatInput.trim()}>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </form>
                <p className="mt-2 text-xs text-text-muted text-center">
                  Try: "Adjust my macros for recomp" • "Explain my HRV trend" • "Why is my bench stalled?" • "Should I deload?"
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Future Features */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.5 }} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card variant="hover" className="border-border-secondary/50"><CardHeader><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-bg-tertiary flex items-center justify-center"><TrendingUp className="w-5 h-5 text-text-muted" /></div><div><h3 className="text-lg font-bold text-text-primary">Program Generator</h3><p className="text-sm text-text-muted">AI-built periodized programs</p></div></div></CardHeader><CardContent className="flex items-center justify-between"><span className="text-text-secondary">Coming Soon</span><Badge variant="gray" size="sm">Planned</Badge></CardContent></Card>
        <Card variant="hover" className="border-border-secondary/50"><CardHeader><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-bg-tertiary flex items-center justify-center"><Target className="w-5 h-5 text-text-muted" /></div><div><h3 className="text-lg font-bold text-text-primary">Form Analysis</h3><p className="text-sm text-text-muted">Video upload + pose estimation</p></div></div></CardHeader><CardContent className="flex items-center justify-between"><span className="text-text-secondary">Coming Soon</span><Badge variant="gray" size="sm">Planned</Badge></CardContent></Card>
        <Card variant="hover" className="border-border-secondary/50"><CardHeader><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-bg-tertiary flex items-center justify-center"><Brain className="w-5 h-5 text-text-muted" /></div><div><h3 className="text-lg font-bold text-text-primary">Adaptive Periodization</h3><p className="text-sm text-text-muted">Auto-adjust based on readiness</p></div></div></CardHeader><CardContent className="flex items-center justify-between"><span className="text-text-secondary">Coming Soon</span><Badge variant="gray" size="sm">Planned</Badge></CardContent></Card>
      </motion.div>
    </div>
  );
}
