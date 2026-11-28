'use client';

import { useState, useMemo } from 'react';
import { cn } from '@/lib/utils';
import {
  calculateOneRM,
  calculateTrainingPercentages,
  calculateRPEWeight,
  type OneRMResult
} from '@/lib/utils/calculators';
import { Dumbbell, Target, TrendingUp, BarChart2, Zap, RotateCcw } from 'lucide-react';

interface OneRMEstimatorProps {
  defaultWeight?: number;
  defaultReps?: number;
  defaultUnit?: 'kg' | 'lbs';
}

export function OneRMEstimator({ defaultWeight = 100, defaultReps = 5, defaultUnit = 'kg' }: OneRMEstimatorProps) {
  const [weight, setWeight] = useState(defaultWeight);
  const [reps, setReps] = useState(defaultReps);
  const [unit, setUnit] = useState<'kg' | 'lbs'>(defaultUnit);
  const [selectedFormula, setSelectedFormula] = useState<keyof OneRMResult>('average');

  const oneRMResult = useMemo(() => calculateOneRM(weight, reps), [weight, reps]);
  const trainingPercentages = useMemo(() => calculateTrainingPercentages(oneRMResult[selectedFormula]), [oneRMResult, selectedFormula]);

  const formulas: { key: keyof OneRMResult; label: string; description: string }[] = [
    { key: 'epley', label: 'Epley', description: 'Most common, good for 1-10 reps' },
    { key: 'brzycki', label: 'Brzycki', description: 'Conservative, popular in research' },
    { key: 'lander', label: 'Lander', description: 'Accounts for fatigue accumulation' },
    { key: 'lombardi', label: 'Lombardi', description: 'Simple power formula' },
    { key: 'mayhew', label: 'Mayhew', description: 'Exponential decay model' },
    { key: 'oconnor', label: 'O\'Connor', description: 'Linear, used in powerlifting' },
    { key: 'wathan', label: 'Wathan', description: 'Exponential, accurate for high reps' },
    { key: 'average', label: 'Average', description: 'Mean of all 7 formulas (recommended)' },
  ];

  const handleUnitChange = (newUnit: 'kg' | 'lbs') => {
    setUnit(newUnit);
    const converted = newUnit === 'kg' ? weight / 2.20462 : weight * 2.20462;
    setWeight(Math.round(converted * 2) / 2);
  };

  const formatWeight = (w: number) => `${w.toFixed(1)}${unit}`;

  return (
    <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-6">
      <div className="flex items-center gap-2 mb-6">
        <Dumbbell className="w-5 h-5 text-emerald-400" />
        <h3 className="text-lg font-semibold text-white">1RM Estimator</h3>
      </div>

      {/* Input Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            Weight Lifted ({unit.toUpperCase()})
          </label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              value={weight}
              onChange={e => setWeight(Math.max(0, parseFloat(e.target.value) || 0))}
              min={0}
              step={unit === 'kg' ? 0.5 : 1}
              className="flex-1 px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white text-xl font-mono text-center focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            Reps Completed
          </label>
          <input
            type="number"
            value={reps}
            onChange={e => setReps(Math.max(1, Math.min(50, parseInt(e.target.value) || 1)))}
            min={1}
            max={50}
            className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-white text-xl font-mono text-center focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            Unit
          </label>
          <div className="flex bg-slate-800 rounded-lg p-1">
            {(['kg', 'lbs'] as const).map(u => (
              <button
                key={u}
                onClick={() => handleUnitChange(u)}
                className={cn(
                  'flex-1 px-4 py-2 rounded-md text-sm font-medium transition-colors',
                  unit === u
                    ? 'bg-emerald-500 text-slate-900'
                    : 'text-slate-300 hover:text-white'
                )}
              >
                {u.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main 1RM Display */}
      <div className={cn(
        'rounded-xl p-6 text-center mb-6',
        selectedFormula === 'average'
          ? 'bg-emerald-500/10 border border-emerald-500/30'
          : 'bg-slate-800/50 border border-slate-700'
      )}>
        <div className="flex items-center justify-center gap-2 mb-2">
          <Target className="w-5 h-5" />
          <span className="font-medium text-slate-300">Estimated 1RM ({formulas.find(f => f.key === selectedFormula)?.label})</span>
        </div>
        <div className="text-4xl font-bold text-white">{formatWeight(oneRMResult[selectedFormula])}</div>
        <p className="text-sm text-slate-400 mt-1">
          Based on {weight}{unit} × {reps} reps
        </p>
      </div>

      {/* Formula Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-slate-300 mb-3">Formula</label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {formulas.map(formula => (
            <button
              key={formula.key}
              onClick={() => setSelectedFormula(formula.key)}
              className={cn(
                'p-3 rounded-lg text-left transition-all',
                selectedFormula === formula.key
                  ? 'bg-emerald-500/20 border border-emerald-500/50'
                  : 'bg-slate-800/50 border border-slate-700 hover:border-slate-600'
              )}
              title={formula.description}
            >
              <div className="font-medium text-white">{formula.label}</div>
              <div className="text-xs text-slate-400">{formatWeight(oneRMResult[formula.key])}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Training Zones */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { key: 'warmup', label: 'Warm-up', icon: RotateCcw, color: 'text-blue-400', bg: 'bg-blue-500/10 border-blue-500/30' },
          { key: 'strength', label: 'Strength', icon: Dumbbell, color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/30' },
          { key: 'power', label: 'Power', icon: Zap, color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/30' },
          { key: 'max', label: 'Max Effort', icon: TrendingUp, color: 'text-rose-400', bg: 'bg-rose-500/10 border-rose-500/30' },
        ].map(zone => {
          const percentages = trainingPercentages[zone.key as keyof typeof trainingPercentages];
          return (
            <div key={zone.key} className={cn('rounded-xl p-4 border', zone.bg)}>
              <div className="flex items-center gap-2 mb-3">
                <zone.icon className={cn('w-5 h-5', zone.color)} />
                <h4 className="font-semibold text-white">{zone.label}</h4>
              </div>
              <div className="space-y-2">
                {Object.entries(percentages).map(([pctKey, value]) => (
                  <div key={pctKey} className="flex items-center justify-between py-1.5">
                    <span className="text-sm text-slate-400">{pctKey.toUpperCase()}</span>
                    <span className="font-mono font-medium text-white">{formatWeight(value)}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* RPE Calculator */}
      <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700">
        <div className="flex items-center gap-2 mb-4">
          <BarChart2 className="w-5 h-5 text-emerald-400" />
          <h4 className="font-semibold text-white">RPE-Based Weight Targets</h4>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[10, 9, 8, 7, 6].map(rpe => (
            <div key={rpe} className="text-center p-3 bg-slate-900/50 rounded-lg">
              <div className="text-xs text-slate-400 mb-1">RPE {rpe}</div>
              {[1, 3, 5, 8, 10].map(targetReps => (
                <div key={targetReps} className="text-xs font-mono text-slate-300">
                  {targetReps}×: {formatWeight(calculateRPEWeight(oneRMResult[selectedFormula], rpe, targetReps))}
                </div>
              ))}
            </div>
          ))}
        </div>
        <p className="text-xs text-slate-500 mt-3 text-center">
          Weights for target RPE at various rep ranges. RPE 10 = failure, RPE 6 = 4 reps in reserve.
        </p>
      </div>

      {/* Formula Comparison */}
      <details className="mt-6">
        <summary className="cursor-pointer flex items-center gap-2 text-slate-400 hover:text-white">
          <BarChart2 className="w-5 h-5" />
          <span className="font-medium">Show Formula Comparison</span>
        </summary>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-700 text-left text-slate-400">
                <th className="pb-2 font-medium">Formula</th>
                <th className="pb-2 font-medium text-right">1RM</th>
                <th className="pb-2 font-medium text-right">Diff from Avg</th>
              </tr>
            </thead>
            <tbody>
              {formulas.filter(f => f.key !== 'average').map(formula => (
                <tr key={formula.key} className="border-b border-slate-800/50">
                  <td className="py-2 font-medium text-white">{formula.label}</td>
                  <td className="py-2 font-mono text-right text-white">{formatWeight(oneRMResult[formula.key])}</td>
                  <td className="py-2 font-mono text-right">
                    {oneRMResult[formula.key] > oneRMResult.average ? '+' : ''}
                    {formatWeight(oneRMResult[formula.key] - oneRMResult.average)}
                  </td>
                </tr>
              ))}
              <tr className="bg-emerald-500/10">
                <td className="py-2 font-bold text-emerald-400">Average (Recommended)</td>
                <td className="py-2 font-bold font-mono text-right text-emerald-400">{formatWeight(oneRMResult.average)}</td>
                <td className="py-2 font-bold font-mono text-right text-emerald-400">—</td>
              </tr>
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}