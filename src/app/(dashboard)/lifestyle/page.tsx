'use client';

import { motion } from 'framer-motion';
import { Footprints, Droplets, Moon, Activity, Heart, TrendingUp, Zap, Target, BarChart2, Clock, Flame, Star, Plus } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui';
import { Button } from '@/components/ui';
import { Badge } from '@/components/ui';
import { Input } from '@/components/ui';
import { cn } from '@/lib/utils';

const lifestyleMetrics = [
  { key: 'steps', label: 'Steps', current: 9420, target: 10000, unit: '', icon: Footprints, color: 'green', trend: '+12%', trendLabel: 'vs yesterday' },
  { key: 'water', label: 'Water', current: 3.2, target: 4.0, unit: 'L', icon: Droplets, color: 'blue', trend: '+0.5L', trendLabel: 'vs yesterday' },
  { key: 'sleep', label: 'Sleep', current: 7.5, target: 8.0, unit: 'h', icon: Moon, color: 'purple', trend: '-30min', trendLabel: 'vs avg' },
  { key: 'hrv', label: 'HRV', current: 58, target: 60, unit: 'ms', icon: Heart, color: 'red', trend: '+5ms', trendLabel: 'vs avg' },
  { key: 'activeCalories', label: 'Active Cal', current: 580, target: 600, unit: 'kcal', icon: Flame, color: 'orange', trend: '+8%', trendLabel: 'vs avg' },
  { key: 'exerciseMinutes', label: 'Exercise', current: 75, target: 60, unit: 'min', icon: Activity, color: 'green', trend: '+15min', trendLabel: 'vs avg' },
];

const weeklySteps = [8420, 6200, 9150, 5800, 10200, 11500, 7300];
const weeklySleep = [7.2, 8.1, 6.8, 7.5, 7.0, 8.5, 8.0];
const weeklyWater = [2.8, 2.2, 3.1, 2.5, 3.5, 3.8, 2.9];
const weeklyHrv = [52, 55, 58, 54, 57, 60, 58];

const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const habits = [
  { name: 'Morning Walk', streak: 12, target: 'Daily', completed: true, icon: Footprints, color: 'green' },
  { name: 'Hydration Goal', streak: 8, target: '3L/day', completed: true, icon: Droplets, color: 'blue' },
  { name: 'Sleep by 10:30', streak: 5, target: 'Daily', completed: false, icon: Moon, color: 'purple' },
  { name: 'Protein Target', streak: 22, target: '180g/day', completed: true, icon: Target, color: 'red' },
  { name: 'No Phone in Bed', streak: 3, target: 'Daily', completed: false, icon: Star, color: 'orange' },
  { name: 'Stretch Session', streak: 0, target: '3x/week', completed: false, icon: Activity, color: 'green' },
];

function LifestyleChart({ data, color, unit, height = 120 }: { data: number[]; color: string; unit: string; height?: number }) {
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const width = 320;
  const stepX = width / (data.length - 1);

  const points = data.map((value, i) => {
    const x = i * stepX;
    const y = height - 20 - ((value - min) / range) * (height - 40);
    return `${x},${y}`;
  }).join(' ');

  const areaPoints = `${width},${height - 20} ${points} 0,${height - 20}`;

  return (
    <div className="relative h-[120px]">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full" role="img">
        <defs>
          <linearGradient id={`lifestyleGradient${color}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={`var(--color-accent-${color})`} stopOpacity={0.3} />
            <stop offset="100%" stopColor={`var(--color-accent-${color})`} stopOpacity={0} />
          </linearGradient>
        </defs>
        <path d={areaPoints} fill={`url(#lifestyleGradient${color})`} />
        <polyline points={points} fill="none" stroke={`var(--color-accent-${color})`} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {data.map((value, i) => (
          <circle key={i} cx={i * stepX} cy={height - 20 - ((value - min) / range) * (height - 40)} r="4" fill={`var(--color-accent-${color})`} stroke="var(--color-bg-primary)" strokeWidth="2" />
        ))}
      </svg>
      <div className="absolute bottom-0 left-0 right-0 flex justify-between text-xs text-text-muted -translate-y-1">
        {days.map((d) => <span key={d} className="w-1/7 text-center">{d}</span>)}
      </div>
    </div>
  );
}

function MetricCard({ label, current, target, unit, icon: Icon, color, trend, trendLabel }: any) {
  const progress = Math.min((current / target) * 100, 100);
  const colorStyles = {
    green: { text: 'var(--color-accent-green)', bg: 'var(--color-accent-green-bg)', border: 'var(--color-accent-green-border)' },
    blue: { text: 'var(--color-accent-blue)', bg: 'var(--color-accent-blue-bg)', border: 'var(--color-accent-blue-border)' },
    orange: { text: 'var(--color-accent-orange)', bg: 'var(--color-accent-orange-bg)', border: 'var(--color-accent-orange-border)' },
    red: { text: 'var(--color-accent-red)', bg: 'var(--color-accent-red-bg)', border: 'var(--color-accent-red-border)' },
    purple: { text: '#A855F7', bg: 'rgba(168, 85, 247, 0.1)', border: 'rgba(168, 85, 247, 0.3)' },
  };
  const styles = colorStyles[color as keyof typeof colorStyles] || colorStyles.blue;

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
                    <p className="text-2xl font-bold text-text-primary">{current}</p>
                    <span className="text-sm text-text-muted">{unit}</span>
                  </div>
                </div>
              </div>
              <div className="mt-3 h-1.5 bg-bg-tertiary rounded-full overflow-hidden">
                <motion.div initial={{ width: 0 }} animate={{ width: `${progress}%` }} transition={{ duration: 1, delay: 0.3, ease: 'easeOut' }} className="h-full rounded-full" style={{ backgroundColor: styles.text }} />
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-xs text-text-muted">${target} ${unit} target</span>
                <span className="text-xs font-medium text-accent-green flex items-center gap-1">${trend} ${trendLabel}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

export default function LifestylePage() {
  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold text-text-primary">Lifestyle</h1>
          <p className="mt-1 text-text-secondary">Daily habits, recovery, and wellness tracking</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="secondary" size="lg"><Plus className="w-5 h-5" /><span>Log Metrics</span></Button>
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }} className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        {lifestyleMetrics.map((metric, index) => <MetricCard key={metric.key} label={metric.label} current={metric.current} target={metric.target} unit={metric.unit} icon={metric.icon} color={metric.color} trend={metric.trend} trendLabel={metric.trendLabel} />)}
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card variant="default">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-accent-green-bg flex items-center justify-center"><Footprints className="w-5 h-5 text-accent-green" /></div>
              <div><h3 className="text-lg font-bold text-text-primary">Weekly Steps</h3><p className="text-sm text-text-muted">Avg: 8,371 • Best: 11,500</p></div>
            </div>
          </CardHeader>
          <CardContent><LifestyleChart data={weeklySteps} color="green" unit="steps" /></CardContent>
        </Card>

        <Card variant="default">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-accent-blue-bg flex items-center justify-center"><Droplets className="w-5 h-5 text-accent-blue" /></div>
              <div><h3 className="text-lg font-bold text-text-primary">Weekly Water</h3><p className="text-sm text-text-muted">Avg: 2.97L • Best: 3.8L</p></div>
            </div>
          </CardHeader>
          <CardContent><LifestyleChart data={weeklyWater} color="blue" unit="L" /></CardContent>
        </Card>

        <Card variant="default">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-accent-purple-bg flex items-center justify-center"><Moon className="w-5 h-5 text-accent-purple" /></div>
              <div><h3 className="text-lg font-bold text-text-primary">Weekly Sleep</h3><p className="text-sm text-text-muted">Avg: 7.6h • Best: 8.5h</p></div>
            </div>
          </CardHeader>
          <CardContent><LifestyleChart data={weeklySleep} color="purple" unit="h" /></CardContent>
        </Card>

        <Card variant="default">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-accent-red-bg flex items-center justify-center"><Heart className="w-5 h-5 text-accent-red" /></div>
              <div><h3 className="text-lg font-bold text-text-primary">HRV Trend</h3><p className="text-sm text-text-muted">Avg: 56ms • Best: 60ms</p></div>
            </div>
          </CardHeader>
          <CardContent><LifestyleChart data={weeklyHrv} color="red" unit="ms" /></CardContent>
        </Card>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.3 }}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-text-primary">Daily Habits</h2>
          <Button variant="ghost" size="sm"><Plus className="w-4 h-4 mr-1" />Add Habit</Button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {habits.map((habit, index) => (
            <motion.div key={habit.name} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.3 + index * 0.05 }}>
              <Card variant="hover">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: `var(--color-accent-${habit.color}-bg)` }}><habit.icon className="w-6 h-6" style={{ color: `var(--color-accent-${habit.color})` }} /></div>
                      <div>
                        <h3 className="font-bold text-text-primary">{habit.name}</h3>
                        <p className="text-sm text-text-secondary">Target: {habit.target}</p>
                        <div className="mt-2 flex items-center gap-2">
                          <span className={cn('text-xs font-medium', habit.completed ? 'text-accent-green' : 'text-accent-orange')}>{habit.completed ? '✓ Completed today' : '○ Not done yet'}</span>
                          <Badge variant={habit.color as 'green' | 'blue' | 'purple' | 'red' | 'orange' | 'gray'} size="sm">{habit.streak} day streak</Badge>
                        </div>
                      </div>
                    </div>
                    <Button variant={habit.completed ? 'ghost' : 'secondary'} size="sm" className="h-8">{habit.completed ? 'Done' : 'Mark Done'}</Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.3 }} className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card variant="default">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-accent-green-bg flex items-center justify-center"><Zap className="w-5 h-5 text-accent-green" /></div>
              <div><h3 className="text-lg font-bold text-text-primary">Readiness Score</h3><p className="text-sm text-text-muted">Based on sleep, HRV, activity</p></div>
            </div>
          </CardHeader>
          <CardContent className="text-center py-8">
            <div className="relative w-32 h-32 mx-auto mb-4">
              <svg className="w-full h-full transform -rotate-90"><circle cx="64" cy="64" r="50" fill="none" stroke="var(--color-border-primary)" strokeWidth="8" /><circle cx="64" cy="64" r="50" fill="none" stroke="var(--color-accent-green)" strokeWidth="8" strokeLinecap="round" strokeDasharray={2 * Math.PI * 50} strokeDashoffset={2 * Math.PI * 50 * 0.18} /></svg>
              <div className="absolute inset-0 flex items-center justify-center"><span className="text-3xl font-bold text-text-primary text-accent-green">82</span></div>
            </div>
            <p className="text-sm text-text-muted">Ready to train hard</p>
          </CardContent>
        </Card>

        <Card variant="default">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-accent-blue-bg flex items-center justify-center"><Target className="w-5 h-5 text-accent-blue" /></div>
              <div><h3 className="text-lg font-bold text-text-primary">Recovery Score</h3><p className="text-sm text-text-muted">Sleep quality + HRV + RHR</p></div>
            </div>
          </CardHeader>
          <CardContent className="text-center py-8">
            <div className="relative w-32 h-32 mx-auto mb-4">
              <svg className="w-full h-full transform -rotate-90"><circle cx="64" cy="64" r="50" fill="none" stroke="var(--color-border-primary)" strokeWidth="8" /><circle cx="64" cy="64" r="50" fill="none" stroke="var(--color-accent-blue)" strokeWidth="8" strokeLinecap="round" strokeDasharray={2 * Math.PI * 50} strokeDashoffset={2 * Math.PI * 50 * 0.28} /></svg>
              <div className="absolute inset-0 flex items-center justify-center"><span className="text-3xl font-bold text-text-primary text-accent-blue">72</span></div>
            </div>
            <p className="text-sm text-text-muted">Good recovery</p>
          </CardContent>
        </Card>

        <Card variant="default">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-accent-orange-bg flex items-center justify-center"><Flame className="w-5 h-5 text-accent-orange" /></div>
              <div><h3 className="text-lg font-bold text-text-primary">Strain Score</h3><p className="text-sm text-text-muted">Cardiovascular load today</p></div>
            </div>
          </CardHeader>
          <CardContent className="text-center py-8">
            <div className="relative w-32 h-32 mx-auto mb-4">
              <svg className="w-full h-full transform -rotate-90"><circle cx="64" cy="64" r="50" fill="none" stroke="var(--color-border-primary)" strokeWidth="8" /><circle cx="64" cy="64" r="50" fill="none" stroke="var(--color-accent-orange)" strokeWidth="8" strokeLinecap="round" strokeDasharray={2 * Math.PI * 50} strokeDashoffset={2 * Math.PI * 50 * 0.65} /></svg>
              <div className="absolute inset-0 flex items-center justify-center"><span className="text-3xl font-bold text-text-primary text-accent-orange">5.8</span></div>
            </div>
            <p className="text-sm text-text-muted">Moderate strain</p>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.4 }} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card variant="hover" className="border-border-secondary/50">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-bg-tertiary flex items-center justify-center"><TrendingUp className="w-5 h-5 text-text-muted" /></div>
              <div><h3 className="text-lg font-bold text-text-primary">Correlation Analysis</h3><p className="text-sm text-text-muted">Sleep vs performance, steps vs HRV</p></div>
            </div>
          </CardHeader>
          <CardContent className="flex items-center justify-between"><span className="text-text-secondary">Coming in Phase 3</span><Badge variant="gray" size="sm">Pending</Badge></CardContent>
        </Card>
        <Card variant="hover" className="border-border-secondary/50">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-bg-tertiary flex items-center justify-center"><Clock className="w-5 h-5 text-text-muted" /></div>
              <div><h3 className="text-lg font-bold text-text-primary">Circadian Tracking</h3><p className="text-sm text-text-muted">Optimal training/eating windows</p></div>
            </div>
          </CardHeader>
          <CardContent className="flex items-center justify-between"><span className="text-text-secondary">Coming in Phase 3</span><Badge variant="gray" size="sm">Pending</Badge></CardContent>
        </Card>
        <Card variant="hover" className="border-border-secondary/50">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-bg-tertiary flex items-center justify-center"><Star className="w-5 h-5 text-text-muted" /></div>
              <div><h3 className="text-lg font-bold text-text-primary">Habit Builder</h3><p className="text-sm text-text-muted">Streak tracking, reminders, templates</p></div>
            </div>
          </CardHeader>
          <CardContent className="flex items-center justify-between"><span className="text-text-secondary">Coming in Phase 3</span><Badge variant="gray" size="sm">Pending</Badge></CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
