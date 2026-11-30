'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { parseDateKey } from '@/lib/dates';

/**
 * Daily charts fed with REAL data only. `date` is a local `yyyy-mm-dd` key;
 * `null` means nothing was logged that day (rendered as a gap, not as 0).
 * When no day has data, an empty state is shown — there are no default/demo datasets.
 */

export interface DailyPoint {
  date: string;
  value: number | null;
}

export interface WeeklyWorkoutDatum {
  date: string;
  workouts: number;
  volume: number | null;
}

export interface WeeklyNutritionDatum {
  date: string;
  calories: number | null;
  protein: number | null;
}

function dayLabel(key: string): string {
  const d = parseDateKey(key);
  return d ? d.toLocaleDateString(undefined, { weekday: 'short' }) : key;
}

function fullLabel(key: unknown): string {
  const d = parseDateKey(key);
  return d ? d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }) : String(key ?? '');
}

const TOOLTIP_STYLE = {
  backgroundColor: 'var(--color-bg-card)',
  border: '1px solid var(--color-border-primary)',
  borderRadius: '12px',
};

function ChartShell({ height, children }: { height: string; children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className={height}
    >
      {children}
    </motion.div>
  );
}

function ChartMessage({ height, text }: { height: string; text: string }) {
  return (
    <div className={cn(height, 'flex items-center justify-center text-sm text-text-muted')}>{text}</div>
  );
}

interface DailyBarChartProps {
  data?: DailyPoint[];
  isLoading?: boolean;
  error?: string | null;
  color: string;
  unit: string;
  name: string;
  height?: string;
  formatValue?: (v: number) => string;
}

export function DailyBarChart({
  data,
  isLoading,
  error,
  color,
  unit,
  name,
  height = 'h-48',
  formatValue = (v) => v.toLocaleString(),
}: DailyBarChartProps) {
  if (isLoading) return <ChartMessage height={height} text={`Loading ${name.toLowerCase()}…`} />;
  if (error) return <ChartMessage height={height} text={`Couldn't load ${name.toLowerCase()}: ${error}`} />;
  if (!data || !data.some((d) => d.value !== null)) return <ChartMessage height={height} text="No data yet" />;

  return (
    <ChartShell height={height}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-primary)" vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={dayLabel}
            tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 100) / 10}k` : String(v))}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            labelFormatter={fullLabel}
            formatter={(value) =>
              [value === null || value === undefined ? 'Not logged' : `${formatValue(Number(value))} ${unit}`, name] as [string, string]
            }
          />
          <Bar dataKey="value" name={name} fill={color} radius={[8, 8, 0, 0]} maxBarSize={30} />
        </BarChart>
      </ResponsiveContainer>
    </ChartShell>
  );
}

export function WeeklyWorkoutChart({ data, isLoading, error }: { data?: WeeklyWorkoutDatum[]; isLoading?: boolean; error?: string | null }) {
  return (
    <DailyBarChart
      data={data?.map((d) => ({ date: d.date, value: d.volume }))}
      isLoading={isLoading}
      error={error}
      color="var(--color-accent-green)"
      unit="kg"
      name="Volume"
      height="h-64"
    />
  );
}

export function WeeklyNutritionChart({ data, isLoading, error }: { data?: WeeklyNutritionDatum[]; isLoading?: boolean; error?: string | null }) {
  return (
    <DailyBarChart
      data={data?.map((d) => ({ date: d.date, value: d.calories }))}
      isLoading={isLoading}
      error={error}
      color="var(--color-accent-orange)"
      unit="kcal"
      name="Calories"
      height="h-64"
    />
  );
}

export function StepsChart({ steps, isLoading, error }: { steps?: DailyPoint[]; isLoading?: boolean; error?: string | null }) {
  return <DailyBarChart data={steps} isLoading={isLoading} error={error} color="var(--color-accent-blue)" unit="steps" name="Steps" />;
}

export function SleepChart({ sleep, isLoading, error }: { sleep?: DailyPoint[]; isLoading?: boolean; error?: string | null }) {
  return <DailyBarChart data={sleep} isLoading={isLoading} error={error} color="#A855F7" unit="h" name="Sleep" formatValue={(v) => v.toFixed(1)} />;
}

export function WaterChart({ water, isLoading, error }: { water?: DailyPoint[]; isLoading?: boolean; error?: string | null }) {
  return <DailyBarChart data={water} isLoading={isLoading} error={error} color="var(--color-accent-blue)" unit="L" name="Water" formatValue={(v) => v.toFixed(1)} />;
}

interface MetricCardProps {
  label: string;
  value: string | number;
  unit?: string;
  icon: React.ReactNode;
  color: 'green' | 'blue' | 'orange' | 'red' | 'purple';
  trend?: { value: number; label: string };
  target?: number | null;
  current?: number | null;
}

export function MetricCard({ label, value, unit, icon, color, trend, target, current }: MetricCardProps) {
  const colorStyles = {
    green: { border: 'var(--color-accent-green-border)', text: 'var(--color-accent-green)', iconBg: 'var(--color-accent-green-bg)' },
    blue: { border: 'var(--color-accent-blue-border)', text: 'var(--color-accent-blue)', iconBg: 'var(--color-accent-blue-bg)' },
    orange: { border: 'var(--color-accent-orange-border)', text: 'var(--color-accent-orange)', iconBg: 'var(--color-accent-orange-bg)' },
    red: { border: 'var(--color-accent-red-border)', text: 'var(--color-accent-red)', iconBg: 'var(--color-accent-red-bg)' },
    purple: { border: 'rgba(168, 85, 247, 0.3)', text: '#A855F7', iconBg: 'rgba(168, 85, 247, 0.1)' },
  };
  const styles = colorStyles[color];
  const hasProgress = typeof target === 'number' && target > 0 && typeof current === 'number';
  const progress = hasProgress ? Math.min((current! / target!) * 100, 100) : null;

  return (
    <div className="group relative p-5 rounded-2xl border transition-all duration-300 hover:shadow-lg" style={{ borderColor: styles.border, backgroundColor: 'var(--color-bg-card)' }}>
      <div className="relative flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: styles.iconBg }}>
              {icon}
            </div>
            <div>
              <p className="text-xs font-medium text-text-muted uppercase tracking-wider">{label}</p>
              <div className="flex items-baseline gap-1">
                <p className="text-2xl font-bold" style={{ color: styles.text }}>{value}</p>
                {unit && <span className="text-sm text-text-muted">{unit}</span>}
              </div>
            </div>
          </div>
          {progress !== null && (
            <div className="mt-3 h-1.5 bg-bg-tertiary rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 1, delay: 0.3, ease: 'easeOut' }}
                className="h-full rounded-full"
                style={{ backgroundColor: styles.text }}
              />
            </div>
          )}
          {trend && (
            <div className="mt-2 flex items-center gap-1.5 text-xs">
              <span className={cn('font-medium', trend.value >= 0 ? 'text-accent-green' : 'text-accent-red')}>
                {trend.value >= 0 ? '+' : ''}{trend.value}% {trend.label}
              </span>
            </div>
          )}
        </div>
        {progress !== null && (
          <div className="text-right">
            <p className="text-xs text-text-muted">{Math.round(progress)}% of target</p>
            <p className="text-xs text-text-secondary font-mono">{current}/{target}{unit ? ` ${unit}` : ''}</p>
          </div>
        )}
      </div>
    </div>
  );
}
