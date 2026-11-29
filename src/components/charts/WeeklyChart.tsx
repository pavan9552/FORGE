'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
} from 'recharts';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface WeeklyWorkoutData {
  day: string;
  workouts: number;
  volume: number;
  duration: number;
}

interface WeeklyNutritionData {
  day: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

interface DailyDatum {
  day: string;
  value: number;
}

const defaultWorkoutData: WeeklyWorkoutData[] = [
  { day: 'Mon', workouts: 1, volume: 8420, duration: 75 },
  { day: 'Tue', workouts: 0, volume: 0, duration: 0 },
  { day: 'Wed', workouts: 1, volume: 7180, duration: 68 },
  { day: 'Thu', workouts: 0, volume: 0, duration: 0 },
  { day: 'Fri', workouts: 1, volume: 9650, duration: 82 },
  { day: 'Sat', workouts: 1, volume: 7890, duration: 70 },
  { day: 'Sun', workouts: 0, volume: 0, duration: 0 },
];

const defaultNutritionData: WeeklyNutritionData[] = [
  { day: 'Mon', calories: 2650, protein: 170, carbs: 290, fat: 85 },
  { day: 'Tue', calories: 2400, protein: 155, carbs: 260, fat: 78 },
  { day: 'Wed', calories: 2780, protein: 185, carbs: 310, fat: 92 },
  { day: 'Thu', calories: 2350, protein: 150, carbs: 250, fat: 75 },
  { day: 'Fri', calories: 2920, protein: 190, carbs: 330, fat: 95 },
  { day: 'Sat', calories: 2850, protein: 180, carbs: 320, fat: 90 },
  { day: 'Sun', calories: 2500, protein: 160, carbs: 280, fat: 80 },
];

const defaultSteps: number[] = [8420, 6200, 9150, 5800, 10200, 11500, 7300];
const defaultSleep: number[] = [7.2, 8.1, 6.8, 7.5, 7.0, 8.5, 8.0];
const defaultWater: number[] = [2.8, 2.2, 3.1, 2.5, 3.5, 3.8, 2.9];

interface WeeklyWorkoutChartProps {
  data?: WeeklyWorkoutData[];
  isLoading?: boolean;
}

export function WeeklyWorkoutChart({ data, isLoading }: WeeklyWorkoutChartProps) {
  const chartData = data && data.length > 0 ? data : defaultWorkoutData;

  if (isLoading) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="h-64 flex items-center justify-center"
      >
        <div className="text-center text-text-muted">Loading workout data...</div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className="h-64"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} layout="vertical">
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-primary)" vertical={false} />
          <XAxis
            type="number"
            tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            dataKey="day"
            type="category"
            tick={{ fill: 'var(--color-text-secondary)', fontSize: 12, fontWeight: 500 }}
            axisLine={false}
            tickLine={false}
            width={50}
          />
          // @ts-ignore
          <Tooltip
            contentStyle={{
              backgroundColor: 'var(--color-bg-card)',
              border: '1px solid var(--color-border-primary)',
              borderRadius: '12px',
              boxShadow: 'var(--shadow-lg)',
            }}
            labelStyle={{ color: 'var(--color-text-primary)' }}
            // @ts-ignore
            formatter={(value: any, name: string | undefined) => {
              if (name === 'volume') return [`${value?.toLocaleString() ?? 0} kg`, 'Volume'];
              if (name === 'duration') return [`${value ?? 0} min`, 'Duration'];
              return [value ?? 0, (name ?? '')];
            }}
          />
          <Bar
            dataKey="volume"
            name="Volume"
            fill="var(--color-accent-green)"
            radius={[0, 8, 8, 0]}
            maxBarSize={40}
          />
        </BarChart>
      </ResponsiveContainer>
    </motion.div>
  );
}

interface WeeklyNutritionChartProps {
  data?: WeeklyNutritionData[];
  isLoading?: boolean;
}

export function WeeklyNutritionChart({ data, isLoading }: WeeklyNutritionChartProps) {
  const chartData = data && data.length > 0 ? data : defaultNutritionData;

  if (isLoading) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="h-64 flex items-center justify-center"
      >
        <div className="text-center text-text-muted">Loading nutrition data...</div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className="h-64"
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData}>
          <defs>
            <linearGradient id="caloriesGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--color-accent-orange)" stopOpacity={0.3} />
              <stop offset="95%" stopColor="var(--color-accent-orange)" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="proteinGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--color-accent-green)" stopOpacity={0.3} />
              <stop offset="95%" stopColor="var(--color-accent-green)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-primary)" />
          <XAxis
            dataKey="day"
            tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(value) => value >= 1000 ? `${value / 1000}k` : value}
          />
          // @ts-ignore
          <Tooltip
            contentStyle={{
              backgroundColor: 'var(--color-bg-card)',
              border: '1px solid var(--color-border-primary)',
              borderRadius: '12px',
              boxShadow: 'var(--shadow-lg)',
            }}
            labelStyle={{ color: 'var(--color-text-primary)' }}
            // @ts-ignore
            formatter={(value: any, name: string | undefined) => {
              const labels: Record<string, string> = {
                calories: 'Calories',
                protein: 'Protein (g)',
                carbs: 'Carbs (g)',
                fat: 'Fat (g)',
              };
              return [value ?? 0, (labels[name ?? ''] ?? name ?? '')];
            }}
          />
          <Area
            type="monotone"
            dataKey="calories"
            name="Calories"
            stroke="var(--color-accent-orange)"
            strokeWidth={2}
            fillOpacity={1}
            fill="url(#caloriesGradient)"
          />
          <Area
            type="monotone"
            dataKey="protein"
            name="Protein"
            stroke="var(--color-accent-green)"
            strokeWidth={2}
            fillOpacity={1}
            fill="url(#proteinGradient)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </motion.div>
  );
}

interface StepsChartProps {
  steps?: DailyDatum[];
  isLoading?: boolean;
}

export function StepsChart({ steps, isLoading }: StepsChartProps) {
  const dayOrder = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const chartData = steps && steps.length > 0
    ? steps.map(s => ({ day: s.day, steps: s.value }))
    : dayOrder.map((day, i) => ({ day, steps: defaultSteps[i] }));

  if (isLoading) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="h-48 flex items-center justify-center"
      >
        <div className="text-center text-text-muted">Loading steps data...</div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className="h-48"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-primary)" vertical={false} />
          <XAxis
            dataKey="day"
            tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(value) => `${value / 1000}k`}
          />
          // @ts-ignore
          <Tooltip
            contentStyle={{
              backgroundColor: 'var(--color-bg-card)',
              border: '1px solid var(--color-border-primary)',
              borderRadius: '12px',
            }}
            formatter={(value: any) => [`${value?.toLocaleString() ?? 0} steps`, 'Steps']}
          />
          <Bar
            dataKey="steps"
            fill="var(--color-accent-blue)"
            radius={[8, 8, 0, 0]}
            maxBarSize={30}
          />
        </BarChart>
      </ResponsiveContainer>
    </motion.div>
  );
}

interface SleepChartProps {
  sleep?: DailyDatum[];
  isLoading?: boolean;
}

export function SleepChart({ sleep, isLoading }: SleepChartProps) {
  const dayOrder = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const chartData = sleep && sleep.length > 0
    ? sleep.map(s => ({ day: s.day, sleep: s.value }))
    : dayOrder.map((day, i) => ({ day, sleep: defaultSleep[i] }));

  if (isLoading) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="h-48 flex items-center justify-center"
      >
        <div className="text-center text-text-muted">Loading sleep data...</div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className="h-48"
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-primary)" />
          <XAxis
            dataKey="day"
            tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            domain={[5, 10]}
            tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(value) => `${value}h`}
          />
          // @ts-ignore
          <Tooltip
            contentStyle={{
              backgroundColor: 'var(--color-bg-card)',
              border: '1px solid var(--color-border-primary)',
              borderRadius: '12px',
            }}
            formatter={(value: any) => [`${value ?? 0}h`, 'Sleep']}
          />
          <Line
            type="monotone"
            dataKey="sleep"
            stroke="var(--color-accent-blue)"
            strokeWidth={3}
            dot={{ r: 6, fill: 'var(--color-accent-blue)', strokeWidth: 3, stroke: 'var(--color-bg-primary)' }}
            activeDot={{ r: 8 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </motion.div>
  );
}

interface WaterChartProps {
  water?: DailyDatum[];
  isLoading?: boolean;
}

export function WaterChart({ water, isLoading }: WaterChartProps) {
  const dayOrder = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const chartData = water && water.length > 0
    ? water.map(w => ({ day: w.day, water: w.value }))
    : dayOrder.map((day, i) => ({ day, water: defaultWater[i] }));

  if (isLoading) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="h-48 flex items-center justify-center"
      >
        <div className="text-center text-text-muted">Loading water data...</div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className="h-48"
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData}>
          <defs>
            <linearGradient id="waterGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--color-accent-blue)" stopOpacity={0.3} />
              <stop offset="95%" stopColor="var(--color-accent-blue)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-primary)" />
          <XAxis
            dataKey="day"
            tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            domain={[0, 5]}
            tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(value) => `${value}L`}
          />
          // @ts-ignore
          <Tooltip
            contentStyle={{
              backgroundColor: 'var(--color-bg-card)',
              border: '1px solid var(--color-border-primary)',
              borderRadius: '12px',
            }}
            formatter={(value: any) => [`${value ?? 0}L`, 'Water']}
          />
          <Area
            type="monotone"
            dataKey="water"
            stroke="var(--color-accent-blue)"
            strokeWidth={2}
            fillOpacity={1}
            fill="url(#waterGradient)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </motion.div>
  );
}

interface MetricCardProps {
  label: string;
  value: string | number;
  unit?: string;
  icon: React.ReactNode;
  color: 'green' | 'blue' | 'orange' | 'red' | 'purple';
  trend?: { value: number; label: string };
  target?: number;
  current?: number;
}

export function MetricCard({
  label,
  value,
  unit,
  icon,
  color,
  trend,
  target,
  current,
}: MetricCardProps) {
  const colorStyles = {
    green: { bg: 'var(--color-accent-green-bg)', border: 'var(--color-accent-green-border)', text: 'var(--color-accent-green)', iconBg: 'var(--color-accent-green-bg)' },
    blue: { bg: 'var(--color-accent-blue-bg)', border: 'var(--color-accent-blue-border)', text: 'var(--color-accent-blue)', iconBg: 'var(--color-accent-blue-bg)' },
    orange: { bg: 'var(--color-accent-orange-bg)', border: 'var(--color-accent-orange-border)', text: 'var(--color-accent-orange)', iconBg: 'var(--color-accent-orange-bg)' },
    red: { bg: 'var(--color-accent-red-bg)', border: 'var(--color-accent-red-border)', text: 'var(--color-accent-red)', iconBg: 'var(--color-accent-red-bg)' },
    purple: { bg: 'rgba(168, 85, 247, 0.1)', border: 'rgba(168, 85, 247, 0.3)', text: '#A855F7', iconBg: 'rgba(168, 85, 247, 0.1)' },
  };

  const styles = colorStyles[color];
  const progress = target && current ? Math.min((current / target) * 100, 100) : null;

  return (
    <div className="group relative p-5 rounded-2xl border transition-all duration-300 hover:shadow-lg" style={{ borderColor: styles.border, backgroundColor: 'var(--color-bg-card)' }}>
      <div className="absolute inset-0 bg-gradient-to-br from-transparent via-[var(--color-accent-green)/3] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none rounded-2xl" />
      <div className="relative flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: styles.iconBg }}>
              {icon}
            </div>
            <div>
              <p className="text-xs font-medium text-text-muted uppercase tracking-wider">{label}</p>
              <div className="flex items-baseline gap-1">
                <p className="text-2xl font-bold text-text-primary" style={{ color: styles.text }}>{value}</p>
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
        {target && current && (
          <div className="text-right">
            <p className="text-xs text-text-muted">{Math.round(progress!)}% of target</p>
            <p className="text-xs text-text-secondary font-mono">{current}/{target}{unit ? ` ${unit}` : ''}</p>
          </div>
        )}
      </div>
    </div>
  );
}

interface FitnessScoreProps {
  score: number;
}

export function FitnessScore({ score }: FitnessScoreProps) {
  const circumference = 2 * Math.PI * 60;
  const offset = circumference - (score / 100) * circumference;

  const getScoreColor = (s: number) => {
    if (s >= 85) return 'var(--color-accent-green)';
    if (s >= 70) return 'var(--color-accent-blue)';
    if (s >= 50) return 'var(--color-accent-orange)';
    return 'var(--color-accent-red)';
  };

  const getScoreLabel = (s: number) => {
    if (s >= 85) return 'Optimal';
    if (s >= 70) return 'Good';
    if (s >= 50) return 'Fair';
    return 'Needs Work';
  };

  const scoreColor = getScoreColor(score);
  const scoreLabel = getScoreLabel(score);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, delay: 0.1 }}
      className="flex flex-col items-center gap-4"
    >
      <div className="relative w-40 h-40">
        <svg className="w-full h-full transform -rotate-90">
          <circle
            cx="80"
            cy="80"
            r="60"
            fill="none"
            stroke="var(--color-border-primary)"
            strokeWidth="8"
          />
          <motion.circle
            cx="80"
            cy="80"
            r="60"
            fill="none"
            stroke={scoreColor}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 2, ease: 'easeOut', delay: 0.3 }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="text-center">
            <p className="text-4xl font-bold text-text-primary" style={{ color: scoreColor }}>{score}</p>
            <p className="text-xs text-text-muted uppercase tracking-wider mt-1">{scoreLabel}</p>
          </div>
        </div>
      </div>
      <div className="bg-bg-card border border-border-primary rounded-xl px-4 py-3 text-center shadow-lg w-full max-w-xs">
        <p className="text-xs text-text-muted">Daily Fitness Score</p>
        <p className="text-sm font-medium text-text-primary mt-1">Based on nutrition, training, recovery & lifestyle</p>
      </div>
    </motion.div>
  );
}