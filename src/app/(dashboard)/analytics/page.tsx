'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Line, Area, LineChart,
  PieChart, Pie, Cell, Legend,
} from 'recharts';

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
  value: string | number;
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

interface WeeklyReport {
  period: { start: string; end: string };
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
  insights: Insight[];
}

interface MonthlyReport {
  period: { start: string; end: string };
  weight: {
    trend: Trend | null;
    bodyFatTrend: Trend | null;
    measurements: Record<string, Trend | null>;
  };
  workouts: {
    consistency: Trend;
    strengthProgression: Trend[];
  };
  nutrition: {
    consistency: Trend;
    proteinTrend: Trend;
  };
  cardio: {
    progression: Trend;
  };
  habits: {
    progression: Trend;
  };
  photos: {
    timeline: Array<{ date: string; types: string[]; weight?: number; bodyFat?: number }>;
  };
  insights: Insight[];
}

interface InsightsResponse {
  period: { start: string; end: string };
  facts: Fact[];
  trends: Trend[];
  estimates: Estimate[];
  recommendations: Recommendation[];
  all: Insight[];
}

interface ChartResponse {
  metric: string;
  range: string;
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

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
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
              <span className="text-2xl font-bold text-white">{insight.value}</span>
              {insight.unit && <span className="text-slate-500 text-sm">{insight.unit}</span>}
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
                {icon} {insight.changePercent >= 0 ? '+' : ''}{insight.changePercent.toFixed(1)}%
              </span>
            </div>
            <p className="text-slate-500 text-xs mt-1">vs {insight.period}</p>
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

function CustomTooltip({ active, payload, label }: any) {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-900 border border-slate-700 rounded-lg p-3 shadow-xl">
        <p className="text-slate-300 text-sm font-medium mb-2">{label}</p>
        {payload.map((entry: any, index: number) => (
          <p key={index} className="text-white text-sm flex items-center gap-2">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
            <span>{entry.name}: </span>
            <span className="font-mono">{entry.value.toLocaleString()}</span>
            {entry.payload?.unit && <span className="text-slate-500">{entry.payload.unit}</span>}
          </p>
        ))}
      </div>
    );
  }
  return null;
}

function LineChartComponent({ data, color, unit, showArea = true }: { data: ChartDataPoint[]; color: string; unit?: string; showArea?: boolean }) {
  if (!data.length) return <div className="h-full flex items-center justify-center text-slate-500">No data available</div>;

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 5, right: 30, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
        <XAxis
          dataKey="date"
          stroke="#64748b"
          fontSize={11}
          tickLine={false}
          axisLine={{ stroke: '#1e293b' }}
          tickFormatter={formatDate}
        />
        <YAxis
          stroke="#64748b"
          fontSize={11}
          tickLine={false}
          axisLine={false}
          tickFormatter={(val) => val.toLocaleString()}
        />
        <Tooltip content={<CustomTooltip />} />
        {showArea && (
          <Area
            type="monotone"
            dataKey="value"
            stroke={color}
            fill={color}
            fillOpacity={0.1}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 6, strokeWidth: 2 }}
          />
        )}
        <Line
          type="monotone"
          dataKey="value"
          stroke={color}
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 6, strokeWidth: 2 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

function BarChartComponent({ data, color, unit }: { data: ChartDataPoint[]; color: string; unit?: string }) {
  if (!data.length) return <div className="h-full flex items-center justify-center text-slate-500">No data available</div>;

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 5, right: 30, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
        <XAxis
          dataKey="date"
          stroke="#64748b"
          fontSize={11}
          tickLine={false}
          axisLine={{ stroke: '#1e293b' }}
          tickFormatter={formatDate}
        />
        <YAxis
          stroke="#64748b"
          fontSize={11}
          tickLine={false}
          axisLine={false}
          tickFormatter={(val) => val.toLocaleString()}
        />
        <Tooltip content={<CustomTooltip />} />
        <Bar dataKey="value" fill={color} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function DualLineChartComponent({ data1, data2, color1, color2, label1, label2, unit1, unit2 }: {
  data1: ChartDataPoint[];
  data2: ChartDataPoint[];
  color1: string;
  color2: string;
  label1: string;
  label2: string;
  unit1?: string;
  unit2?: string;
}) {
  if (!data1.length && !data2.length) return <div className="h-full flex items-center justify-center text-slate-500">No data available</div>;

  const combinedData = data1.map((d, i) => ({
    date: d.date,
    [label1]: d.value,
    [label2]: data2[i]?.value ?? 0,
  }));

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={combinedData} margin={{ top: 5, right: 30, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
        <XAxis
          dataKey="date"
          stroke="#64748b"
          fontSize={11}
          tickLine={false}
          axisLine={{ stroke: '#1e293b' }}
          tickFormatter={formatDate}
        />
        <YAxis
          stroke="#64748b"
          fontSize={11}
          tickLine={false}
          axisLine={false}
          tickFormatter={(val) => val.toLocaleString()}
        />
        <Tooltip content={<CustomTooltip />} />
        <Line type="monotone" dataKey={label1} stroke={color1} strokeWidth={2} dot={false} name={label1} />
        <Line type="monotone" dataKey={label2} stroke={color2} strokeWidth={2} dot={false} name={label2} />
        <Legend />
      </LineChart>
    </ResponsiveContainer>
  );
}

function WeeklyReportView({ report }: { report: WeeklyReport }) {
  return (
    <div className="space-y-6">
      {/* Status Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatusCard
          title="Workouts"
          value={report.workouts.completed.value}
          unit={report.workouts.completed.unit}
          subtitle={report.workouts.frequency.context || 'Target: 3+ per week'}
          icon="💪"
          color="#22c55e"
        />
        <StatusCard
          title="Volume"
          value={report.workouts.totalVolume.value}
          unit={report.workouts.totalVolume.unit}
          subtitle={report.workouts.exerciseProgression[0] ? `${report.workouts.exerciseProgression[0].changePercent >= 0 ? '+' : ''}${report.workouts.exerciseProgression[0].changePercent.toFixed(1)}%` : 'No trend'}
          icon="📊"
          color="#3b82f6"
        />
        <StatusCard
          title="Calories"
          value={report.nutrition.avgCalories.value}
          unit={report.nutrition.avgCalories.unit}
          subtitle={`${report.nutrition.adherenceScore.value}% adherence`}
          icon="🔥"
          color="#eab308"
        />
        <StatusCard
          title="Protein"
          value={report.nutrition.avgProtein.value}
          unit={report.nutrition.avgProtein.unit}
          subtitle={`Target: ${typeof report.workouts.completed.value === 'number' && report.workouts.completed.value > 0 ? '180g' : 'N/A'}`}
          icon="🥩"
          color="#ef4444"
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartContainer title="Training Volume (7d)">
          <LineChartComponent data={report.workouts.exerciseProgression.length > 0 ? [{ date: 'Mon', value: 0 }] : []} color="#3b82f6" />
        </ChartContainer>
        <ChartContainer title="Daily Calories (7d)">
          <BarChartComponent data={[{ date: 'Mon', value: 0 }]} color="#eab308" />
        </ChartContainer>
        <ChartContainer title="Steps Trend (7d)">
          <LineChartComponent data={[{ date: 'Mon', value: 0 }]} color="#06b6d4" />
        </ChartContainer>
        <ChartContainer title="Sleep Duration (7d)">
          <LineChartComponent data={[{ date: 'Mon', value: 0 }]} color="#8b5cf6" />
        </ChartContainer>
      </div>

      {/* Insights */}
      <div className="space-y-4">
        <h2 className="text-white font-semibold text-lg">Weekly Insights</h2>
        <AnimatePresence mode="popLayout">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {report.insights.map((insight, i) => (
              <InsightCard key={`${insight.type}-${i}`} insight={insight} index={i} />
            ))}
          </div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function MonthlyReportView({ report }: { report: MonthlyReport }) {
  return (
    <div className="space-y-6">
      {/* Body Composition */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatusCard
          title="Weight Trend"
          value={report.weight.trend ? report.weight.trend.current.toFixed(1) : '—'}
          unit="kg"
          subtitle={report.weight.trend ? `${report.weight.trend.changePercent >= 0 ? '+' : ''}${report.weight.trend.changePercent.toFixed(1)}% MoM` : 'Insufficient data'}
          icon="⚖️"
          color={report.weight.trend ? getTrendColor(report.weight.trend.direction) : '#64748b'}
        />
        <StatusCard
          title="Body Fat Trend"
          value={report.weight.bodyFatTrend ? report.weight.bodyFatTrend.current.toFixed(1) : '—'}
          unit="%"
          subtitle={report.weight.bodyFatTrend ? `${report.weight.bodyFatTrend.changePercent >= 0 ? '+' : ''}${report.weight.bodyFatTrend.changePercent.toFixed(1)}% MoM` : 'Insufficient data'}
          icon="📏"
          color={report.weight.bodyFatTrend ? getTrendColor(report.weight.bodyFatTrend.direction) : '#64748b'}
        />
        <StatusCard
          title="Workout Consistency"
          value={report.workouts.consistency.current.toFixed(1)}
          unit="/week"
          subtitle={`${report.workouts.consistency.changePercent >= 0 ? '+' : ''}${report.workouts.consistency.changePercent.toFixed(1)}% MoM`}
          icon="📅"
          color={getTrendColor(report.workouts.consistency.direction)}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartContainer title="Weight Trend (Monthly)">
          <LineChartComponent data={[{ date: 'Week 1', value: 0 }]} color="#22c55e" />
        </ChartContainer>
        <ChartContainer title="Strength Progression">
          <BarChartComponent data={report.workouts.strengthProgression.slice(0, 5).map((t, i) => ({ date: t.label, value: t.current }))} color="#3b82f6" />
        </ChartContainer>
        <ChartContainer title="Calorie Adherence (Monthly)">
          <LineChartComponent data={[{ date: 'Week 1', value: 0 }]} color="#eab308" />
        </ChartContainer>
        <ChartContainer title="Protein Intake (Monthly)">
          <LineChartComponent data={[{ date: 'Week 1', value: 0 }]} color="#ef4444" />
        </ChartContainer>
      </div>

      {/* Insights */}
      <div className="space-y-4">
        <h2 className="text-white font-semibold text-lg">Monthly Insights</h2>
        <AnimatePresence mode="popLayout">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {report.insights.map((insight, i) => (
              <InsightCard key={`${insight.type}-${i}`} insight={insight} index={i} />
            ))}
          </div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function StatusCard({ title, value, unit, subtitle, icon, color }: {
  title: string;
  value: string | number;
  unit?: string;
  subtitle: string;
  icon: string;
  color: string;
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
      <div className="mt-3 h-1.5 bg-slate-800 rounded-full overflow-hidden">
        <div className="h-full rounded-full" style={{ width: '60%', background: color }} />
      </div>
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
            onClick={() => setActiveTab(tab.key as any)}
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

function ChartView({ metric, range }: { metric: string; range: TimeRange }) {
  const [chartData, setChartData] = useState<ChartSeries[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/analytics/charts?metric=${metric}&range=${range}`);
        if (response.ok) {
          const data = await response.json();
          setChartData(data.data);
        }
      } catch (error) {
        console.error('Failed to fetch chart data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [metric, range]);

  const metricInfo = CHART_METRICS.find(m => m.key === metric);
  const isDualMetric = metric === 'sleep';

  if (loading) {
    return (
      <ChartContainer title={`${metricInfo?.label || metric} (${TIME_RANGES.find(r => r.value === range)?.label})`}>
        <div className="h-full flex items-center justify-center text-slate-500">Loading...</div>
      </ChartContainer>
    );
  }

  return (
    <ChartContainer title={`${metricInfo?.label || metric} (${TIME_RANGES.find(r => r.value === range)?.label})`}>
      {isDualMetric && chartData.length >= 2 ? (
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
        <div className="h-full flex items-center justify-center text-slate-500">No data available</div>
      )}
    </ChartContainer>
  );
}

export default function AnalyticsPage() {
  const [range, setRange] = useState<TimeRange>('30d');
  const [customStart, setCustomStart] = useState<Date | null>(null);
  const [customEnd, setCustomEnd] = useState<Date | null>(null);
  const [viewMode, setViewMode] = useState<'weekly' | 'monthly' | 'insights' | 'charts'>('weekly');
  const [selectedMetric, setSelectedMetric] = useState<string>('weight');
  const [maxDate, setMaxDate] = useState<string>('');

  const [weeklyReport, setWeeklyReport] = useState<WeeklyReport | null>(null);
  const [monthlyReport, setMonthlyReport] = useState<MonthlyReport | null>(null);
  const [insights, setInsights] = useState<InsightsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMaxDate(new Date().toISOString().split('T')[0]);
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set('range', range);
      if (customStart) params.set('start', customStart.toISOString());
      if (customEnd) params.set('end', customEnd.toISOString());

      const [weeklyRes, monthlyRes, insightsRes] = await Promise.all([
        fetch(`/api/analytics/weekly?${params}`),
        fetch(`/api/analytics/monthly?${params}`),
        fetch(`/api/analytics/insights?${params}`),
      ]);

      if (weeklyRes.ok) setWeeklyReport(await weeklyRes.json());
      if (monthlyRes.ok) setMonthlyReport(await monthlyRes.json());
      if (insightsRes.ok) setInsights(await insightsRes.json());

      if (!weeklyRes.ok && !monthlyRes.ok && !insightsRes.ok) {
        setError('Failed to load analytics data');
      }
    } catch (err) {
      console.error('Analytics fetch error:', err);
      setError('Failed to load analytics data');
    } finally {
      setLoading(false);
    }
  }, [range, customStart, customEnd]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleCustomRange = () => {
    if (customStart && customEnd) {
      setRange('custom' as TimeRange);
    }
  };

  if (error && !weeklyReport && !monthlyReport && !insights) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 mb-4">{error}</p>
          <button onClick={fetchData} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-500">
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 pt-4 pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div className="mb-8" initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl font-bold text-white mb-2">Analytics & Reports</h1>
          <p className="text-slate-400">Comprehensive fitness intelligence across all domains</p>
        </motion.div>

        {/* Date Range Selector */}
        <motion.div className="mb-6 flex flex-wrap items-center gap-4" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center gap-2">
            {TIME_RANGES.map(r => (
              <button
                key={r.value}
                onClick={() => { setRange(r.value); setCustomStart(null); setCustomEnd(null); }}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                  range === r.value
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/25'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 ml-auto">
            <input
              type="date"
              value={customStart ? customStart.toISOString().split('T')[0] : ''}
              onChange={(e) => setCustomStart(e.target.value ? new Date(e.target.value) : null)}
              className="px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500"
              max={maxDate}
            />
            <span className="text-slate-500">to</span>
            <input
              type="date"
              value={customEnd ? customEnd.toISOString().split('T')[0] : ''}
              onChange={(e) => setCustomEnd(e.target.value ? new Date(e.target.value) : null)}
              className="px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-sm text-white focus:outline-none focus:border-blue-500"
              max={maxDate}
            />
            <button
              onClick={handleCustomRange}
              disabled={!customStart || !customEnd}
              className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Apply
            </button>
          </div>
        </motion.div>

        {/* View Mode Tabs */}
        <motion.div className="mb-6" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex gap-2 bg-slate-900/50 border border-slate-800/50 rounded-xl p-1">
            {[
              { key: 'weekly', label: 'Weekly Report', icon: '📊' },
              { key: 'monthly', label: 'Monthly Report', icon: '📈' },
              { key: 'insights', label: 'Insights', icon: '💡' },
              { key: 'charts', label: 'Charts', icon: '📉' },
            ].map(tab => (
              <button
                key={tab.key}
                onClick={() => setViewMode(tab.key as any)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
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

        {/* Loading State */}
        {loading && (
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

        {/* Content */}
        {!loading && (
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
                  <ChartView metric={selectedMetric} range={range} />
                </div>
              </motion.div>
            )}
            {!loading && !weeklyReport && !monthlyReport && !insights && viewMode !== 'charts' && (
              <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-12">
                <p className="text-slate-500">No data available for this period. Start tracking to see analytics!</p>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}