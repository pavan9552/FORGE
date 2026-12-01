'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Line, Area, LineChart,
  ComposedChart, Legend, type TooltipContentProps, type TooltipPayloadEntry,
} from 'recharts';
import { toDateKey, parseDateKey } from '@/lib/dates';

const TIME_RANGES = [
  { value: '7d', label: '7 Days' },
  { value: '30d', label: '30 Days' },
  { value: '90d', label: '90 Days' },
  { value: '6m', label: '6 Months' },
  { value: '1y', label: '1 Year' },
] as const;

type TimeRange = typeof TIME_RANGES[number]['value'];

interface Fact {
  type: 'fact';
  label: string;
  value: string | number | null;
  unit?: string;
  context?: string;
}

interface Trend {
  type: 'trend';
  label: string;
  current: number;
  previous: number;
  change: number;
  changePercent: number;
  direction: 'up' | 'down' | 'stable';
  period: string;
  unit?: string;
}

interface Estimate {
  type: 'estimate';
  label: string;
  value: number;
  unit: string;
  confidence: 'low' | 'medium' | 'high';
  methodology: string;
  assumptions: string[];
}

interface Recommendation {
  type: 'recommendation';
  label: string;
  priority: 'high' | 'medium' | 'low';
  action: string;
  rationale: string;
  expectedImpact?: string;
}

type Insight = Fact | Trend | Estimate | Recommendation;

interface ChartDataPoint {
  date: string;
  value: number;
}

interface ChartSeries {
  label: string;
  data: ChartDataPoint[];
  color?: string;
}

interface PeriodInfo {
  start: string;
  end: string;
  days: number;
  comparison: string;
}

interface Targets {
  calories: number | null;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
  fiber: number | null;
  steps: number | null;
  water: number | null;
  sleep: number | null;
}

interface WeeklyReport {
  period: PeriodInfo;
  targets: Targets;
  workouts: {
    completed: Fact;
    frequency: Fact;
    totalVolume: Fact;
    exerciseProgression: Trend[];
    personalRecords: Fact[];
  };
  cardio: {
    totalDuration: Fact;
    sessions: Fact;
    types: Fact[];
  };
  steps: {
    average: Fact;
    total: Fact;
    daysOverGoal: Fact;
  };
  nutrition: {
    avgCalories: Fact;
    avgProtein: Fact;
    avgCarbs: Fact;
    avgFat: Fact;
    adherenceScore: Fact;
  };
  weight: {
    trend: Trend | null;
    current: Fact | null;
  };
  sleep: {
    avgDuration: Fact;
    avgQuality: Fact;
  };
  hydration: {
    avgLiters: Fact;
    daysOverGoal: Fact;
  };
  habits: {
    completionRate: Fact;
    activeHabits: Fact;
  };
  series: {
    volume: ChartDataPoint[];
    calories: ChartDataPoint[];
    protein: ChartDataPoint[];
    steps: ChartDataPoint[];
    sleep: ChartDataPoint[];
  };
  insights: Insight[];
}

interface MonthlyReport {
  period: PeriodInfo;
  targets: Targets;
  weight: {
    trend: Trend | null;
    bodyFatTrend: Trend | null;
    measurements: Record<string, Trend | null>;
  };
  workouts: {
    consistency: Trend | null;
    perWeek: number;
    strengthProgression: Trend[];
  };
  nutrition: {
    consistency: Trend | null;
    proteinTrend: Trend | null;
  };
  cardio: {
    progression: Trend | null;
    totalMinutes: number;
  };
  habits: {
    completionRate: number | null;
    activeHabits: number;
  };
  photos: {
    timeline: Array<{ date: string; types: string[]; weight?: number; bodyFat?: number }>;
  };
  series: {
    weight: ChartDataPoint[];
    calorieAdherence: ChartDataPoint[];
    protein: ChartDataPoint[];
  };
  insights: Insight[];
}

interface InsightsResponse {
  period: PeriodInfo;
  facts: Fact[];
  trends: Trend[];
  estimates: Estimate[];
  recommendations: Recommendation[];
  all: Insight[];
}

interface ChartResponse {
  metric: string;
  range: string;
  start: string;
  end: string;
  data: ChartSeries[];
}

const CHART_METRICS = [
  { key: 'weight', label: 'Weight', unit: 'kg' },
  { key: 'bodyFat', label: 'Body Fat %', unit: '%' },
  { key: 'volume', label: 'Training Volume', unit: 'kg' },
  { key: 'calories', label: 'Calories', unit: 'kcal' },
  { key: 'protein', label: 'Protein', unit: 'g' },
  { key: 'steps', label: 'Steps', unit: 'steps' },
  { key: 'sleep', label: 'Sleep', unit: 'h' },
  { key: 'water', label: 'Water', unit: 'L' },
] as const;

const CHART_COLORS = ['#22c55e', '#3b82f6', '#f97316', '#eab308', '#ef4444', '#06b6d4', '#8b5cf6', '#a855f7', '#0ea5e9', '#ec4899', '#14b8a6', '#f43f5e'];

/**
 * Chart x values are local `yyyy-mm-dd` keys. Include the year when the visible span
 * covers more than one calendar year (or isn't the current year) so labels never merge.
 */
function makeDateFormatter(keys: string[]) {
  const years = new Set(keys.map((k) => k.slice(0, 4)));
  const showYear = years.size > 1 || (years.size === 1 && !years.has(String(new Date().getFullYear())));
  return (key: unknown): string => {
    const d = parseDateKey(key);
    if (!d) return String(key ?? '');
    return d.toLocaleDateString('en-US', showYear ? { month: 'short', day: 'numeric', year: '2-digit' } : { month: 'short', day: 'numeric' });
  };
}

function formatPeriod(p: PeriodInfo): string {
  const fmt = makeDateFormatter([p.start, p.end]);
  return `${fmt(p.start)} – ${fmt(p.end)} (${p.days} days)`;
}

function displayValue(v: string | number | null | undefined): string | number {
  return v === null || v === undefined ? '—' : typeof v === 'number' ? v.toLocaleString() : v;
}

async function readError(res: Response): Promise<string> {
  try {
    const body = await res.json();
    if (body && typeof body.error === 'string') return body.error;
  } catch {
    /* non-JSON */
  }
  return `Request failed (${res.status})`;
}

function getTrendColor(direction: 'up' | 'down' | 'stable'): string {
  switch (direction) {
    case 'up': return '#22c55e';
    case 'down': return '#ef4444';
    default: return '#94a3b8';
  }
}

function getTrendIcon(direction: 'up' | 'down' | 'stable'): string {
  switch (direction) {
    case 'up': return '↑';
    case 'down': return '↓';
    default: return '→';
  }
}

function PriorityBadge({ priority }: { priority: 'high' | 'medium' | 'low' }) {
  const colors = {
    high: 'bg-red-500/20 text-red-400 border-red-500/30',
    medium: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
    low: 'bg-slate-500/20 text-slate-400 border-slate-500/30',
  };
  return (
    <span className={`px-2 py-0.5 text-xs font-medium rounded-full border ${colors[priority]}`}>
      {priority.toUpperCase()}
    </span>
  );
}

function InsightCard({ insight, index }: { insight: Insight; index: number }) {
  const isFact = insight.type === 'fact';
  const isTrend = insight.type === 'trend';
  const isEstimate = insight.type === 'estimate';
  const isRecommendation = insight.type === 'recommendation';

  const baseStyle = {
    background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.8) 0%, rgba(15, 23, 42, 0.9) 100%)',
    border: '1px solid rgba(148, 163, 184, 0.15)',
    borderRadius: '12px',
    padding: '16px',
  } as React.CSSProperties;

  if (isFact) {
    return (
      <motion.div
        key={`fact-${index}`}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.05 }}
        style={baseStyle}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <p className="text-slate-400 text-sm font-medium mb-1">{insight.label}</p>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-white">{displayValue(insight.value)}</span>
              {insight.unit && insight.value !== null && <span className="text-slate-500 text-sm">{insight.unit}</span>}
            </div>
            {insight.context && <p className="text-slate-500 text-sm mt-1">{insight.context}</p>}
          </div>
          <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center">
            <span className="text-emerald-400 text-xs font-bold">FACT</span>
          </div>
        </div>
      </motion.div>
    );
  }

  if (isTrend) {
    const color = getTrendColor(insight.direction);
    const icon = getTrendIcon(insight.direction);
    return (
      <motion.div
        key={`trend-${index}`}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.05 }}
        style={baseStyle}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <p className="text-slate-400 text-sm font-medium mb-1">{insight.label}</p>
            <div className="flex items-baseline gap-3">
              <span className="text-2xl font-bold text-white">{insight.current.toFixed(1)}</span>
              {insight.unit && <span className="text-slate-500 text-sm">{insight.unit}</span>}
              <span className={`text-sm font-medium ${color === '#22c55e' ? 'text-emerald-400' : color === '#ef4444' ? 'text-red-400' : 'text-slate-500'}`}>
                {insight.previous === 0 ? 'new' : `${icon} ${insight.changePercent >= 0 ? '+' : ''}${insight.changePercent.toFixed(1)}%`}
              </span>
            </div>
            <p className="text-slate-500 text-xs mt-1">
              {insight.previous.toFixed(1)}{insight.unit ? ` ${insight.unit}` : ''} {insight.period}
            </p>
          </div>
          <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center">
            <span className="text-blue-400 text-xs font-bold">TREND</span>
          </div>
        </div>
        <div className="mt-3 h-1.5 bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${Math.min(100, Math.max(0, 50 + (insight.changePercent / 2)))}%`,
              background: color,
            }}
          />
        </div>
      </motion.div>
    );
  }

  if (isEstimate) {
    const confColors = {
      high: 'text-emerald-400',
      medium: 'text-amber-400',
      low: 'text-red-400',
    };
    return (
      <motion.div
        key={`estimate-${index}`}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.05 }}
        style={baseStyle}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <p className="text-slate-400 text-sm font-medium mb-1">{insight.label}</p>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-white">{insight.value}</span>
              <span className="text-slate-500 text-sm">{insight.unit}</span>
            </div>
            <div className="flex items-center gap-2 mt-2">
              <span className={`text-xs font-medium ${confColors[insight.confidence]}`}>
                Confidence: {insight.confidence.toUpperCase()}
              </span>
            </div>
            <p className="text-slate-500 text-xs mt-1">{insight.methodology}</p>
          </div>
          <div className="w-8 h-8 rounded-lg bg-amber-500/20 flex items-center justify-center">
            <span className="text-amber-400 text-xs font-bold">EST.</span>
          </div>
        </div>
      </motion.div>
    );
  }

  if (isRecommendation) {
    return (
      <motion.div
        key={`rec-${index}`}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.05 }}
        style={{
          ...baseStyle,
          borderColor: insight.priority === 'high' ? 'rgba(239, 68, 68, 0.3)' : insight.priority === 'medium' ? 'rgba(245, 158, 11, 0.3)' : 'rgba(148, 163, 184, 0.15)',
        }}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <p className="text-slate-300 font-medium">{insight.label}</p>
              <PriorityBadge priority={insight.priority} />
            </div>
            <p className="text-white mb-2">{insight.action}</p>
            <p className="text-slate-400 text-sm mb-2">{insight.rationale}</p>
            {insight.expectedImpact && <p className="text-emerald-400 text-sm">→ {insight.expectedImpact}</p>}
          </div>
          <div className="w-8 h-8 rounded-lg bg-red-500/20 flex items-center justify-center">
            <span className="text-red-400 text-xs font-bold">REC</span>
          </div>
        </div>
      </motion.div>
    );
  }

  return null;
}

function ChartContainer({ title, children, className = '' }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <motion.div
      className={`bg-slate-900/50 border border-slate-800/50 rounded-xl p-6 ${className}`}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <h3 className="text-slate-300 font-medium mb-4">{title}</h3>
      <div style={{ height: 280 }}>{children}</div>
    </motion.div>
  );
}

function CustomTooltip({ active, payload, label, labelFormatter }: Partial<Pick<TooltipContentProps, 'active' | 'payload' | 'label'>> & { labelFormatter?: (label: unknown) => string }) {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-900 border border-slate-700 rounded-lg p-3 shadow-xl">
        <p className="text-slate-300 text-sm font-medium mb-2">{labelFormatter ? labelFormatter(label) : label}</p>
        {payload.map((entry: TooltipPayloadEntry, index: number) => (
          <p key={index} className="text-white text-sm flex items-center gap-2">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
            <span>{entry.name}: </span>
            <span className="font-mono">{typeof entry.value === 'number' ? entry.value.toLocaleString() : String(entry.value ?? '—')}</span>
            {entry.payload?.unit && <span className="text-slate-500">{entry.payload.unit}</span>}
          </p>
        ))}
      </div>
    );
  }
  return null;
}

const EMPTY = <div className="h-full flex items-center justify-center text-slate-500">No data yet</div>;

const AXIS_PROPS = {
  stroke: '#64748b',
  fontSize: 11,
  tickLine: false,
} as const;

function LineChartComponent({ data, color, unit, showArea = true }: { data: ChartDataPoint[]; color: string; unit?: string; showArea?: boolean }) {
  const fmt = useMemo(() => makeDateFormatter(data.map((d) => d.date)), [data]);
  if (!data.length) return EMPTY;
  const rows = data.map((d) => ({ ...d, unit }));

  // Area must live in a ComposedChart (LineChart ignores <Area>).
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={rows} margin={{ top: 5, right: 30, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
        <XAxis dataKey="date" {...AXIS_PROPS} axisLine={{ stroke: '#1e293b' }} tickFormatter={fmt} />
        <YAxis {...AXIS_PROPS} axisLine={false} domain={['auto', 'auto']} tickFormatter={(val) => Number(val).toLocaleString()} />
        <Tooltip content={<CustomTooltip labelFormatter={fmt} />} />
        {showArea && (
          <Area type="monotone" dataKey="value" stroke="none" fill={color} fillOpacity={0.1} legendType="none" tooltipType="none" />
        )}
        <Line
          type="monotone"
          dataKey="value"
          name="Value"
          stroke={color}
          strokeWidth={2}
          dot={data.length <= 31 ? { r: 3 } : false}
          activeDot={{ r: 6, strokeWidth: 2 }}
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

function BarChartComponent({ data, color, unit, categorical = false }: { data: ChartDataPoint[]; color: string; unit?: string; categorical?: boolean }) {
  const fmt = useMemo(() => (categorical ? (v: unknown) => String(v) : makeDateFormatter(data.map((d) => d.date))), [data, categorical]);
  if (!data.length) return EMPTY;
  const rows = data.map((d) => ({ ...d, unit }));

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={rows} margin={{ top: 5, right: 30, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
        <XAxis dataKey="date" {...AXIS_PROPS} axisLine={{ stroke: '#1e293b' }} tickFormatter={fmt} />
        <YAxis {...AXIS_PROPS} axisLine={false} tickFormatter={(val) => Number(val).toLocaleString()} />
        <Tooltip content={<CustomTooltip labelFormatter={fmt} />} />
        <Bar dataKey="value" name="Value" fill={color} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function DualLineChartComponent({ data1, data2, color1, color2, label1, label2 }: {
  data1: ChartDataPoint[];
  data2: ChartDataPoint[];
  color1: string;
  color2: string;
  label1: string;
  label2: string;
}) {
  // Merge by date key (not array index) — the series can have different days.
  const combinedData = useMemo(() => {
    const byDate = new Map<string, Record<string, string | number | null>>();
    for (const d of data1) byDate.set(d.date, { date: d.date, [label1]: d.value, [label2]: null });
    for (const d of data2) byDate.set(d.date, { ...(byDate.get(d.date) ?? { date: d.date, [label1]: null }), [label2]: d.value });
    return Array.from(byDate.values()).sort((a, b) => (String(a.date) < String(b.date) ? -1 : 1));
  }, [data1, data2, label1, label2]);
  const fmt = useMemo(() => makeDateFormatter(combinedData.map((d) => String(d.date))), [combinedData]);
  if (!data1.length && !data2.length) return EMPTY;

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={combinedData} margin={{ top: 5, right: 30, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
        <XAxis dataKey="date" {...AXIS_PROPS} axisLine={{ stroke: '#1e293b' }} tickFormatter={fmt} />
        <YAxis {...AXIS_PROPS} axisLine={false} tickFormatter={(val) => Number(val).toLocaleString()} />
        <Tooltip content={<CustomTooltip labelFormatter={fmt} />} />
        <Line type="monotone" dataKey={label1} stroke={color1} strokeWidth={2} dot={{ r: 3 }} name={label1} connectNulls />
        <Line type="monotone" dataKey={label2} stroke={color2} strokeWidth={2} dot={{ r: 3 }} name={label2} connectNulls />
        <Legend />
      </LineChart>
    </ResponsiveContainer>
  );
}

function pct(value: number | null | undefined, target: number | null | undefined): number | undefined {
  if (value == null || !target) return undefined;
  return Math.max(0, Math.min(100, (value / target) * 100));
}

function WeeklyReportView({ report }: { report: WeeklyReport }) {
  const t = report.targets;
  const avgCal = typeof report.nutrition.avgCalories.value === 'number' ? report.nutrition.avgCalories.value : null;
  const avgProt = typeof report.nutrition.avgProtein.value === 'number' ? report.nutrition.avgProtein.value : null;
  const perWeek = typeof report.workouts.frequency.value === 'number' ? report.workouts.frequency.value : 0;
  return (
    <div className="space-y-6">
      <p className="text-slate-400 text-sm">
        Last 7 days: {formatPeriod(report.period)} · trends compared {report.period.comparison}
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatusCard
          title="Workouts"
          value={displayValue(report.workouts.completed.value)}
          unit={report.workouts.completed.unit}
          subtitle={`${perWeek}/week`}
          icon="💪"
          color="#22c55e"
        />
        <StatusCard
          title="Volume"
          value={displayValue(report.workouts.totalVolume.value)}
          unit={report.workouts.totalVolume.value !== null ? report.workouts.totalVolume.unit : undefined}
          subtitle={report.workouts.totalVolume.context || (report.workouts.totalVolume.value === null ? 'No data yet' : 'No previous-period data')}
          icon="📊"
          color="#3b82f6"
        />
        <StatusCard
          title="Calories (avg/day)"
          value={displayValue(avgCal)}
          unit={avgCal !== null ? 'kcal' : undefined}
          subtitle={avgCal === null ? 'No data yet' : t.calories ? `Target: ${t.calories.toLocaleString()} kcal · ${displayValue(report.nutrition.adherenceScore.value)}% adherence` : 'No calorie target set'}
          icon="🔥"
          color="#eab308"
          progress={pct(avgCal, t.calories)}
        />
        <StatusCard
          title="Protein (avg/day)"
          value={displayValue(avgProt)}
          unit={avgProt !== null ? 'g' : undefined}
          subtitle={avgProt === null ? 'No data yet' : t.protein ? `Target: ${t.protein}g` : 'No protein target set'}
          icon="🥩"
          color="#ef4444"
          progress={pct(avgProt, t.protein)}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartContainer title="Training Volume (kg/day)">
          <BarChartComponent data={report.series.volume} color="#3b82f6" unit="kg" />
        </ChartContainer>
        <ChartContainer title="Daily Calories (kcal)">
          <BarChartComponent data={report.series.calories} color="#eab308" unit="kcal" />
        </ChartContainer>
        <ChartContainer title="Daily Steps">
          <LineChartComponent data={report.series.steps} color="#06b6d4" unit="steps" />
        </ChartContainer>
        <ChartContainer title="Sleep Duration (h)">
          <LineChartComponent data={report.series.sleep} color="#8b5cf6" unit="h" />
        </ChartContainer>
      </div>

      <div className="space-y-4">
        <h2 className="text-white font-semibold text-lg">Weekly Insights</h2>
        {report.insights.length === 0 ? (
          <p className="text-slate-500">No data yet for this period.</p>
        ) : (
          <AnimatePresence mode="popLayout">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {report.insights.map((insight, i) => (
                <InsightCard key={`${insight.type}-${i}`} insight={insight} index={i} />
              ))}
            </div>
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}

function trendSubtitle(trend: Trend | null): string {
  if (!trend) return 'Not enough data in both periods';
  if (trend.previous === 0) return `No data in the previous period (${trend.period.replace(/^vs /, '')})`;
  return `${trend.changePercent >= 0 ? '+' : ''}${trend.changePercent.toFixed(1)}% ${trend.period}`;
}

function MonthlyReportView({ report }: { report: MonthlyReport }) {
  const c = report.workouts.consistency;
  return (
    <div className="space-y-6">
      <p className="text-slate-400 text-sm">
        Last 30 days: {formatPeriod(report.period)} · trends compare period averages {report.period.comparison}
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatusCard
          title="Weight (avg)"
          value={report.weight.trend ? report.weight.trend.current.toFixed(1) : '—'}
          unit={report.weight.trend ? 'kg' : undefined}
          subtitle={trendSubtitle(report.weight.trend)}
          icon="⚖️"
          color={report.weight.trend ? getTrendColor(report.weight.trend.direction) : '#64748b'}
        />
        <StatusCard
          title="Body Fat (avg)"
          value={report.weight.bodyFatTrend ? report.weight.bodyFatTrend.current.toFixed(1) : '—'}
          unit={report.weight.bodyFatTrend ? '%' : undefined}
          subtitle={trendSubtitle(report.weight.bodyFatTrend)}
          icon="📏"
          color={report.weight.bodyFatTrend ? getTrendColor(report.weight.bodyFatTrend.direction) : '#64748b'}
        />
        <StatusCard
          title="Workout Consistency"
          value={report.workouts.perWeek.toFixed(1)}
          unit="/week"
          subtitle={c ? trendSubtitle(c) : 'No workouts in either period'}
          icon="📅"
          color={c ? getTrendColor(c.direction) : '#64748b'}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartContainer title="Weight (kg, last value per day)">
          <LineChartComponent data={report.series.weight} color="#22c55e" unit="kg" />
        </ChartContainer>
        <ChartContainer title="Strength Progression (avg volume per session, kg)">
          <BarChartComponent
            categorical
            data={report.workouts.strengthProgression.slice(0, 5).map((t) => ({ date: t.label, value: t.current }))}
            color="#3b82f6"
            unit="kg"
          />
        </ChartContainer>
        <ChartContainer title={report.targets.calories ? `Calories as % of target (${report.targets.calories.toLocaleString()} kcal)` : 'Calorie Adherence'}>
          {report.targets.calories ? (
            <LineChartComponent data={report.series.calorieAdherence} color="#eab308" unit="%" />
          ) : (
            <div className="h-full flex items-center justify-center text-slate-500">No calorie target set</div>
          )}
        </ChartContainer>
        <ChartContainer title="Protein Intake (g/day)">
          <LineChartComponent data={report.series.protein} color="#ef4444" unit="g" />
        </ChartContainer>
      </div>

      <div className="space-y-4">
        <h2 className="text-white font-semibold text-lg">Monthly Insights</h2>
        {report.insights.length === 0 ? (
          <p className="text-slate-500">No data yet for this period.</p>
        ) : (
          <AnimatePresence mode="popLayout">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {report.insights.map((insight, i) => (
                <InsightCard key={`${insight.type}-${i}`} insight={insight} index={i} />
              ))}
            </div>
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}

function StatusCard({ title, value, unit, subtitle, icon, color, progress }: {
  title: string;
  value: string | number;
  unit?: string;
  subtitle: string;
  icon: string;
  color: string;
  /** 0-100; the bar is only shown when there is a real value AND target. */
  progress?: number;
}) {
  return (
    <motion.div
      className="bg-slate-900/50 border border-slate-800/50 rounded-xl p-5"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-slate-400 text-sm font-medium">{title}</p>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-3xl font-bold text-white">{value}</span>
            {unit && <span className="text-slate-500 text-sm">{unit}</span>}
          </div>
          <p className="text-slate-500 text-sm mt-1">{subtitle}</p>
        </div>
        <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl" style={{ background: `${color}20` }}>
          {icon}
        </div>
      </div>
      {progress !== undefined && (
        <div className="mt-3 h-1.5 bg-slate-800 rounded-full overflow-hidden" title={`${Math.round(progress)}% of target`}>
          <div className="h-full rounded-full" style={{ width: `${progress}%`, background: color }} />
        </div>
      )}
    </motion.div>
  );
}

function InsightsView({ insights }: { insights: InsightsResponse }) {
  const tabs = [
    { key: 'facts', label: 'Facts', count: insights.facts.length, color: '#22c55e' },
    { key: 'trends', label: 'Trends', count: insights.trends.length, color: '#3b82f6' },
    { key: 'estimates', label: 'Estimates', count: insights.estimates.length, color: '#f97316' },
    { key: 'recommendations', label: 'Recommendations', count: insights.recommendations.length, color: '#ef4444' },
  ];

  const [activeTab, setActiveTab] = useState<'facts' | 'trends' | 'estimates' | 'recommendations'>('recommendations');

  const tabData = {
    facts: insights.facts,
    trends: insights.trends,
    estimates: insights.estimates,
    recommendations: insights.recommendations,
  };

  return (
    <div className="space-y-6">
      {/* Tab Navigation */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as typeof activeTab)}
            className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
              activeTab === tab.key
                ? 'text-white'
                : 'text-slate-500 hover:text-slate-300'
            }`}
            style={{
              background: activeTab === tab.key ? `${tab.color}30` : 'transparent',
              border: activeTab === tab.key ? `1px solid ${tab.color}50` : '1px solid transparent',
            }}
          >
            {tab.label} <span className="ml-1 text-xs opacity-70">({tab.count})</span>
          </button>
        ))}
      </div>

      {/* Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {tabData[activeTab].map((insight, i) => (
              <InsightCard key={`${activeTab}-${i}`} insight={insight} index={i} />
            ))}
          </div>
          {tabData[activeTab].length === 0 && (
            <div className="text-center py-12 text-slate-500">
              No {activeTab} available for this period
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

interface AppliedRange {
  range: TimeRange | 'custom';
  start?: string; // yyyy-mm-dd (custom only)
  end?: string; // yyyy-mm-dd (custom only)
}

/** Presets send only `range`; custom sends start+end. `override` forces a fixed preset (keeps custom end). */
function rangeParams(applied: AppliedRange, override?: TimeRange): URLSearchParams {
  const params = new URLSearchParams();
  if (override) {
    params.set('range', override);
    if (applied.range === 'custom' && applied.end) params.set('end', applied.end);
  } else {
    params.set('range', applied.range);
    if (applied.range === 'custom' && applied.start && applied.end) {
      params.set('start', applied.start);
      params.set('end', applied.end);
    }
  }
  return params;
}

function rangeLabel(applied: AppliedRange): string {
  if (applied.range === 'custom' && applied.start && applied.end) {
    const fmt = makeDateFormatter([applied.start, applied.end]);
    return `${fmt(applied.start)} – ${fmt(applied.end)}`;
  }
  return TIME_RANGES.find((r) => r.value === applied.range)?.label ?? applied.range;
}

function ChartView({ metric, applied }: { metric: string; applied: AppliedRange }) {
  const [chartData, setChartData] = useState<ChartSeries[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const params = rangeParams(applied);
        params.set('metric', metric);
        const response = await fetch(`/api/analytics/charts?${params}`);
        if (!response.ok) throw new Error(await readError(response));
        const data: ChartResponse = await response.json();
        if (!cancelled) setChartData(data.data);
      } catch (err) {
        if (!cancelled) {
          setChartData([]);
          setError(err instanceof Error ? err.message : 'Failed to load chart');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchData();
    return () => {
      cancelled = true;
    };
  }, [metric, applied]);

  const metricInfo = CHART_METRICS.find(m => m.key === metric);
  const isDualMetric = metric === 'sleep';
  const title = `${metricInfo?.label || metric} (${rangeLabel(applied)})`;

  return (
    <ChartContainer title={title}>
      {loading ? (
        <div className="h-full flex items-center justify-center text-slate-500">Loading...</div>
      ) : error ? (
        <div className="h-full flex items-center justify-center text-red-400 text-sm">{error}</div>
      ) : isDualMetric && chartData.length >= 2 ? (
        <DualLineChartComponent
          data1={chartData[0].data}
          data2={chartData[1].data}
          color1={chartData[0].color || CHART_COLORS[0]}
          color2={chartData[1].color || CHART_COLORS[1]}
          label1={chartData[0].label}
          label2={chartData[1].label}
        />
      ) : chartData[0] ? (
        <LineChartComponent
          data={chartData[0].data}
          color={chartData[0].color || CHART_COLORS[0]}
          unit={metricInfo?.unit}
        />
      ) : (
        EMPTY
      )}
    </ChartContainer>
  );
}

type ViewKey = 'weekly' | 'monthly' | 'insights';

export default function AnalyticsPage() {
  // Applied range drives fetching; the custom date inputs are drafts until "Apply".
  const [applied, setApplied] = useState<AppliedRange>({ range: '30d' });
  const [draftStart, setDraftStart] = useState('');
  const [draftEnd, setDraftEnd] = useState('');
  const [viewMode, setViewMode] = useState<'weekly' | 'monthly' | 'insights' | 'charts'>('weekly');
  const [selectedMetric, setSelectedMetric] = useState<string>('weight');
  const [maxDate, setMaxDate] = useState<string>('');

  const [weeklyReport, setWeeklyReport] = useState<WeeklyReport | null>(null);
  const [monthlyReport, setMonthlyReport] = useState<MonthlyReport | null>(null);
  const [insights, setInsights] = useState<InsightsResponse | null>(null);
  const [errors, setErrors] = useState<Partial<Record<ViewKey, string>>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setMaxDate(toDateKey(new Date()));
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    const nextErrors: Partial<Record<ViewKey, string>> = {};
    // Weekly = 7 days, Monthly = 30 days, both ending at the selected end date (today by default).
    // Insights use the selected range.
    async function load<T>(url: string, key: ViewKey, set: (v: T | null) => void) {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(await readError(res));
        set((await res.json()) as T);
      } catch (err) {
        set(null);
        nextErrors[key] = err instanceof Error ? err.message : 'Request failed';
      }
    }
    await Promise.all([
      load<WeeklyReport>(`/api/analytics/weekly?${rangeParams(applied, '7d')}`, 'weekly', setWeeklyReport),
      load<MonthlyReport>(`/api/analytics/monthly?${rangeParams(applied, '30d')}`, 'monthly', setMonthlyReport),
      load<InsightsResponse>(`/api/analytics/insights?${rangeParams(applied)}`, 'insights', setInsights),
    ]);
    setErrors(nextErrors);
    setLoading(false);
  }, [applied]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const customInvalid = !draftStart || !draftEnd || draftStart > draftEnd;
  const handleCustomRange = () => {
    if (customInvalid) return;
    setApplied({ range: 'custom', start: draftStart, end: draftEnd });
  };

  const currentError = viewMode === 'charts' ? undefined : errors[viewMode];

  return (
    <div className="min-h-screen bg-slate-950 pt-4 pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div className="mb-8" initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl font-bold text-white mb-2">Analytics & Reports</h1>
          <p className="text-slate-400">Calculated from the data you have logged</p>
        </motion.div>

        {/* Date Range Selector */}
        <motion.div className="mb-6 flex flex-wrap items-center gap-4" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex flex-wrap items-center gap-2">
            {TIME_RANGES.map(r => (
              <button
                key={r.value}
                onClick={() => setApplied({ range: r.value })}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                  applied.range === r.value
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/25'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2 ml-auto">
            <input
              type="date"
              aria-label="Custom range start"
              value={draftStart}
              onChange={(e) => setDraftStart(e.target.value)}
              className="px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500"
              max={draftEnd || maxDate}
            />
            <span className="text-slate-500">to</span>
            <input
              type="date"
              aria-label="Custom range end"
              value={draftEnd}
              onChange={(e) => setDraftEnd(e.target.value)}
              className="px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500"
              min={draftStart || undefined}
              max={maxDate}
            />
            <button
              onClick={handleCustomRange}
              disabled={customInvalid}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed ${
                applied.range === 'custom' ? 'bg-blue-600 text-white' : 'bg-slate-700 text-white hover:bg-slate-600'
              }`}
            >
              Apply
            </button>
          </div>
        </motion.div>
        <p className="-mt-3 mb-6 text-xs text-slate-500">
          Selected range ({rangeLabel(applied)}) applies to Insights and Charts. The Weekly and Monthly reports always cover the 7 / 30 days ending {applied.range === 'custom' && applied.end ? 'on the selected end date' : 'today'}.
        </p>

        {/* View Mode Tabs */}
        <motion.div className="mb-6" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex gap-2 bg-slate-900/50 border border-slate-800/50 rounded-xl p-1 overflow-x-auto">
            {[
              { key: 'weekly', label: 'Weekly Report', icon: '📊' },
              { key: 'monthly', label: 'Monthly Report', icon: '📈' },
              { key: 'insights', label: 'Insights', icon: '💡' },
              { key: 'charts', label: 'Charts', icon: '📉' },
            ].map(tab => (
              <button
                key={tab.key}
                onClick={() => setViewMode(tab.key as typeof viewMode)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
                  viewMode === tab.key
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </motion.div>

        {loading && viewMode !== 'charts' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map(i => (
              <motion.div key={i} className="bg-slate-900/50 border border-slate-800/50 rounded-xl p-6 h-64" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
                <div className="space-y-4">
                  <div className="h-4 w-1/3 bg-slate-800 rounded animate-pulse" />
                  <div className="h-32 bg-slate-800 rounded animate-pulse" />
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {!loading && currentError && (
          <div className="text-center py-12">
            <p className="text-red-400 mb-4">Failed to load {viewMode} data: {currentError}</p>
            <button onClick={fetchData} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-500">
              Retry
            </button>
          </div>
        )}

        {(!loading || viewMode === 'charts') && (
          <AnimatePresence mode="wait">
            {viewMode === 'weekly' && weeklyReport && (
              <motion.div key="weekly" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
                <WeeklyReportView report={weeklyReport} />
              </motion.div>
            )}
            {viewMode === 'monthly' && monthlyReport && (
              <motion.div key="monthly" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
                <MonthlyReportView report={monthlyReport} />
              </motion.div>
            )}
            {viewMode === 'insights' && insights && (
              <motion.div key="insights" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
                <p className="text-slate-400 text-sm mb-4">{formatPeriod(insights.period)} · trends {insights.period.comparison}</p>
                <InsightsView insights={insights} />
              </motion.div>
            )}
            {viewMode === 'charts' && (
              <motion.div key="charts" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
                <div className="mb-6">
                  <label className="block text-slate-400 text-sm mb-2">Select Metric</label>
                  <select
                    value={selectedMetric}
                    onChange={(e) => setSelectedMetric(e.target.value)}
                    className="w-full max-w-xs px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:border-blue-500"
                  >
                    {CHART_METRICS.map(m => (
                      <option key={m.key} value={m.key}>{m.label} ({m.unit})</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <ChartView metric={selectedMetric} applied={applied} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
