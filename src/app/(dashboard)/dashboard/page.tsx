'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useDashboardData } from '@/lib/hooks/useDashboardData';
import { ActivityRing } from '@/components/ui/ActivityRings';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { Stat } from '@/components/ui/Stat';
import { Button } from '@/components/ui';
import {
  Dumbbell,
  Flame,
  Heart,
  Target,
  Calendar,
  Plus,
  Utensils,
  Droplets,
} from 'lucide-react';
import { cn, formatDate } from '@/lib/utils';

const PAGE_TRANSITION = {
  initial: { opacity: 0, y: -20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: 20 },
  transition: { duration: 0.3 },
};

export default function DashboardPage() {
  const router = useRouter();
  const { user, workouts, todayNutrition } = useDashboardData();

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

  const totalSteps = user?.steps ?? 8450;
  const stepsGoal = 10000;
  const totalWater = user?.water ?? 2.1;
  const waterGoal = 3.5;
  const totalCalories = todayNutrition?.calories ?? 0;
  const caloriesGoal = 2500;
  const fitnessScore = user?.fitnessScore ?? 78;
  const activeCalories = Math.round(user?.caloriesBurned ?? 284);
  const heartRate = Math.round(user?.heartRate ?? 62);

  const stepProgress = totalSteps / stepsGoal;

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
            , {user?.name ?? 'Athlete'}
          </h1>
          <p className="text-text-muted mt-1 text-sm">Let&apos;s make today count</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push('/dashboard/calendar')}
          >
            <Calendar className="w-4 h-4 mr-1.5" />
            {currentDate}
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

      {/* Quick Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Stat
          icon={<Flame className="w-4 h-4" />}
          label="Active Calories"
          value={activeCalories}
          unit="kcal"
          color="#FF8C00"
        />
        <Stat
          icon={<Heart className="w-4 h-4" />}
          label="Heart Rate"
          value={heartRate}
          unit="bpm"
          color="#FF4444"
        />
        <Stat
          icon={<Target className="w-4 h-4" />}
          label="Steps"
          value={Math.round(totalSteps)}
          color="#00D47E"
          trend={stepProgress >= 1 ? 0 : Math.round((1 - stepProgress) * 100)}
        />
        <Stat
          icon={<Droplets className="w-4 h-4" />}
          label="Water"
          value={totalWater.toFixed(1)}
          unit="L"
          color="#00A3FF"
        />
      </div>

      {/* Activity Rings */}
      <motion.div
        className="bg-bg-card rounded-xl p-6 md:p-8 border border-border-primary/50"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, delay: 0.3 }}
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-bold text-white">Today&apos;s Activity</h2>
          <span className="text-sm text-text-muted">Progress</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 justify-items-center">
          <ActivityRing
            value={totalSteps}
            target={stepsGoal}
            color="#00A3FF"
            label="Steps"
            size={130}
          />
          <ActivityRing
            value={Math.round(totalCalories)}
            target={caloriesGoal}
            color="#FF8C00"
            label="Calories"
            size={130}
          />
          <ActivityRing
            value={Math.round((totalWater / waterGoal) * 100)}
            target={100}
            color="#00D47E"
            label="Water"
            size={130}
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
              <Button variant="ghost" size="sm" onClick={() => router.push('/dashboard/workouts')}>
                View All
              </Button>
            </div>

            <div className="space-y-3">
              {workouts?.length ? (
                workouts.slice(0, 3).map((workout, index) => (
                  <motion.div
                    key={workout.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: 0.5 + index * 0.1 }}
                    className="flex items-center justify-between p-4 bg-bg-tertiary rounded-lg hover:bg-bg-card transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-accent-green-bg flex items-center justify-center">
                        <Dumbbell className="w-4 h-4 text-accent-green" />
                      </div>
                      <div>
                        <p className="font-medium text-white">{workout.name}</p>
                        <p className="text-xs text-text-muted">
                          {workout.duration} min • {workout.exercises.length} exercises
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-white">{workout.volume.toLocaleString()} kg</p>
                      <p className="text-xs text-text-muted">{workout.completed ? 'Completed' : 'In Progress'}</p>
                    </div>
                  </motion.div>
                ))
              ) : (
                <div className="text-center py-8 text-text-muted">
                  <p>No workouts scheduled for today</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Fitness Score Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.5 }}
        >
          <div className="bg-bg-card rounded-xl p-6 md:p-8 border border-border-primary/50">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-white">Fitness Score</h2>
              <span className="text-sm text-text-muted">Overall</span>
            </div>

            <ProgressRing
              value={fitnessScore}
              label=""
              color={fitnessScore >= 85 ? '#00D47E' : fitnessScore >= 70 ? '#00A3FF' : fitnessScore >= 50 ? '#FF8C00' : '#FF4444'}
            />

            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div>
                <p className="text-lg font-bold text-white">{workouts?.length ?? 0}</p>
                <p className="text-xs text-text-muted">Workouts</p>
              </div>
              <div>
                <p className="text-lg font-bold text-white">{Math.round(user?.sleep ?? 7.2)}h</p>
                <p className="text-xs text-text-muted">Sleep</p>
              </div>
              <div>
                <p className="text-lg font-bold text-white">{user?.bodyFat ? `${user.bodyFat}%` : '--'}</p>
                <p className="text-xs text-text-muted">Body Fat</p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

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
            <Button
              variant="ghost"
              className="justify-start h-auto py-2"
              onClick={() => router.push('/dashboard/nutrition/log')}
            >
              <Utensils className="w-4 h-4 mr-2.5 text-accent-orange" />
              <div className="text-left">
                <p className="font-medium text-white text-sm">Log Meal</p>
                <p className="text-xs text-text-muted">Track nutrition</p>
              </div>
            </Button>

            <Button
              variant="ghost"
              className="justify-start h-auto py-2"
              onClick={() => router.push('/dashboard/cardio/log')}
            >
              <Heart className="w-4 h-4 mr-2.5 text-accent-red" />
              <div className="text-left">
                <p className="font-medium text-white text-sm">Log Cardio</p>
                <p className="text-xs text-text-muted">Track cardio</p>
              </div>
            </Button>

            <Button
              variant="ghost"
              className="justify-start h-auto py-2"
              onClick={() => router.push('/dashboard/lifestyle')}
            >
              <Droplets className="w-4 h-4 mr-2.5 text-accent-blue" />
              <div className="text-left">
                <p className="font-medium text-white text-sm">Lifestyle</p>
                <p className="text-xs text-text-muted">Sleep, water, steps</p>
              </div>
            </Button>

            <Button
              variant="ghost"
              className="justify-start h-auto py-2"
              onClick={() => router.push('/dashboard/coach')}
            >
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