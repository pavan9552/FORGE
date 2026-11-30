'use client';

import { useState, useCallback } from 'react';
import Link from 'next/link';
import { Loader2, CheckCircle, AlertCircle, Info, Search, Plus, Utensils, Flame, WheatOff, Tag, Droplet, Barcode, CameraOff } from 'lucide-react';
import { Button } from '@/components/ui';
import { Card, CardContent, CardHeader } from '@/components/ui';
import { Input } from '@/components/ui';
import { Badge } from '@/components/ui';
import { cn } from '@/lib/utils';
import { toDateKey } from '@/lib/dates';

/** Matches ScannedFood in src/lib/services/scanner/scanner.ts. */
export interface ScannedFood {
  foodId?: string;
  name: string;
  brand?: string | null;
  confidence: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number;
  per100: { calories: number; protein: number; carbs: number; fat: number; fiber?: number; unit: 'g' | 'ml' };
  servingSize?: number | null;
  servingUnit?: string | null;
  portionGrams: number;
  portionDescription: string;
  alternatives: string[];
}

interface FoodScannerProps {
  /** Called after the food was successfully logged to a meal. */
  onAddToMeal?: (food: ScannedFood, meal: { id: string; type: string }) => void;
  mealType?: string;
  /** Local day key (yyyy-mm-dd); defaults to today. */
  date?: string;
}

const MEAL_TYPES = [
  { key: 'breakfast', label: 'Breakfast' },
  { key: 'pre_workout', label: 'Pre-Workout' },
  { key: 'post_workout', label: 'Post-Workout' },
  { key: 'lunch', label: 'Lunch' },
  { key: 'snack', label: 'Snack' },
  { key: 'dinner', label: 'Dinner' },
];

// Must match MEAL_UNITS in src/lib/services/nutrition.ts.
const UNITS = ['g', 'ml', 'oz', 'cup', 'tbsp', 'tsp', 'piece', 'serving'];

function guessMealType(): string {
  const h = new Date().getHours();
  if (h < 11) return 'breakfast';
  if (h < 16) return 'lunch';
  if (h < 18) return 'snack';
  return 'dinner';
}

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Client preview only; the server recomputes (per 100 g, ml = density 1, piece = servingSize g). */
function previewMacros(food: ScannedFood, amount: number, unit: string) {
  const fixed: Record<string, number> = { g: 1, ml: 1, oz: 28.3495, cup: 240, tbsp: 15, tsp: 5 };
  const grams = unit === 'piece' || unit === 'serving'
    ? amount * (food.servingSize && food.servingSize > 0 ? food.servingSize : 100)
    : amount * (fixed[unit] ?? 1);
  const f = grams / 100;
  return {
    calories: Math.round(food.per100.calories * f),
    protein: r1(food.per100.protein * f),
    carbs: r1(food.per100.carbs * f),
    fat: r1(food.per100.fat * f),
  };
}

async function readError(res: Response): Promise<string> {
  try {
    const body = await res.json();
    if (body?.error) return body.error;
  } catch { /* ignore */ }
  return `${res.status} ${res.statusText}`;
}

export function FoodScanner({ onAddToMeal, mealType, date }: FoodScannerProps) {
  const [mode, setMode] = useState<'search' | 'barcode'>('search');
  const [manualQuery, setManualQuery] = useState('');
  const [barcode, setBarcode] = useState('');
  const [searchResults, setSearchResults] = useState<ScannedFood[] | null>(null);
  const [selectedFood, setSelectedFood] = useState<ScannedFood | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const runLookup = useCallback(async (payload: { query?: string; barcode?: string }) => {
    setLoading(true);
    setError(null);
    setNotice(null);
    setSelectedFood(null);
    try {
      const res = await fetch('/api/scanner/food', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(await readError(res));
      const result = await res.json();
      const data: ScannedFood[] = Array.isArray(result.data) ? result.data : [];
      setSearchResults(data);
      if (data.length === 0) setNotice(result.message ?? 'No foods found in the local database.');
      if (data.length === 1) setSelectedFood(data[0]);
    } catch (err) {
      setSearchResults(null);
      setError(err instanceof Error ? err.message : 'Search failed');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleManualSearch = (q: string) => {
    if (q.trim()) runLookup({ query: q.trim() });
  };

  const handleBarcodeLookup = (code: string) => {
    if (code.trim()) runLookup({ barcode: code.trim() });
  };

  return (
    <div className="space-y-6">
      {/* Honest status of image recognition */}
      <Card variant="default" className="border-accent-orange-border/50 bg-accent-orange-bg/10">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <CameraOff className="w-5 h-5 text-accent-orange flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-text-primary">Photo scanning unavailable</p>
              <p className="text-sm text-text-muted mt-1">
                No on-device recognition model installed, so foods can&apos;t be identified from photos.
                Search the food database or enter a barcode number instead.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Mode Selector */}
      <Card variant="default">
        <CardContent className="p-4">
          <div className="flex gap-2" role="tablist">
            <Button
              role="tab"
              aria-selected={mode === 'search'}
              variant={mode === 'search' ? 'primary' : 'ghost'}
              className="flex-1 flex items-center justify-center gap-2"
              onClick={() => setMode('search')}
            >
              <Search className="w-4 h-4" />
              Search by name
            </Button>
            <Button
              role="tab"
              aria-selected={mode === 'barcode'}
              variant={mode === 'barcode' ? 'primary' : 'ghost'}
              className="flex-1 flex items-center justify-center gap-2"
              onClick={() => setMode('barcode')}
            >
              <Barcode className="w-4 h-4" />
              Barcode number
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card variant="default">
        <CardContent className="p-4">
          {mode === 'search' ? (
            <>
              <div className="flex gap-2">
                <Input
                  placeholder="Search food database..."
                  value={manualQuery}
                  onChange={(e) => setManualQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleManualSearch(manualQuery)}
                  className="flex-1"
                  aria-label="Food name"
                />
                <Button onClick={() => handleManualSearch(manualQuery)} disabled={loading || !manualQuery.trim()} aria-label="Search">
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                </Button>
              </div>
              <p className="text-xs text-text-muted mt-2">Searches built-in foods and your custom foods by name or brand.</p>
            </>
          ) : (
            <>
              <div className="flex gap-2">
                <Input
                  placeholder="e.g. 8901234567890"
                  inputMode="numeric"
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleBarcodeLookup(barcode)}
                  className="flex-1"
                  aria-label="Barcode number"
                />
                <Button onClick={() => handleBarcodeLookup(barcode)} disabled={loading || !barcode.trim()} aria-label="Look up barcode">
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                </Button>
              </div>
              <p className="text-xs text-text-muted mt-2">Type the number printed under the barcode. Only foods in the local database that have a barcode saved can be found.</p>
            </>
          )}
        </CardContent>
      </Card>

      {error && (
        <div className="flex items-start gap-2 p-3 rounded-xl border border-accent-red/40 bg-accent-red/10 text-sm text-text-primary" role="alert">
          <AlertCircle className="w-4 h-4 text-accent-red flex-shrink-0 mt-0.5" />
          {error}
        </div>
      )}
      {notice && (
        <div className="flex items-start gap-2 p-3 rounded-xl border border-border-secondary text-sm text-text-muted">
          <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
          {notice}
        </div>
      )}

      {searchResults && searchResults.length > 0 && (
        <Card variant="default">
          <CardHeader>
            <h3 className="text-lg font-bold text-text-primary">Results ({searchResults.length})</h3>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {searchResults.map((food) => (
                <Button
                  key={food.foodId ?? food.name}
                  variant={selectedFood?.foodId === food.foodId ? 'primary' : 'ghost'}
                  className="w-full justify-start gap-3 p-3 h-auto"
                  onClick={() => setSelectedFood(food)}
                >
                  <div className="flex-1 text-left">
                    <p className="font-medium text-text-primary">{food.name}{food.brand && food.brand !== 'Generic' ? ` • ${food.brand}` : ''}</p>
                    <p className="text-sm text-text-muted">
                      Per 100 {food.per100.unit}: {food.per100.calories} kcal • {food.per100.protein}g P • {food.per100.carbs}g C • {food.per100.fat}g F
                    </p>
                  </div>
                  <Badge variant="blue" size="sm">DB</Badge>
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {selectedFood && (
        <AddToMealCard
          key={selectedFood.foodId ?? selectedFood.name}
          food={selectedFood}
          defaultMealType={mealType ?? guessMealType()}
          date={date ?? toDateKey(new Date())}
          onAdded={onAddToMeal}
        />
      )}
    </div>
  );
}

function AddToMealCard({ food, defaultMealType, date, onAdded }: {
  food: ScannedFood;
  defaultMealType: string;
  date: string;
  onAdded?: (food: ScannedFood, meal: { id: string; type: string }) => void;
}) {
  const isPiece = food.servingUnit === 'piece';
  const [amount, setAmount] = useState<string>(isPiece ? '1' : String(food.portionGrams));
  const [unit, setUnit] = useState<string>(isPiece ? 'piece' : food.per100.unit);
  const [type, setType] = useState(defaultMealType);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState<string | null>(null);

  const amountNum = parseFloat(amount);
  const valid = Number.isFinite(amountNum) && amountNum > 0;
  const preview = valid ? previewMacros(food, amountNum, unit) : null;

  const handleAdd = async () => {
    if (!food.foodId) {
      setError('This result is not linked to a database food and cannot be logged.');
      return;
    }
    if (!valid) {
      setError('Amount must be a number greater than 0');
      return;
    }
    setSaving(true);
    setError(null);
    setAdded(null);
    try {
      const res = await fetch('/api/meals/log-food', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date, type, foodId: food.foodId, amount: amountNum, unit }),
      });
      if (!res.ok) throw new Error(await readError(res));
      const meal = await res.json();
      const label = MEAL_TYPES.find(t => t.key === type)?.label ?? type;
      setAdded(`Added ${amountNum} ${unit} of ${food.name} to ${label} (${date}). Meal total: ${meal.calories} kcal.`);
      onAdded?.(food, { id: meal.id, type });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add to meal');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card variant="default">
      <CardHeader>
        <h3 className="text-lg font-bold text-text-primary flex items-center gap-2">
          <Utensils className="w-5 h-5" />
          {food.name}
        </h3>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
          <div className="flex items-center gap-1 text-text-secondary"><Flame className="w-3.5 h-3.5 text-accent-orange" />{preview ? preview.calories : '–'} kcal</div>
          <div className="flex items-center gap-1 text-text-secondary"><Tag className="w-3.5 h-3.5 text-accent-blue" />{preview ? preview.protein : '–'}g P</div>
          <div className="flex items-center gap-1 text-text-secondary"><WheatOff className="w-3.5 h-3.5 text-accent-green" />{preview ? preview.carbs : '–'}g C</div>
          <div className="flex items-center gap-1 text-text-secondary"><Droplet className="w-3.5 h-3.5 text-accent-purple" />{preview ? preview.fat : '–'}g F</div>
        </div>
        <p className="text-xs text-text-muted">
          For {valid ? `${amountNum} ${unit}` : 'the chosen amount'} • database values are per 100 {food.per100.unit}
          {food.servingSize ? ` • 1 serving/piece = ${food.servingSize} g` : ''}
          {unit === 'ml' || ['cup', 'tbsp', 'tsp'].includes(unit) ? ' • volume converted assuming 1 g/ml' : ''}
        </p>

        <div className="flex flex-wrap items-end gap-3">
          <Input label="Amount" type="number" min="0.1" step="0.1" value={amount} onChange={e => setAmount(e.target.value)} className="w-28" />
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-2">Unit</label>
            <select value={unit} onChange={e => setUnit(e.target.value)} className="px-3 py-2 bg-bg-tertiary border border-border-secondary rounded-lg text-text-primary">
              {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-2">Meal</label>
            <select value={type} onChange={e => setType(e.target.value)} className="px-3 py-2 bg-bg-tertiary border border-border-secondary rounded-lg text-text-primary">
              {MEAL_TYPES.map(t => <option key={t.key} value={t.key}>{t.label}</option>)}
            </select>
          </div>
        </div>

        {error && <p className="text-sm text-accent-red" role="alert">{error}</p>}
        {added && (
          <p className={cn('text-sm text-accent-green flex items-center gap-2')}>
            <CheckCircle className="w-4 h-4" /> {added} <Link href="/nutrition" className="underline">View in Nutrition</Link>
          </p>
        )}

        <Button variant="primary" className="w-full py-3" size="lg" onClick={handleAdd} disabled={saving || !valid}>
          {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Plus className="w-5 h-5 mr-2" />Add to {MEAL_TYPES.find(t => t.key === type)?.label ?? 'Meal'}</>}
        </Button>
      </CardContent>
    </Card>
  );
}
