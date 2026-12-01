'use client';

import { useState, useMemo } from 'react';
import { cn } from '@/lib/utils';
import {
  calculateOneRM,
  calculateTrainingPercentages,
  calculateRPEWeight,
  ONE_RM_MAX_REPS,
  ONE_RM_RELIABLE_REPS,
  ONE_RM_BRZYCKI_LANDER_MAX_REPS,
  type OneRMFormula,
} from '@/lib/utils/calculators';
import { Dumbbell, Target, TrendingUp, BarChart2, Zap, RotateCcw } from 'lucide-react';

interface OneRMEstimatorProps {
  defaultWeight?: number;
  defaultReps?: number;
  defaultUnit?: 'kg' | 'lbs';
}

export function OneRMEstimator({ defaultWeight = 100, defaultReps = 5, defaultUnit = 'kg' }: OneRMEstimatorProps) {
  const [weight, setWeight] = useState(defaultWeight);
  const [weightText, setWeightText] = useState(String(defaultWeight));
  const [reps, setReps] = useState(Math.min(ONE_RM_MAX_REPS, Math.max(1, defaultReps)));
  const [repsText, setRepsText] = useState(String(Math.min(ONE_RM_MAX_REPS, Math.max(1, defaultReps))));
  const [unit, setUnit] = useState<'kg' | 'lbs'>(defaultUnit);
  const [selectedFormula, setSelectedFormula] = useState<OneRMFormula | 'average'>('average');

  const oneRMResult = useMemo(() => calculateOneRM(weight, reps), [weight, reps]);
  // Fall back to the average when the selected formula isn't valid for this rep count.
  const activeFormula: OneRMFormula | 'average' = oneRMResult[selectedFormula] === null ? 'average' : selectedFormula;
  const selectedValue = oneRMResult[activeFormula] ?? oneRMResult.average;
  const trainingPercentages = useMemo(() => calculateTrainingPercentages(selectedValue), [selectedValue]);
  const validCount = 7 - oneRMResult.excluded.length;

  const formulas: { key: OneRMFormula | 'average'; label: string; description: string }[] = [
    { key: 'epley', label: 'Epley', description: 'Most common, good for 1-10 reps' },
    { key: 'brzycki', label: 'Brzycki', description: 'Conservative, popular in research' },
    { key: 'lander', label: 'Lander', description: 'Accounts for fatigue accumulation' },
    { key: 'lombardi', label: 'Lombardi', description: 'Simple power formula' },
    { key: 'mayhew', label: 'Mayhew', description: 'Exponential decay model' },
    { key: 'oconnor', label: 'O\'Connor', description: 'Linear, used in powerlifting' },
    { key: 'wathan', label: 'Wathan', description: 'Exponential, accurate for high reps' },
    { key: 'average', label: 'Average', description: 'Mean of the formulas valid for this rep count (recommended)' },
  ];

  const handleUnitChange = (newUnit: 'kg' | 'lbs') => {
    if (newUnit === unit) return;
    setUnit(newUnit);
    const converted = Math.round((newUnit === 'kg' ? weight / 2.20462 : weight * 2.20462) * 2) / 2;
    setWeight(converted);
    setWeightText(String(converted));
  };

  const formatWeight = (w: number) => `${w.toFixed(1)}${unit}`;

  return (
    <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-6">
      <div className="flex items-center gap-2 mb-6">
        <Dumbbell className="w-5 h-5 text-emerald-400" />
        <h3 className="text-lg font-semibold text-white">1RM Estimator</h3>
      </div>

      {/* Input Section */}
      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3 [&>*]:min-w-0">
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            Weight Lifted ({unit.toUpperCase()})
          </label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              value={weightText}
              onChange={e => {
                setWeightText(e.target.value);
                const n = parseFloat(e.target.value);
                if (Number.isFinite(n) && n > 0) setWeight(n);
              }}
              onBlur={() => setWeightText(String(weight))}
              min={0}
              step={unit === 'kg' ? 0.5 : 1}
              className="min-w-0 flex-1 px-3 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white text-xl font-mono text-center focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            Reps Completed
          </label>
          <input
            type="number"
            value={repsText}
            onChange={e => {
              setRepsText(e.target.value);
              const n = parseInt(e.target.value, 10);
              if (Number.isFinite(n) && n >= 1 && n <= ONE_RM_MAX_REPS) setReps(n);
            }}
            onBlur={() => setRepsText(String(reps))}
            min={1}
            max={ONE_RM_MAX_REPS}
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
          <span className="font-medium text-slate-300">Estimated 1RM ({formulas.find(f => f.key === activeFormula)?.label})</span>
        </div>
        <div className="text-4xl font-bold text-white">{formatWeight(selectedValue)}</div>
        <p className="text-sm text-slate-400 mt-1">
          Based on {weight}{unit} × {reps} reps
        </p>
        {!oneRMResult.reliable && (
          <p className="text-xs text-amber-400 mt-2">
            Estimates above {ONE_RM_RELIABLE_REPS} reps are much less accurate. Brzycki and Lander are excluded above {ONE_RM_BRZYCKI_LANDER_MAX_REPS} reps; max {ONE_RM_MAX_REPS} reps accepted.
          </p>
        )}
      </div>

      {/* Formula Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-slate-300 mb-3">Formula</label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {formulas.map(formula => {
            const value = oneRMResult[formula.key];
            return (
              <button
                key={formula.key}
                onClick={() => setSelectedFormula(formula.key)}
                disabled={value === null}
                className={cn(
                  'p-3 rounded-lg text-left transition-all disabled:opacity-40 disabled:cursor-not-allowed',
                  activeFormula === formula.key
                    ? 'bg-emerald-500/20 border border-emerald-500/50'
                    : 'bg-slate-800/50 border border-slate-700 hover:border-slate-600'
                )}
                title={formula.key === 'average' ? `Mean of ${validCount} formulas` : formula.description}
              >
                <div className="font-medium text-white">{formula.label}</div>
                <div className="text-xs text-slate-400">{value === null ? `Not valid > ${ONE_RM_BRZYCKI_LANDER_MAX_REPS} reps` : formatWeight(value)}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Training Zones */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4 [&>*]:min-w-0">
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
                  {targetReps}×: {formatWeight(calculateRPEWeight(selectedValue, rpe, targetReps))}
                </div>
              ))}
            </div>
          ))}
        </div>
        <p className="text-xs text-slate-500 mt-3 text-center">
          Weight = 1RM ÷ (1 + (reps + reps in reserve) / 30) (Epley). RPE 10 = failure, RPE 6 = 4 reps in reserve.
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
              {formulas.filter(f => f.key !== 'average').map(formula => {
                const value = oneRMResult[formula.key];
                return (
                  <tr key={formula.key} className="border-b border-slate-800/50">
                    <td className="py-2 font-medium text-white">{formula.label}</td>
                    <td className="py-2 font-mono text-right text-white">{value === null ? 'excluded' : formatWeight(value)}</td>
                    <td className="py-2 font-mono text-right">
                      {value === null ? '—' : `${value > oneRMResult.average ? '+' : ''}${formatWeight(value - oneRMResult.average)}`}
                    </td>
                  </tr>
                );
              })}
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