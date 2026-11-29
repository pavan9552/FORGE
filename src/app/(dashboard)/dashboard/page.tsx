'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useDashboardData, useWeeklyWorkoutData, useWeeklyNutritionData, useDailyStepsData, useDailySleepData, useDailyWaterData } from '@/lib/hooks/useDashboardData';
import {
  Dumbbell,
  Flame,
  Heart,
  Target,
  TrendingUp,
  Calendar,
  Clock,
  ChevronRight,
  Plus,
  CheckCircle,
  AlertCircle,
  Utensils,
  Droplets,
  Moon,
  Activity,
  Zap,
  Trophy,
  ArrowRight,
  BarChart2,
  Apple,
  WheatOff,
  Sandwich,
  Coffee,
  Sun,
  Dumbbell as DumbbellIcon,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { Button } from '@/components/ui';
import { Badge } from '@/components/ui';
import { cn, formatDate, getRelativeTime, calculateBMI } from '@/lib/utils';
import { COLORS } from '@/lib/constants';
import {
  WeeklyWorkoutChart,
  WeeklyNutritionChart,
  StepsChart,
  SleepChart,
  WaterChart,
  MetricCard,
  FitnessScore,
} from '@/components/charts/WeeklyChart';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  color: 'green' | 'blue' | 'orange' | 'red' | 'purple';
  trend?: { value: number; label: string };
}

function StatCard({ title, value, subtitle, icon, color, trend }: StatCardProps) {
  const colorStyles = {
    green: { bg: COLORS.accent.green.bg, border: COLORS.accent.green.border, text: COLORS.accent.green.primary, iconBg: COLORS.accent.green.bg },
    blue: { bg: COLORS.accent.blue.bg, border: COLORS.accent.blue.border, text: COLORS.accent.blue.primary, iconBg: COLORS.accent.blue.bg },
    orange: { bg: COLORS.accent.orange.bg, border: COLORS.accent.orange.border, text: COLORS.accent.orange.primary, iconBg: COLORS.accent.orange.bg },
    red: { bg: COLORS.accent.red.bg, border: COLORS.accent.red.border, text: COLORS.accent.red.primary, iconBg: COLORS.accent.red.bg },
    purple: { bg: 'rgba(168, 85, 247, 0.1)', border: 'rgba(168, 85, 247, 0.3)', text: '#A855F7', iconBg: 'rgba(168, 85, 247, 0.1)' },
  };

  const styles = colorStyles[color];

  return (
    <Card variant="hover" className="relative overflow-hidden">
      <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-transparent via-[var(--color-accent-green)/5] to-transparent" />
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-text-secondary">{title}</p>
            <p className="mt-1 text-3xl font-bold text-text-primary">{value}</p>
            {subtitle && <p className="mt-1 text-sm text-text-muted">{subtitle}</p>}
          </div>
          <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center', styles.iconBg)}>
            {icon}
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        {trend && (
          <div className="flex items-center gap-2 text-sm">
            <TrendingUp className={cn('w-4 h-4', trend.value >= 0 ? 'text-accent-green' : 'text-accent-red')} />
            <span className={cn('font-medium', trend.value >= 0 ? 'text-accent-green' : 'text-accent-red')}>
              {trend.value >= 0 ? '+' : ''}{trend.value}% {trend.label}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

interface QuickActionProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  href: string;
  color: 'green' | 'blue' | 'orange' | 'red' | 'purple';
  badge?: string;
  pending?: boolean;
}

function QuickAction({ title, description, icon, href, color, badge, pending = false }: QuickActionProps) {
  const colorStyles = {
    green: { bg: COLORS.accent.green.bg, border: COLORS.accent.green.border, text: COLORS.accent.green.primary, hover: COLORS.accent.green.bg },
    blue: { bg: COLORS.accent.blue.bg, border: COLORS.accent.blue.border, text: COLORS.accent.blue.primary, hover: COLORS.accent.blue.bg },
    orange: { bg: COLORS.accent.orange.bg, border: COLORS.accent.orange.border, text: COLORS.accent.orange.primary, hover: COLORS.accent.orange.bg },
    red: { bg: COLORS.accent.red.bg, border: COLORS.accent.red.border, text: COLORS.accent.red.primary, hover: COLORS.accent.red.bg },
    purple: { bg: 'rgba(168, 85, 247, 0.1)', border: 'rgba(168, 85, 247, 0.3)', text: '#A855F7', hover: 'rgba(168, 85, 247, 0.15)' },
  };

  const styles = colorStyles[color];

  return (
    <a
      href={href}
      className={cn(
        'group relative p-5 rounded-2xl border transition-all duration-300 overflow-hidden',
        styles.border,
        'bg-bg-card hover:shadow-xl',
        pending && 'opacity-70 pointer-events-none'
      )}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-transparent via-[var(--color-accent-green)/5] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      <div className="relative flex items-start gap-4">
        <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0', styles.bg)}>
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-lg font-bold text-text-primary group-hover:text-accent-green transition-colors">
              {title}
              {pending && <span className="text-xs text-text-muted ml-2">(Pending)</span>}
            </h3>
            {badge && <Badge variant={color} size="sm">{badge}</Badge>}
          </div>
          <p className="mt-1.5 text-sm text-text-secondary line-clamp-2">{description}</p>
        </div>
        <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 transform group-hover:translate-x-1', styles.hover)}>
          <ArrowRight className="w-4 h-4" />
        </div>
      </div>
    </a>
  );
}

interface RecentWorkoutProps {
  id: string;
  name: string;
  date: string;
  duration: number;
  exercises: number;
  volume: number;
  completed: boolean;
}

function RecentWorkout({ id, name, date, duration, exercises, volume, completed }: RecentWorkoutProps) {
  return (
    <div className="flex items-center gap-4 p-4 bg-bg-card border border-border-primary rounded-xl hover:border-border-secondary transition-colors">
      <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0', completed ? 'bg-accent-green-bg' : 'bg-accent-orange-bg')}>
        <Dumbbell className={cn('w-6 h-6', completed ? 'text-accent-green' : 'text-accent-orange')} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <h4 className="font-semibold text-text-primary truncate">{name}</h4>
          <Badge variant={completed ? 'green' : 'orange'} size="sm" dot>
            {completed ? 'Completed' : 'In Progress'}
          </Badge>
        </div>
        <p className="mt-1 text-sm text-text-secondary">{formatDate(date)} • {duration} min • {exercises} exercises</p>
      </div>
      <div className="text-right">
        <p className="font-bold text-text-primary">{volume.toLocaleString()} kg</p>
        <p className="text-xs text-text-muted">Total Volume</p>
      </div>
    </div>
  );
}

interface ActivityItemProps {
  time: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  color: 'green' | 'blue' | 'orange' | 'red' | 'purple';
  completed: boolean;
}

function ActivityItem({ time, title, description, icon, color, completed }: ActivityItemProps) {
  const colorStyles = {
    green: { bg: COLORS.accent.green.bg, text: COLORS.accent.green.primary, border: COLORS.accent.green.border },
    blue: { bg: COLORS.accent.blue.bg, text: COLORS.accent.blue.primary, border: COLORS.accent.blue.border },
    orange: { bg: COLORS.accent.orange.bg, text: COLORS.accent.orange.primary, border: COLORS.accent.orange.border },
    red: { bg: COLORS.accent.red.bg, text: COLORS.accent.red.primary, border: COLORS.accent.red.border },
    purple: { bg: 'rgba(168, 85, 247, 0.1)', text: '#A855F7', border: 'rgba(168, 85, 247, 0.3)' },
  };

  const styles = colorStyles[color];

  return (
    <div className="flex items-start gap-4 p-4 bg-bg-card border border-border-primary rounded-xl">
      <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0', styles.bg)}>
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <h4 className="font-medium text-text-primary">{title}</h4>
          <span className="text-xs text-text-muted font-mono">{time}</span>
        </div>
        <p className="mt-1 text-sm text-text-secondary">{description}</p>
      </div>
      <div className={cn('w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0', completed ? styles.border : 'border-border-primary')}>
        {completed && (
          <svg className="w-3.5 h-3.5" style={{ fill: styles.text }} viewBox="0 0 24 24">
            <path d="M20 6L9 17l-5-5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </svg>
        )}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [currentDate, setCurrentDate] = useState<string>('');
  const router = useRouter();
  const { user, workouts, todayNutrition, activity, loading } = useDashboardData();
  const { data: workoutChart } = useWeeklyWorkoutData();
  const { data: nutritionChart } = useWeeklyNutritionData();
  const { data: stepsData } = useDailyStepsData();
  const { data: sleepData } = useDailySleepData();
  const { data: waterData } = useDailyWaterData();

  useEffect(() => {
    setCurrentDate(formatDate(new Date()));
  }, []);

  const stats = [
    {
      title: 'Workouts This Week',
      value: workouts?.length ?? 0,
      subtitle: 'of 6 target',
      icon: <Dumbbell className="w-6 h-6 text-accent-green" />,
      color: 'green' as const,
      trend: { value: 12, label: 'vs last week' },
    },
    {
      title: 'Calories Burned',
      value: workoutChart && workoutChart.length > 0
        ? workoutChart.reduce((sum: number, w: any) => sum + (w.volume ?? 0), 0) / 100
        : '0',
      subtitle: 'kcal this week',
      icon: <Flame className="w-6 h-6 text-accent-orange" />,
      color: 'orange' as const,
      trend: { value: 8, label: 'vs last week' },
    },
    {
      title: 'Avg Heart Rate',
      value: user?.weight ? '142' : '0',
      subtitle: 'bpm last session',
      icon: <Heart className="w-6 h-6 text-accent-red" />,
      color: 'red' as const,
      trend: { value: -3, label: 'vs last week' },
    },
    {
      title: 'Body Weight',
      value: user ? `${user.weight} kg` : '--',
      subtitle: user && user.height ? `BMI: ${calculateBMI(user.weight, user.height)}` : '---',
      icon: <Target className="w-6 h-6 text-accent-blue" />,
      color: 'blue' as const,
      trend: { value: -0.5, label: 'this month' },
    },
  ];

  const quickActions = [
    {
      title: 'Start Workout',
      description: 'Begin a new training session with your custom program',
      icon: <Dumbbell className="w-6 h-6 text-accent-green" />,
      href: '/dashboard/workouts/new',
      color: 'green' as const,
      badge: 'New',
    },
    {
      title: 'Log Meal',
      description: 'Track your nutrition with macro breakdown',
      icon: <Utensils className="w-6 h-6 text-accent-orange" />,
      href: '/dashboard/nutrition/log',
      color: 'orange' as const,
    },
    {
      title: 'Log Cardio',
      description: 'Record running, cycling, or other cardio sessions',
      icon: <Activity className="w-6 h-6 text-accent-blue" />,
      href: '/dashboard/cardio/log',
      color: 'blue' as const,
    },
    {
      title: 'Log Lifestyle',
      description: 'Track sleep, water, steps, and recovery metrics',
      icon: <Moon className="w-6 h-6 text-accent-red" />,
      href: '/dashboard/lifestyle/log',
      color: 'red' as const,
    },
    {
      title: 'AI Coach',
      description: 'Get personalized workout and nutrition recommendations',
      icon: <Zap className="w-6 h-6" style={{ color: '#A855F7' }} />,
      href: '/dashboard/coach',
      color: 'purple' as const,
      badge: 'Beta',
      pending: true,
    },
    {
      title: 'Progress Photo',
      description: 'Capture your transformation journey',
      icon: <Target className="w-6 h-6 text-accent-blue" />,
      href: '/dashboard/photos/new',
      color: 'blue' as const,
    },
  ];

  const recentWorkouts = workouts || [
    { id: '1', name: 'Push Day - Chest/Shoulders/Triceps', date: '2026-11-24', duration: 75, exercises: 6, volume: 8420, completed: true },
    { id: '2', name: 'Pull Day - Back/Biceps', date: '2026-11-22', duration: 68, exercises: 7, volume: 7180, completed: true },
    { id: '3', name: 'Leg Day - Squat Focus', date: '2026-11-20', duration: 82, exercises: 5, volume: 9650, completed: true },
    { id: '4', name: 'Push Day - Strength Focus', date: '2026-11-18', duration: 70, exercises: 6, volume: 7890, completed: false },
  ];

  const todayNutritionData = todayNutrition || {
    calories: { current: 2180, target: 2800 },
    protein: { current: 142, target: 180 },
    carbs: { current: 235, target: 320 },
    fat: { current: 78, target: 95 },
  };

  const todayWorkout = {
    name: 'Push Day - Strength Focus',
    exercises: [
      { name: 'Bench Press', sets: 4, reps: 6, weight: 100, completed: 3 },
      { name: 'Incline Dumbbell Press', sets: 3, reps: 8, weight: 35, completed: 2 },
      { name: 'Overhead Press', sets: 3, reps: 6, weight: 60, completed: 1 },
      { name: 'Lateral Raises', sets: 4, reps: 12, weight: 12, completed: 0 },
      { name: 'Tricep Pushdowns', sets: 3, reps: 10, weight: 40, completed: 0 },
      { name: 'Overhead Tricep Extension', sets: 3, reps: 12, weight: 20, completed: 0 },
    ],
  };

  const recentActivityList = activity || [
    { time: '06:30', title: 'Morning Weigh-in', description: user ? `${user.weight} kg • ${user.bodyFat}% body fat` : '82.5 kg • 14.2% body fat', icon: <Target className="w-5 h-5 text-accent-blue" />, color: 'blue' as const, completed: true },
    { time: '07:00', title: 'Breakfast Logged', description: 'Protein Oats • 520 kcal • 42g protein', icon: <Apple className="w-5 h-5 text-accent-green" />, color: 'green' as const, completed: true },
    { time: '09:30', title: 'Pre-Workout', description: 'Greek Yogurt + Creatine • 280 kcal', icon: <Coffee className="w-5 h-5 text-accent-orange" />, color: 'orange' as const, completed: true },
    { time: '10:00', title: 'Workout Completed', description: workouts?.[0] ? `${workouts[0].duration} min • ${workouts[0].volume} kg volume` : '75 min • 8,420 kg volume', icon: <DumbbellIcon className="w-5 h-5 text-accent-green" />, color: 'green' as const, completed: true },
    { time: '11:30', title: 'Post-Workout Shake', description: 'Whey + Dextrose • 380 kcal • 40g protein', icon: <Sandwich className="w-5 h-5 text-accent-orange" />, color: 'orange' as const, completed: true },
    { time: '13:00', title: 'Lunch Logged', description: 'Chicken Rice Bowl • 680 kcal • 48g protein', icon: <Utensils className="w-5 h-5 text-accent-green" />, color: 'green' as const, completed: true },
    { time: '16:00', title: 'Snack', description: 'Protein Bar • 220 kcal • 20g protein', icon: <WheatOff className="w-5 h-5 text-accent-orange" />, color: 'orange' as const, completed: true },
    { time: '19:00', title: 'Dinner Pending', description: user ? 'Salmon + Sweet Potato' : 'Salmon + Sweet Potato • ~620 kcal', icon: <Sun className="w-5 h-5 text-text-muted" />, color: 'purple' as const, completed: false },
  ];

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h1 className="text-3xl md:text-4xl font-bold text-text-primary">Welcome back, {user?.name ?? 'Athlete'}</h1>
          <p className="mt-1 text-text-secondary">Ready to forge your best self today?</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="lg" onClick={() => router.push('/dashboard/calendar')}>
            <Calendar className="w-5 h-5" />
            <span className="hidden sm:inline">{currentDate}</span>
          </Button>
          <Button variant="secondary" size="lg" onClick={() => router.push('/dashboard/workouts/new')}>
            <Plus className="w-5 h-5" />
            <span>New Workout</span>
          </Button>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6"
      >
        {stats.map((stat, index) => (
          <motion.div key={stat.title} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 + index * 0.05 }}>
            <StatCard {...stat} />
          </motion.div>
        ))}
      </motion.div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column - 8/12 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="lg:col-span-8 space-y-6"
        >
          {/* Today's Workout */}
          <Card variant="hover">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-accent-green-bg flex items-center justify-center">
                    <Dumbbell className="w-5 h-5 text-accent-green" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-text-primary">Today's Workout</h2>
                    <p className="text-sm text-text-muted">{todayWorkout.name}</p>
                  </div>
                </div>
                <Button variant="secondary" size="sm">
                  <Plus className="w-4 h-4 mr-1" />
                  Start
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {todayWorkout.exercises.map((exercise, index) => (
                  <div
                    key={exercise.name}
                    className={cn(
                      'flex items-center gap-4 p-4 bg-bg-tertiary rounded-xl transition-colors',
                      exercise.completed > 0 ? 'border border-accent-green-border/50' : 'border border-border-primary'
                    )}
                  >
                    <div className={cn(
                      'w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0',
                      exercise.completed === exercise.sets ? 'bg-accent-green-bg' : 'bg-bg-card'
                    )}>
                      <Dumbbell className={cn('w-5 h-5', exercise.completed === exercise.sets ? 'text-accent-green' : 'text-text-muted')} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-medium text-text-primary truncate">{exercise.name}</h4>
                        <span className="text-sm font-mono text-text-secondary">
                          {exercise.completed}/{exercise.sets} sets
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-4 text-sm text-text-muted">
                        <span>{exercise.reps} reps</span>
                        <span>{exercise.weight} kg</span>
                        <div className="h-1.5 bg-bg-card rounded-full flex-1 max-w-xs">
                          <div
                            className="h-full rounded-full bg-accent-green"
                            style={{ width: `${Math.max((exercise.completed / exercise.sets) * 100, 5)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                    <Button
                      variant={exercise.completed > 0 ? 'secondary' : 'ghost'}
                      size="sm"
                      className="h-8 px-3"
                    >
                      {exercise.completed > 0 ? 'Continue' : 'Start'}
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Weekly Workout Chart */}
          <Card variant="hover">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-accent-orange-bg flex items-center justify-center">
                    <BarChart2 className="w-5 h-5 text-accent-orange" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-text-primary">Weekly Training Volume</h2>
                    <p className="text-sm text-text-muted">Volume (kg) per workout day</p>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <WeeklyWorkoutChart />
            </CardContent>
          </Card>

          {/* Weekly Nutrition Chart */}
          <Card variant="hover">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-accent-blue-bg flex items-center justify-center">
                    <Utensils className="w-5 h-5 text-accent-blue" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-text-primary">Weekly Nutrition</h2>
                    <p className="text-sm text-text-muted">Calories and protein trends</p>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <WeeklyNutritionChart />
            </CardContent>
          </Card>

          {/* Recent Activity */}
          <Card variant="hover">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-accent-red-bg flex items-center justify-center">
                    <Activity className="w-5 h-5 text-accent-red" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-text-primary">Recent Activity</h2>
                    <p className="text-sm text-text-muted">Today's timeline</p>
                  </div>
                </div>
                <Button variant="ghost" size="sm">View All</Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {recentActivityList.map((activity, index) => (
                <motion.div
                  key={activity.time}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.05 }}
                >
                  <ActivityItem {...activity} />
                </motion.div>
              ))}
            </CardContent>
          </Card>
        </motion.div>

        {/* Right Column - 4/12 */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="lg:col-span-4 space-y-6"
        >
          {/* Fitness Score */}
          <Card variant="hover">
            <CardContent className="pt-0">
              <FitnessScore score={78} />
            </CardContent>
          </Card>

          {/* Nutrition Metrics */}
          <Card variant="hover">
            <CardHeader>
              <h2 className="text-xl font-bold text-text-primary">Today's Nutrition</h2>
            </CardHeader>
            <CardContent className="space-y-3">
              {todayNutritionData && Object.entries(todayNutritionData).map(([key, { current, target }]) => {
                const progress = target ? Math.min((current / target) * 100, 100) : null;
                const colors = {
                  calories: 'orange',
                  protein: 'green',
                  carbs: 'blue',
                  fat: 'red',
                };
                const icons = {
                  calories: <Flame className="w-5 h-5" />,
                  protein: <Apple className="w-5 h-5" />,
                  carbs: <WheatOff className="w-5 h-5" />,
                  fat: <Sandwich className="w-5 h-5" />,
                };
                const color = colors[key as keyof typeof colors];
                return (
                  <MetricCard
                    key={key}
                    label={key.charAt(0).toUpperCase() + key.slice(1)}
                    value={current}
                    unit={key === 'calories' ? 'kcal' : 'g'}
                    icon={icons[key as keyof typeof icons]}
                    color={color as 'green' | 'blue' | 'orange' | 'red'}
                    target={target}
                    current={current}
                  />
                );
              })}
            </CardContent>
          </Card>

          {/* Lifestyle Metrics */}
          <Card variant="hover">
            <CardHeader>
              <h2 className="text-xl font-bold text-text-primary">Lifestyle</h2>
            </CardHeader>
            <CardContent className="space-y-3">
              <MetricCard
                label="Steps"
                value={user?.steps ?? 9200}
                unit="steps"
                icon={<Activity className="w-5 h-5 text-accent-blue" />}
                color="blue"
                target={10000}
                current={user?.steps ?? 9200}
                trend={{ value: 12, label: 'vs yesterday' }}
              />
              <MetricCard
                label="Water"
                value={user?.water ?? 2.8}
                unit="L"
                icon={<Droplets className="w-5 h-5 text-accent-blue" />}
                color="blue"
                target={3.5}
                current={user?.water ?? 2.8}
                trend={{ value: -8, label: 'vs target' }}
              />
              <MetricCard
                label="Sleep"
                value={user?.sleep ?? 7.5}
                unit="hrs"
                icon={<Moon className="w-5 h-5 text-accent-orange" />}
                color="orange"
                target={8}
                current={user?.sleep ?? 7.5}
                trend={{ value: 5, label: 'vs last week' }}
              />
              <MetricCard
                label="Weight"
                value={user?.weight ?? 82.5}
                unit="kg"
                icon={<Target className="w-5 h-5 text-accent-green" />}
                color="green"
                trend={{ value: -0.5, label: 'this month' }}
              />
            </CardContent>
          </Card>

          {/* Lifestyle Charts */}
          <div className="grid grid-cols-2 gap-4">
            <Card variant="hover" className="p-4">
              <p className="text-sm font-medium text-text-secondary mb-3">Steps</p>
              <StepsChart />
            </Card>
            <Card variant="hover" className="p-4">
              <p className="text-sm font-medium text-text-secondary mb-3">Sleep</p>
              <SleepChart />
            </Card>
            <Card variant="hover" className="p-4">
              <p className="text-sm font-medium text-text-secondary mb-3">Water</p>
              <WaterChart />
            </Card>
          </div>

          {/* Quick Actions */}
          <Card variant="hover">
            <CardHeader>
              <h2 className="text-xl font-bold text-text-primary">Quick Actions</h2>
            </CardHeader>
            <CardContent className="space-y-3">
              {quickActions.map((action) => (
                <QuickAction key={action.title} {...action} />
              ))}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}