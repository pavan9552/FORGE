'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Dumbbell, Target, Heart, RotateCcw, TrendingUp, BarChart2, Trophy, AlertCircle, CheckCircle, Download, Upload, ChevronDown, Calendar, Plus, Search, Filter } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui';
import { Button } from '@/components/ui';
import { Badge } from '@/components/ui';
import { Input } from '@/components/ui';
import { cn, formatDate, formatWeight } from '@/lib/utils';

const measurements = [
  { field: 'weight', label: 'Weight', current: 82.5, unit: 'kg', change: -3.7, target: 78, icon: Dumbbell, color: 'blue' },
  { field: 'bodyFat', label: 'Body Fat %', current: 18.5, unit: '%', change: -3.0, target: 15, icon: Target, color: 'orange' },
  { field: 'chest', label: 'Chest', current: 102, unit: 'cm', change: +2, target: 105, icon: Heart, color: 'red' },
  { field: 'waist', label: 'Waist', current: 84, unit: 'cm', change: -4, target: 80, icon: Heart, color: 'red' },
  { field: 'arms', label: 'Arms', current: 36, unit: 'cm', change: +1.5, target: 38, icon: Dumbbell, color: 'blue' },
  { field: 'thighs', label: 'Thighs', current: 58, unit: 'cm', change: +2, target: 60, icon: Dumbbell, color: 'blue' },
];

const measurementHistory = [
  { date: '2026-11-24', weight: 82.5, bodyFat: 18.5, chest: 102, waist: 84, arms: 36, thighs: 58 },
  { date: '2026-11-17', weight: 83.2, bodyFat: 19.1, chest: 101, waist: 85, arms: 35.5, thighs: 57.5 },
  { date: '2026-11-10', weight: 84.1, bodyFat: 19.8, chest: 100, waist: 86, arms: 35, thighs: 57 },
  { date: '2026-11-03', weight: 85.0, bodyFat: 20.5, chest: 99, waist: 87, arms: 34.5, thighs: 56.5 },
  { date: '2026-10-27', weight: 85.8, bodyFat: 21.2, chest: 98, waist: 88, arms: 34, thighs: 56 },
];

function WeightChart() {
  const data = measurementHistory.slice().reverse();
  const max = Math.max(...data.map(d => d.weight));
  const min = Math.min(...data.map(d => d.weight));
  const range = max - min || 1;
  const width = 320;
  const height = 160;
  const stepX = width / (data.length - 1);

  const points = data.map((d, i) => {
    const x = i * stepX;
    const y = height - 20 - ((d.weight - min) / range) * (height - 40);
    return `${x},${y}`;
  }).join(' ');

  const areaPoints = `${width},${height - 20} ${points} 0,${height - 20}`;

  return (
    <div className="relative h-72">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full" role="img">
        <defs>
          <linearGradient id="weightGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-accent-blue)" stopOpacity={0.3} />
            <stop offset="100%" stopColor="var(--color-accent-blue)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <g stroke="var(--color-border-primary)" strokeDasharray="4,4" strokeWidth="0.5">
          {(() => {
            const lines: React.ReactElement[] = [];
            [20, 40, 60, 80, 100, 120, 140, 160, 180].forEach((y) => {
              lines.push(<line key={`h-${y}`} x1="50" y1={y} x2="350" y2={y} />);
            });
            [100, 150, 200, 250, 300].forEach((x) => {
              lines.push(<line key={`v-${x}`} x1={x} y1="20" x2={x} y2="180" />);
            });
            return lines;
          })()}
        </g>
        <path d={areaPoints} fill="url(#weightGradient)" stroke="none" />
        <path d={points} fill="none" stroke="var(--color-accent-blue)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {data.map((d, i) => {
          const x = i * stepX;
          const y = height - 20 - ((d.weight - min) / range) * (height - 40);
          return <circle key={i} cx={x} cy={y} r="5" fill="var(--color-accent-blue)" stroke="var(--color-bg-primary)" strokeWidth="3" />;
        })}
        <g fill="var(--color-text-muted)" fontSize="10" fontFamily="system-ui">
          <text x="30" y="145" textAnchor="end" dominantBaseline="middle">86</text>
          <text x="30" y="100" textAnchor="end" dominantBaseline="middle">84</text>
          <text x="30" y="55" textAnchor="end" dominantBaseline="middle">82</text>
          <text x="30" y="20" textAnchor="end" dominantBaseline="middle">80</text>
        </g>
        <g fill="var(--color-text-muted)" fontSize="10" fontFamily="system-ui" textAnchor="middle">
          <text x="50" y="190">Oct 25</text>
          <text x="150" y="190">Nov 1</text>
          <text x="250" y="190">Nov 8</text>
          <text x="350" y="190">Nov 15</text>
        </g>
      </svg>
    </div>
  );
}

function BodyFatChart() {
  const data = measurementHistory.slice().reverse().map(d => d.bodyFat);
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const width = 320;
  const height = 160;
  const stepX = width / (data.length - 1);

  const points = data.map((value, i) => {
    const x = i * stepX;
    const y = height - 20 - ((value - min) / range) * (height - 40);
    return `${x},${y}`;
  }).join(' ');

  const areaPoints = `${width},${height - 20} ${points} 0,${height - 20}`;

  return (
    <div className="relative h-72">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full" role="img">
        <defs>
          <linearGradient id="bodyfatGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-accent-orange)" stopOpacity={0.3} />
            <stop offset="100%" stopColor="var(--color-accent-orange)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <g stroke="var(--color-border-primary)" strokeDasharray="4,4" strokeWidth="0.5">
          {(() => {
            const lines: React.ReactElement[] = [];
            [20, 40, 60, 80, 100, 120, 140, 160, 180].forEach((y) => {
              lines.push(<line key={`h-${y}`} x1="50" y1={y} x2="350" y2={y} />);
            });
            [100, 150, 200, 250, 300].forEach((x) => {
              lines.push(<line key={`v-${x}`} x1={x} y1="20" x2={x} y2="180" />);
            });
            return lines;
          })()}
        </g>
        <path d={areaPoints} fill="url(#bodyfatGradient)" stroke="none" />
        <path d={points} fill="none" stroke="var(--color-accent-orange)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {data.map((value, i) => {
          const x = i * stepX;
          const y = height - 20 - ((value - min) / range) * (height - 40);
          return <circle key={i} cx={x} cy={y} r="5" fill="var(--color-accent-orange)" stroke="var(--color-bg-primary)" strokeWidth="3" />;
        })}
        <g fill="var(--color-text-muted)" fontSize="10" fontFamily="system-ui">
          <text x="30" y="125" textAnchor="end" dominantBaseline="middle">22%</text>
          <text x="30" y="90" textAnchor="end" dominantBaseline="middle">19%</text>
          <text x="30" y="55" textAnchor="end" dominantBaseline="middle">16%</text>
          <text x="30" y="20" textAnchor="end" dominantBaseline="middle">13%</text>
        </g>
        <g fill="var(--color-text-muted)" fontSize="10" fontFamily="system-ui" textAnchor="middle">
          <text x="50" y="190">Oct 25</text>
          <text x="150" y="190">Nov 1</text>
          <text x="250" y="190">Nov 8</text>
          <text x="350" y="190">Nov 15</text>
        </g>
      </svg>
    </div>
  );
}

export default function ProgressPage() {
  const [currentDate, setCurrentDate] = useState<string>('');

  useEffect(() => {
    setCurrentDate(formatDate(new Date()));
  }, []);

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h1 className="text-3xl md:text-4xl font-bold text-text-primary">Progress</h1>
          <p className="mt-1 text-text-secondary">Track your body transformation over time</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="lg">
            <Calendar className="w-5 h-5" />
            <span className="hidden sm:inline">{currentDate}</span>
          </Button>
          <Button variant="secondary" size="lg">
            <Plus className="w-5 h-5" />
            <span>Log Measurement</span>
          </Button>
        </div>
      </motion.div>

      {/* Key Metrics */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="grid grid-cols-2 lg:grid-cols-6 gap-4"
      >
        {measurements.map((metric, index) => (
          <motion.div key={metric.field} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 + index * 0.05 }}>
            <Card variant="hover">
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `var(--color-accent-${metric.color}-bg)` }}>
                        <metric.icon className="w-5 h-5" style={{ color: `var(--color-accent-${metric.color})` }} />
                      </div>
                      <div>
                        <p className="text-xs font-medium text-text-muted uppercase tracking-wider">{metric.label}</p>
                        <div className="flex items-baseline gap-1">
                          <p className="text-2xl font-bold text-text-primary">{formatWeight(metric.current, metric.unit as 'kg' | 'lb')}</p>
                          <span className="text-sm text-text-muted">{metric.unit}</span>
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center gap-3">
                      <span className={cn('text-sm font-medium flex items-center gap-1', metric.change < 0 ? 'text-accent-green' : 'text-accent-red')}>
                        {metric.change < 0 ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingUp className="w-3.5 h-3.5" />}
                        {metric.change > 0 ? '+' : ''}{metric.change}{metric.unit}
                      </span>
                      <span className="text-xs text-text-muted">Target: {metric.target}{metric.unit}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      {/* Charts */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="grid grid-cols-1 lg:grid-cols-2 gap-6"
      >
        <Card variant="default">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-accent-blue-bg flex items-center justify-center">
                  <Dumbbell className="w-5 h-5 text-accent-blue" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-text-primary">Weight Trend</h3>
                  <p className="text-sm text-text-muted">82.5 kg • -3.7 kg this period</p>
                </div>
              </div>
              <Badge variant="green" size="sm" dot>Down 4.3%</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <WeightChart />
          </CardContent>
        </Card>

        <Card variant="default">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-accent-orange-bg flex items-center justify-center">
                  <Target className="w-5 h-5 text-accent-orange" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-text-primary">Body Fat %</h3>
                  <p className="text-sm text-text-muted">18.5% • -3.0% this period</p>
                </div>
              </div>
              <Badge variant="green" size="sm" dot>Down 14%</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <BodyFatChart />
          </CardContent>
        </Card>
      </motion.div>

      {/* 3D Body Visualization Placeholder */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
      >
        <Card variant="default">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-accent-purple-bg flex items-center justify-center">
                  <Heart className="w-5 h-5 text-accent-purple" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-text-primary">3D Body Visualization</h3>
                  <p className="text-sm text-text-muted">Interactive body model with measurement overlays</p>
                </div>
              </div>
              <Badge variant="purple" size="sm">Phase 3</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="aspect-video bg-bg-tertiary rounded-xl flex items-center justify-center border border-border-primary/50 relative overflow-hidden">
              <div className="text-center p-8">
                <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-accent-purple-bg/20 flex items-center justify-center">
                  <RotateCcw className="w-10 h-10 text-accent-purple" />
                </div>
                <h4 className="text-lg font-semibold text-text-primary mb-2">3D Body Model</h4>
                <p className="text-text-muted mb-4 max-w-md mx-auto">
                  Interactive 3D body visualization with React Three Fiber. Tap measurements to highlight on model.
                </p>
                <Button variant="ghost" size="sm">
                  <Plus className="w-4 h-4 mr-1" />
                  Enable in Phase 3
                </Button>
              </div>
              <svg className="absolute inset-0 opacity-10" viewBox="0 0 400 225" preserveAspectRatio="none">
                <defs>
                  <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
                    <path d="M 20 0 L 0 0 0 20" fill="none" stroke="currentColor" strokeWidth="0.5" />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#grid)" />
              </svg>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Measurement History */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-text-primary">Measurement History</h2>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm">
              <Download className="w-4 h-4 mr-1" />
              Export CSV
            </Button>
            <Button variant="secondary" size="sm">
              <Plus className="w-4 h-4 mr-1" />
              Add Entry
            </Button>
          </div>
        </div>
        <Card variant="default">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border-primary text-left text-sm font-medium text-text-secondary">
                  <th className="p-4">Date</th>
                  <th className="p-4">Weight (kg)</th>
                  <th className="p-4">Body Fat %</th>
                  <th className="p-4">Chest (cm)</th>
                  <th className="p-4">Waist (cm)</th>
                  <th className="p-4">Arms (cm)</th>
                  <th className="p-4">Thighs (cm)</th>
                </tr>
              </thead>
              <tbody>
                {measurementHistory.map((entry, index) => (
                  <tr key={entry.date} className="border-b border-border-primary/50 hover:bg-bg-tertiary/50 transition-colors">
                    <td className="p-4 font-medium text-text-primary">{formatDate(entry.date)}</td>
                    <td className="p-4 text-text-secondary">{entry.weight}</td>
                    <td className="p-4 text-text-secondary">{entry.bodyFat}%</td>
                    <td className="p-4 text-text-secondary">{entry.chest}</td>
                    <td className="p-4 text-text-secondary">{entry.waist}</td>
                    <td className="p-4 text-text-secondary">{entry.arms}</td>
                    <td className="p-4 text-text-secondary">{entry.thighs}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </motion.div>

      {/* Pending Features */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4 }}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
      >
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.4 }}
        >
          <Card variant="hover" className="border-border-secondary/50">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-bg-tertiary flex items-center justify-center">
                  <Trophy className="w-5 h-5 text-text-muted" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-text-primary">Progress Photos</h3>
                  <p className="text-sm text-text-muted">Side-by-side comparison slider</p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="flex items-center justify-between">
              <span className="text-text-secondary">See Photos tab</span>
              <Badge variant="green" size="sm">Available</Badge>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.45 }}
        >
          <Card variant="hover" className="border-border-secondary/50">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-bg-tertiary flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-text-muted" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-text-primary">Advanced Analytics</h3>
                  <p className="text-sm text-text-muted">Rate of change, projections, correlations</p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="flex items-center justify-between">
              <span className="text-text-secondary">Coming in Phase 3</span>
              <Badge variant="gray" size="sm">Pending</Badge>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.5 }}
        >
          <Card variant="hover" className="border-border-secondary/50">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-bg-tertiary flex items-center justify-center">
                  <Target className="w-5 h-5 text-text-muted" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-text-primary">3D Body Model</h3>
                  <p className="text-sm text-text-muted">Interactive measurement visualization</p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="flex items-center justify-between">
              <span className="text-text-secondary">Coming in Phase 3</span>
              <Badge variant="gray" size="sm">Pending</Badge>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>
    </div>
  );
}
