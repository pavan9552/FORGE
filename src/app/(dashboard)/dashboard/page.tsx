'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useDashboardData } from '@/lib/hooks/useDashboardData';
import { ActivityRing } from '@/components/ui/ActivityRings';
import { Stat } from '@/components/ui/Stat';
import { Button } from '@/components/ui';
import { WeeklyWorkoutChart, StepsChart } from '@/components/charts/WeeklyChart';
import {
  Dumbbell,
  Flame,
  Heart,
  Target,
  History,
  Plus,
  Utensils,
  Droplets,
  Moon,
} from 'lucide-react';
import { cn, formatDate } from '@/lib/utils';

const PAGE_TRANSITION = {
  initial: { opacity: 0, y: -20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 20 },
  transition: { duration: 0.3 },
};

/** % change vs yesterday, only when BOTH days have real logged values. */
function vsYesterday(today: number | null | undefined, yesterday: number | null | undefined): number | undefined {
  if (today == null || yesterday == null || yesterday === 0) return undefined;
  return Math.round(((today - yesterday) / yesterday) * 100);
}

function RingOrEmpty({
  label,
  value,
  target,
  color,
  unit,
  format = (v: number) => v.toLocaleString(),
}: {
  label: string;
  value: number | null;
  target: number | null;
  color: string;
  unit: string;
  format?: (v: number) => string;
}) {
  return (
    <div className="flex flex-col items-center gap-2">
      {target && target > 0 ? (
        <ActivityRing value={value ?? 0} target={target} color={color} label={label} size={130} />
      ) : (
        <div className="w-[130px] h-[130px] rounded-full border-[10px] border-white/10 flex items-center justify-center text-center">
          <span className="text-[10px] uppercase tracking-[1px] text-text-muted font-medium">{label}</span>
        </div>
      )}
      <p className="text-xs text-text-muted text-center">
        {value == null ? 'Not logged today' : `${format(value)} ${unit}`}
        {target && target > 0 ? ` / ${format(target)} ${unit}` : ' · No target set'}
      </p>
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const { data, loading, error, reload } = useDashboardData();

  const [dateInfo, setDateInfo] = useState<{ date: string; greeting: string } | null>(null);
  useEffect(() => {
    const now = new Date();
    setTimeout(() => {
      setDateInfo({
        date: formatDate(now),
        greeting: now.getHours() < 12 ? 'Morning' : now.getHours() < 18 ? 'Afternoon' : 'Evening',
      });
    }, 0);
  }, []);

  const currentDate = dateInfo?.date ?? '';
  const greeting = dateInfo?.greeting ?? 'Morning';

  const targets = data?.targets;
  const today = data?.today;
  const yesterday = data?.yesterday;
  const caloriesEaten = today?.nutrition?.calories ?? null;
  const recentWorkouts = data?.recentWorkouts ?? [];

  return (
    <motion.div
      {...PAGE_TRANSITION}
      className="min-h-screen bg-bg-primary p-4 md:p-6 lg:p-8 max-w-7xl mx-auto"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-white">
            Good{' '}
            <span
              className={cn(
                'font-bold',
                greeting === 'Morning' ? 'text-accent-green' : greeting === 'Afternoon' ? 'text-accent-orange' : 'text-accent-blue'
              )}
            >
              {greeting}
            </span>
            {data?.profile?.name ? `, ${data.profile.name}` : ''}
          </h1>
          <p className="text-text-muted mt-1 text-sm">{currentDate}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => router.push('/workouts')}>
            <History className="w-4 h-4 mr-1.5" />
            Workout History
          </Button>
          <Button
            onClick={() => router.push('/workouts/session/new')}
            className="bg-accent-green text-white hover:bg-accent-green-dark transition-colors"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            New Workout
          </Button>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl border border-accent-red/40 bg-accent-red/10 text-sm text-accent-red flex items-center justify-between gap-4">
          <span>Couldn&apos;t load dashboard data: {error}</span>
          <Button variant="ghost" size="sm" onClick={reload}>Retry</Button>
        </div>
      )}

      {loading && !data ? (
        <div className="text-center py-16 text-text-muted">Loading today&apos;s data…</div>
      ) : data ? (
        <>
          {/* Quick Summary Stats — today's real values */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Stat
              icon={<Utensils className="w-4 h-4" />}
              label="Calories Eaten"
              value={caloriesEaten != null ? caloriesEaten.toLocaleString() : '—'}
              unit={caloriesEaten != null ? 'kcal' : undefined}
              color="#FF8C00"
              trend={vsYesterday(caloriesEaten, yesterday?.nutrition?.calories)}
            />
            <Stat
              icon={<Target className="w-4 h-4" />}
              label="Steps"
              value={today?.steps != null ? today.steps.toLocaleString() : '—'}
              color="#00D47E"
              trend={vsYesterday(today?.steps, yesterday?.steps)}
            />
            <Stat
              icon={<Droplets className="w-4 h-4" />}
              label="Water"
              value={today?.water != null ? today.water.toFixed(1) : '—'}
              unit={today?.water != null ? 'L' : undefined}
              color="#00A3FF"
              trend={vsYesterday(today?.water, yesterday?.water)}
            />
            <Stat
              icon={<Moon className="w-4 h-4" />}
              label="Sleep"
              value={today?.sleep != null ? today.sleep.toFixed(1) : '—'}
              unit={today?.sleep != null ? 'h' : undefined}
              color="#A855F7"
              trend={vsYesterday(today?.sleep, yesterday?.sleep)}
            />
          </div>
          <p className="-mt-4 mb-8 text-xs text-text-muted">
            &ldquo;—&rdquo; means nothing logged yet today.
            {today?.cardioCalories != null && (
              <>
                {' '}Cardio today: <Flame className="inline w-3 h-3 text-accent-orange" /> {today.cardioCalories} kcal
                {today.cardioMinutes != null ? ` in ${today.cardioMinutes} min` : ''}.
              </>
            )}
          </p>

          {/* Activity Rings — real values vs Profile targets */}
          <motion.div
            className="bg-bg-card rounded-xl p-6 md:p-8 border border-border-primary/50"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-white">Today&apos;s Activity</h2>
              <span className="text-sm text-text-muted">vs your profile targets</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 justify-items-center">
              <RingOrEmpty label="Steps" value={today?.steps ?? null} target={targets?.steps ?? null} color="#00A3FF" unit="steps" />
              <RingOrEmpty label="Calories" value={caloriesEaten} target={targets?.calories ?? null} color="#FF8C00" unit="kcal" />
              <RingOrEmpty
                label="Water"
                value={today?.water ?? null}
                target={targets?.water ?? null}
                color="#00D47E"
                unit="L"
                format={(v) => v.toFixed(1)}
              />
            </div>
          </motion.div>

          {/* Main Content Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">
            {/* Workouts List */}
            <div className="lg:col-span-2">
              <div className="bg-bg-card rounded-xl p-6 md:p-8 border border-border-primary/50">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold text-white">Recent Workouts</h2>
                  <Button variant="ghost" size="sm" onClick={() => router.push('/workouts')}>
                    View All
                  </Button>
                </div>

                <div className="space-y-3">
                  {recentWorkouts.length ? (
                    recentWorkouts.slice(0, 3).map((workout, index) => {
                      const meta = [
                        new Date(workout.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
                        workout.durationMin != null ? `${workout.durationMin} min` : null,
                        `${workout.exerciseCount} exercise${workout.exerciseCount === 1 ? '' : 's'}`,
                      ].filter(Boolean).join(' • ');
                      const clickable = workout.source === 'session';
                      return (
                        <motion.div
                          key={`${workout.source}-${workout.id}`}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ duration: 0.3, delay: 0.5 + index * 0.1 }}
                          onClick={clickable ? () => router.push(`/workouts/session/${workout.id}`) : undefined}
                          className={cn(
                            'flex items-center justify-between p-4 bg-bg-tertiary rounded-lg transition-colors',
                            clickable && 'cursor-pointer hover:bg-bg-card'
                          )}
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-lg bg-accent-green-bg flex items-center justify-center">
                              <Dumbbell className="w-4 h-4 text-accent-green" />
                            </div>
                            <div>
                              <p className="font-medium text-white">{workout.name}</p>
                              <p className="text-xs text-text-muted">{meta}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-white">
                              {workout.volumeKg != null ? `${Math.round(workout.volumeKg).toLocaleString()} kg` : '—'}
                            </p>
                            <p className="text-xs text-text-muted">Completed</p>
                          </div>
                        </motion.div>
                      );
                    })
                  ) : (
                    <div className="text-center py-8 text-text-muted">
                      <p>No completed workouts yet</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* This week summary (real numbers only) */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.5 }}>
              <div className="bg-bg-card rounded-xl p-6 md:p-8 border border-border-primary/50 h-full">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold text-white">Last 7 Days</h2>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div>
                    <p className="text-lg font-bold text-white">{data.workoutsThisWeek}</p>
                    <p className="text-xs text-text-muted">Workouts</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-white">
                      {data.latestMeasurement?.weight != null ? `${data.latestMeasurement.weight}kg` : '—'}
                    </p>
                    <p className="text-xs text-text-muted">Weight</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-white">
                      {data.latestMeasurement?.bodyFat != null ? `${data.latestMeasurement.bodyFat}%` : '—'}
                    </p>
                    <p className="text-xs text-text-muted">Body Fat</p>
                  </div>
                </div>
                {data.latestMeasurement && (
                  <p className="mt-2 text-xs text-text-muted text-center">
                    Latest measurement: {new Date(`${data.latestMeasurement.date}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                  </p>
                )}
                <div className="mt-6">
                  <p className="text-xs text-text-muted uppercase tracking-wider mb-2">Steps</p>
                  <StepsChart steps={data.week.map((d) => ({ date: d.date, value: d.steps }))} />
                </div>
              </div>
            </motion.div>
          </div>

          {/* Weekly training volume */}
          <div className="mt-8 bg-bg-card rounded-xl p-6 md:p-8 border border-border-primary/50">
            <h2 className="text-lg font-bold text-white mb-4">Training Volume — Last 7 Days</h2>
            <WeeklyWorkoutChart data={data.week.map((d) => ({ date: d.date, workouts: d.workouts, volume: d.volume }))} />
          </div>
        </>
      ) : null}

      {/* Quick Actions */}
      <motion.div
        className="mt-8"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.6 }}
      >
        <div className="bg-bg-card rounded-xl p-6 md:p-8 border border-border-primary/50">
          <h2 className="text-lg font-bold text-white mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <Button variant="ghost" className="justify-start h-auto py-2" onClick={() => router.push('/nutrition')}>
              <Utensils className="w-4 h-4 mr-2.5 text-accent-orange" />
              <div className="text-left">
                <p className="font-medium text-white text-sm">Log Meal</p>
                <p className="text-xs text-text-muted">Track nutrition</p>
              </div>
            </Button>

            <Button variant="ghost" className="justify-start h-auto py-2" onClick={() => router.push('/cardio')}>
              <Heart className="w-4 h-4 mr-2.5 text-accent-red" />
              <div className="text-left">
                <p className="font-medium text-white text-sm">Log Cardio</p>
                <p className="text-xs text-text-muted">Track cardio</p>
              </div>
            </Button>

            <Button variant="ghost" className="justify-start h-auto py-2" onClick={() => router.push('/lifestyle')}>
              <Droplets className="w-4 h-4 mr-2.5 text-accent-blue" />
              <div className="text-left">
                <p className="font-medium text-white text-sm">Lifestyle</p>
                <p className="text-xs text-text-muted">Sleep, water, steps</p>
              </div>
            </Button>

            <Button variant="ghost" className="justify-start h-auto py-2" onClick={() => router.push('/coach')}>
              <Dumbbell className="w-4 h-4 mr-2.5" style={{ color: '#A855F7' }} />
              <div className="text-left">
                <p className="font-medium text-white text-sm">AI Coach</p>
                <p className="text-xs text-text-muted">Personalized advice</p>
              </div>
            </Button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
