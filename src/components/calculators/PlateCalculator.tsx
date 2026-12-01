'use client';

import { useState, useMemo } from 'react';
import { cn } from '@/lib/utils';
import { calculatePlates, formatPlates, STANDARD_PLATES_KG, STANDARD_PLATES_LBS, BARBELL_WEIGHT_KG, BARBELL_WEIGHT_LBS, type Plate } from '@/lib/utils/calculators';
import { Loader2, Minus, Plus, BarChart2, Dumbbell } from 'lucide-react';

interface PlateCalculatorProps {
  defaultWeight?: number;
  defaultUnit?: 'kg' | 'lbs';
}

export function PlateCalculator({ defaultWeight = 100, defaultUnit = 'kg' }: PlateCalculatorProps) {
  const [targetWeight, setTargetWeight] = useState(defaultWeight);
  const [unit, setUnit] = useState<'kg' | 'lbs'>(defaultUnit);
  const [barbellWeight, setBarbellWeight] = useState(unit === 'kg' ? BARBELL_WEIGHT_KG : BARBELL_WEIGHT_LBS);
  // Text drafts so users can type freely (e.g. "150"); values are validated on blur.
  const [targetText, setTargetText] = useState(String(defaultWeight));
  const [barText, setBarText] = useState(String(unit === 'kg' ? BARBELL_WEIGHT_KG : BARBELL_WEIGHT_LBS));
  const [inputError, setInputError] = useState<string | null>(null);
  const [customPlates, setCustomPlates] = useState<string>('');

  const availablePlates = useMemo(() => {
    if (customPlates.trim()) {
      return customPlates.split(',').map(s => parseFloat(s.trim())).filter(n => !isNaN(n) && n > 0).sort((a, b) => b - a);
    }
    return unit === 'kg' ? STANDARD_PLATES_KG : STANDARD_PLATES_LBS;
  }, [customPlates, unit]);

  const result = useMemo(() => {
    if (targetWeight <= barbellWeight) {
      return calculatePlates(barbellWeight, barbellWeight, availablePlates);
    }
    return calculatePlates(targetWeight, barbellWeight, availablePlates);
  }, [targetWeight, barbellWeight, availablePlates]);

  const handleWeightChange = (delta: number) => {
    const step = unit === 'kg' ? 2.5 : 5;
    const next = Math.max(barbellWeight, targetWeight + delta * step);
    setTargetWeight(next);
    setTargetText(String(next));
  };

  const handleUnitChange = (newUnit: 'kg' | 'lbs') => {
    if (newUnit === unit) return;
    setUnit(newUnit);
    // Convert target weight
    const converted = Math.round((newUnit === 'kg' ? targetWeight / 2.20462 : targetWeight * 2.20462) * 2) / 2;
    const bar = newUnit === 'kg' ? BARBELL_WEIGHT_KG : BARBELL_WEIGHT_LBS;
    setTargetWeight(Math.max(bar, converted));
    setTargetText(String(Math.max(bar, converted)));
    setBarbellWeight(bar);
    setBarText(String(bar));
    setInputError(null);
  };

  const commitTarget = () => {
    const n = parseFloat(targetText);
    if (!Number.isFinite(n) || n <= 0) {
      setInputError('Enter a target weight greater than 0');
      setTargetText(String(targetWeight));
      return;
    }
    if (n < barbellWeight) {
      setInputError(`Target is below the bar weight — using ${barbellWeight}${unit}`);
      setTargetWeight(barbellWeight);
      setTargetText(String(barbellWeight));
      return;
    }
    setInputError(null);
    setTargetWeight(n);
    setTargetText(String(n));
  };

  const commitBar = () => {
    const n = parseFloat(barText);
    if (!Number.isFinite(n) || n <= 0) {
      setInputError('Bar weight must be greater than 0');
      setBarText(String(barbellWeight));
      return;
    }
    setInputError(null);
    setBarbellWeight(n);
    setBarText(String(n));
    if (targetWeight < n) {
      setTargetWeight(n);
      setTargetText(String(n));
    }
  };

  return (
    <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-6">
      <div className="flex items-center gap-2 mb-6">
        <Dumbbell className="w-5 h-5 text-emerald-400" />
        <h3 className="text-lg font-semibold text-white">Plate Calculator</h3>
      </div>

      {/* Unit Selector */}
      <div className="flex items-center gap-4 mb-6">
        <label className="text-sm font-medium text-slate-300">Unit</label>
        <div className="flex bg-slate-800 rounded-lg p-1">
          {(['kg', 'lbs'] as const).map(u => (
            <button
              key={u}
              onClick={() => handleUnitChange(u)}
              className={cn(
                'px-4 py-2 rounded-md text-sm font-medium transition-colors',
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

      {/* Target Weight Input */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-slate-300 mb-2">
          Target Weight ({unit.toUpperCase()})
        </label>
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleWeightChange(-1)}
            className="w-10 h-10 bg-slate-800 border border-slate-700 rounded-lg text-white hover:bg-slate-700 transition-colors"
            aria-label="Decrease weight"
          >
            <Minus className="w-5 h-5" />
          </button>
          <input
            type="number"
            value={targetText}
            onChange={e => setTargetText(e.target.value)}
            onBlur={commitTarget}
            onKeyDown={e => { if (e.key === 'Enter') commitTarget(); }}
            min={barbellWeight}
            step={unit === 'kg' ? 2.5 : 5}
            className="min-w-0 flex-1 px-3 py-2.5 bg-slate-800 border border-slate-700 rounded-lg text-white text-xl font-mono text-center focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
          <button
            onClick={() => handleWeightChange(1)}
            className="w-10 h-10 bg-slate-800 border border-slate-700 rounded-lg text-white hover:bg-slate-700 transition-colors"
            aria-label="Increase weight"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>
        <p className="text-xs text-slate-500 mt-1 text-center">
          Barbell: {barbellWeight}{unit} • Step: {unit === 'kg' ? '2.5kg' : '5lbs'}
        </p>
      </div>

      {/* Barbell Weight */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-slate-300 mb-2">
          Barbell Weight ({unit.toUpperCase()})
        </label>
        <input
          type="number"
          value={barText}
          onChange={e => setBarText(e.target.value)}
          onBlur={commitBar}
          onKeyDown={e => { if (e.key === 'Enter') commitBar(); }}
          min={0.5}
          step={unit === 'kg' ? 0.5 : 1}
          className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        />
        {inputError && <p className="text-xs text-amber-400 mt-1" role="alert">{inputError}</p>}
      </div>

      {/* Custom Plates */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-slate-300 mb-2">
          Custom Plates (comma-separated, largest first)
        </label>
        <input
          type="text"
          value={customPlates}
          onChange={e => setCustomPlates(e.target.value)}
          placeholder={unit === 'kg' ? '25, 20, 15, 10, 5, 2.5, 1.25' : '45, 35, 25, 10, 5, 2.5'}
          className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono text-sm"
        />
        <p className="text-xs text-slate-500 mt-1">Leave empty for standard Olympic plates</p>
      </div>

      {/* Results */}
      <div className="space-y-4">
        {/* Total Weight Display */}
        <div className={cn(
          'rounded-xl p-4 text-center',
          result.difference === 0 ? 'bg-emerald-500/10 border border-emerald-500/30' : 'bg-amber-500/10 border border-amber-500/30'
        )}>
          <div className="flex items-center justify-center gap-2 mb-2">
            <BarChart2 className="w-5 h-5" />
            <span className="font-medium text-slate-300">Loaded Weight</span>
          </div>
          <div className="text-3xl font-bold text-white">{result.actualWeight.toFixed(1)}{unit}</div>
          {result.difference !== 0 && (
            <p className="text-sm text-amber-400 mt-1">
              Difference: {result.difference > 0 ? '+' : ''}{result.difference.toFixed(1)}{unit} from target
            </p>
          )}
          {result.difference === 0 && (
            <p className="text-sm text-emerald-400 mt-1">Perfect match! ✓</p>
          )}
        </div>

        {/* Plate Visualization */}
        <div className="bg-slate-800/50 rounded-lg p-4">
          <h4 className="font-medium text-slate-300 mb-4 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            Plates Per Side
          </h4>

          {result.platesPerSide.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <p className="font-medium">Bar only ({barbellWeight}{unit})</p>
              <p className="text-sm mt-1">No plates needed</p>
            </div>
          ) : (
            <div className="space-y-3">
              {result.platesPerSide.map((plate, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-slate-900/50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <span className="text-lg font-mono text-emerald-400">
                      {plate.count} × {plate.weight}{unit}
                    </span>
                    <div className="flex items-center gap-1">
                      {Array.from({ length: plate.count }).map((_, i) => (
                        <div
                          key={i}
                          className={cn(
                            'rounded border-2 border-slate-600 flex items-center justify-center text-xs font-mono text-slate-400',
                            plate.weight >= 20 ? 'w-16 h-16' : plate.weight >= 10 ? 'w-12 h-12' : 'w-8 h-8'
                          )}
                        >
                          {plate.weight}{unit}
                        </div>
                      ))}
                    </div>
                  </div>
                  <span className="text-sm text-slate-400">
                    {plate.weight * plate.count * 2}{unit} total
                  </span>
                </div>
              ))}

              <div className="pt-3 border-t border-slate-700 flex items-center justify-between">
                <span className="font-medium text-slate-300">Per Side</span>
                <span className="font-bold text-emerald-400 text-lg">
                  {result.platesPerSide.reduce((sum, p) => sum + p.weight * p.count, 0).toFixed(1)}{unit}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Quick Reference */}
        <div className="bg-slate-800/50 rounded-lg p-4">
          <h4 className="font-medium text-slate-300 mb-3">Quick Load Reference</h4>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            {availablePlates.slice(0, 8).map(plate => (
              <div key={plate} className="text-center p-2 bg-slate-900/50 rounded">
                <div className="font-mono text-emerald-400">{plate}{unit}</div>
                <div className="text-slate-500">2× = {plate * 2}{unit}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}