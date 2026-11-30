'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Utensils, Plus, Calendar, Search, Apple, WheatOff, Sandwich, Flame, Zap,
  X, Edit, Trash2, Copy, Heart, Star, ChefHat, Loader2, ArrowLeft, ArrowRight, BarChart2, Target,
  Minus, RotateCcw, Check, AlertCircle,
} from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui';
import { Button } from '@/components/ui';
import { Input, Textarea } from '@/components/ui';
import { cn } from '@/lib/utils';
import { toDateKey, parseDateKey, addDays } from '@/lib/dates';

const MEAL_TYPES = [
  { key: 'breakfast', label: 'Breakfast', icon: Apple, color: 'orange', order: 1 },
  { key: 'pre_workout', label: 'Pre-Workout', icon: Flame, color: 'red', order: 2 },
  { key: 'post_workout', label: 'Post-Workout', icon: Zap, color: 'blue', order: 3 },
  { key: 'lunch', label: 'Lunch', icon: Sandwich, color: 'green', order: 4 },
  { key: 'snack', label: 'Snack', icon: WheatOff, color: 'orange', order: 5 },
  { key: 'dinner', label: 'Dinner', icon: Utensils, color: 'purple', order: 6 },
];

// Must match MEAL_UNITS in src/lib/services/nutrition.ts (server does the conversion).
const COMMON_UNITS = ['g', 'ml', 'oz', 'cup', 'tbsp', 'tsp', 'piece', 'serving'];

interface FoodItem {
  id: string;
  foodId?: string | null;
  name: string;
  amount: number;
  unit: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number | null;
  food?: { id: string; calories: number; protein: number; carbs: number; fat: number; fiber?: number | null; servingSize?: number | null; servingUnit?: string | null } | null;
}

interface Meal {
  id: string;
  name: string;
  type: string;
  date: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number | null;
  notes?: string | null;
  foods: FoodItem[];
}

interface Food {
  id: string;
  name: string;
  brand?: string | null;
  categoryId?: string | null;
  category?: { id: string; name: string; icon?: string | null; color?: string | null } | null;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number | null;
  servingSize?: number | null;
  servingUnit?: string | null;
  isVerified: boolean;
  isCustom: boolean;
}

interface FoodCategory {
  id: string;
  name: string;
  icon?: string | null;
}

interface Recipe {
  id: string;
  name: string;
  description?: string;
  instructions?: string;
  servings: number;
  prepTime?: number;
  cookTime?: number;
  foods: Array<{ food: Food; amount: number; unit: string }>;
}

interface DailyTotals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

type DailyTargets = DailyTotals;

interface WeeklyData {
  weekStart: string;
  weekEnd: string;
  loggedDays: number;
  days: Array<DailyTotals & { date: string; mealCount: number; targets: DailyTargets; adherence: number }>;
  averages: DailyTotals;
  targets: DailyTargets;
}

interface ProfilesResponse {
  activeProfileId: string | null;
  profiles: Array<{
    id: string;
    targetCalories: number | null;
    targetProtein: number | null;
    targetCarbs: number | null;
    targetFat: number | null;
    targetFiber: number | null;
  }>;
}

const DEFAULT_TARGETS: DailyTargets = { calories: 2500, protein: 180, carbs: 250, fat: 85, fiber: 30 };

/** Fetch JSON; throws an Error carrying the server's `error` message on non-2xx. */
async function fetchJSON<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...options, headers: { 'Content-Type': 'application/json', ...options?.headers } });
  if (!res.ok) {
    let message = `${res.status} ${res.statusText}`;
    try {
      const body = await res.json();
      if (body?.error) message = body.error;
    } catch { /* non-JSON error body */ }
    throw new Error(message);
  }
  return res.json();
}

const errMsg = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Default meal type for quick logging based on the local time of day. */
function guessMealType(): string {
  const h = new Date().getHours();
  if (h < 11) return 'breakfast';
  if (h < 16) return 'lunch';
  if (h < 18) return 'snack';
  return 'dinner';
}

function formatDayLabel(key: string): string {
  const d = parseDateKey(key);
  return d ? d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) : key;
}

const r1 = (n: number) => Math.round(n * 10) / 10;

export default function NutritionPage() {
  const [currentDate, setCurrentDate] = useState<string>('');
  // Set on mount (not during render) so prerender never reads the clock.
  const [todayKey, setTodayKey] = useState<string>('');
  const [meals, setMeals] = useState<Meal[]>([]);
  const [dailyTotals, setDailyTotals] = useState<DailyTotals>({ calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 });
  const [dailyTargets, setDailyTargets] = useState<DailyTargets>(DEFAULT_TARGETS);
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null);
  const [weeklyData, setWeeklyData] = useState<WeeklyData | null>(null);
  const [foods, setFoods] = useState<Food[]>([]);
  const [categories, setCategories] = useState<FoodCategory[]>([]);
  const [favorites, setFavorites] = useState<Food[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  // 'new' = log into a meal of a chosen type for the current day; otherwise a meal id.
  const [showFoodSearch, setShowFoodSearch] = useState<string | null>(null);
  const [pickedFood, setPickedFood] = useState<Food | null>(null);
  const [pickAmount, setPickAmount] = useState<string>('100');
  const [pickUnit, setPickUnit] = useState<string>('g');
  const [pickMealType, setPickMealType] = useState<string>('breakfast');
  const [searchError, setSearchError] = useState<string | null>(null);
  const [showRecipeModal, setShowRecipeModal] = useState(false);
  const [editingMealId, setEditingMealId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [amountDrafts, setAmountDrafts] = useState<Record<string, string>>({});
  const [newFood, setNewFood] = useState<Partial<Food>>({ servingUnit: 'g' });
  const [isCreatingFood, setIsCreatingFood] = useState(false);
  const [creatingFoodBusy, setCreatingFoodBusy] = useState(false);
  const [createFoodError, setCreateFoodError] = useState<string | null>(null);
  const [showTargetsModal, setShowTargetsModal] = useState(false);

  /** Day-dependent data: meals, daily totals, weekly overview. */
  const loadDay = useCallback(async (date: string) => {
    const [mealsRes, totalsRes, weeklyRes] = await Promise.all([
      fetchJSON<Meal[]>(`/api/meals?date=${date}`),
      fetchJSON<{ totals: DailyTotals; targets: DailyTargets }>(`/api/nutrition/daily?date=${date}`),
      fetchJSON<WeeklyData>(`/api/nutrition/weekly?date=${date}`),
    ]);
    setMeals(mealsRes);
    setDailyTotals(totalsRes.totals);
    setWeeklyData(weeklyRes);
    return totalsRes.targets;
  }, []);

  const loadData = useCallback(async () => {
    if (!currentDate) return;
    setIsLoading(true);
    setLoadError(null);
    try {
      const [dayTargets, foodsRes, categoriesRes, favoritesRes, recipesRes, profilesRes] = await Promise.all([
        loadDay(currentDate),
        fetchJSON<Food[]>('/api/foods?limit=500'),
        fetchJSON<FoodCategory[]>('/api/food-categories'),
        fetchJSON<Array<{ food: Food }>>('/api/food-favorites'),
        fetchJSON<Recipe[]>('/api/recipes?limit=20'),
        fetchJSON<ProfilesResponse>('/api/profiles'),
      ]);
      setFoods(foodsRes);
      setCategories(categoriesRes);
      setFavorites(favoritesRes.map(f => f.food));
      setRecipes(recipesRes);

      // Targets live on the active Profile (single source of truth).
      const active = profilesRes.profiles.find(p => p.id === profilesRes.activeProfileId);
      setActiveProfileId(profilesRes.activeProfileId);
      setDailyTargets(active ? {
        calories: active.targetCalories ?? DEFAULT_TARGETS.calories,
        protein: active.targetProtein ?? DEFAULT_TARGETS.protein,
        carbs: active.targetCarbs ?? DEFAULT_TARGETS.carbs,
        fat: active.targetFat ?? DEFAULT_TARGETS.fat,
        fiber: active.targetFiber ?? DEFAULT_TARGETS.fiber,
      } : dayTargets);
    } catch (e) {
      setLoadError(errMsg(e));
    } finally {
      setIsLoading(false);
    }
  }, [currentDate, loadDay]);

  useEffect(() => {
    const today = toDateKey(new Date());
    setTodayKey(today);
    setCurrentDate(today);
    setPickMealType(guessMealType());
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  /** Run a mutation; on success refresh the day's meals + totals; on failure show the error inline. */
  const runAction = async (fn: () => Promise<unknown>): Promise<boolean> => {
    setBusy(true);
    setActionError(null);
    try {
      await fn();
      await loadDay(currentDate);
      return true;
    } catch (e) {
      setActionError(errMsg(e));
      // Re-sync with server state after a failed mutation.
      try { await loadDay(currentDate); } catch { /* keep the original error visible */ }
      return false;
    } finally {
      setBusy(false);
    }
  };

  // Food item edits persist immediately; macros are recomputed server-side.
  const handleUpdateItem = (mealId: string, item: FoodItem, patch: { amount?: number; unit?: string }) => {
    if (patch.amount !== undefined && !(Number.isFinite(patch.amount) && patch.amount > 0)) {
      setActionError('Amount must be a number greater than 0');
      return;
    }
    runAction(() => fetchJSON(`/api/meals/${mealId}/foods/${item.id}`, { method: 'PUT', body: JSON.stringify(patch) }))
      .then(() => setAmountDrafts(prev => { const n = { ...prev }; delete n[item.id]; return n; }));
  };

  const commitAmountDraft = (mealId: string, item: FoodItem) => {
    const draft = amountDrafts[item.id];
    if (draft === undefined) return;
    const amount = parseFloat(draft);
    if (amount === item.amount) {
      setAmountDrafts(prev => { const n = { ...prev }; delete n[item.id]; return n; });
      return;
    }
    handleUpdateItem(mealId, item, { amount });
  };

  const handleRemoveFood = (mealId: string, item: FoodItem) => {
    runAction(() => fetchJSON(`/api/meals/${mealId}/foods/${item.id}`, { method: 'DELETE' }));
  };

  const openFoodSearch = (target: string) => {
    setShowFoodSearch(target);
    setPickedFood(null);
    setSearchError(null);
  };

  const closeFoodSearch = () => {
    setShowFoodSearch(null);
    setPickedFood(null);
    setSearchQuery('');
    setSearchError(null);
  };

  const pickFood = (food: Food) => {
    setPickedFood(food);
    setSearchError(null);
    if (food.servingUnit === 'piece') {
      setPickAmount('1');
      setPickUnit('piece');
    } else {
      setPickAmount(String(food.servingSize ?? 100));
      setPickUnit(food.servingUnit === 'ml' ? 'ml' : 'g');
    }
  };

  /** Persist the picked food into the target meal (or a meal of the chosen type for this day). */
  const handleConfirmAddFood = async () => {
    if (!pickedFood || !showFoodSearch) return;
    const amount = parseFloat(pickAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setSearchError('Amount must be a number greater than 0');
      return;
    }
    setBusy(true);
    setSearchError(null);
    try {
      if (showFoodSearch === 'new') {
        await fetchJSON('/api/meals/log-food', {
          method: 'POST',
          body: JSON.stringify({ date: currentDate, type: pickMealType, foodId: pickedFood.id, amount, unit: pickUnit }),
        });
      } else {
        await fetchJSON(`/api/meals/${showFoodSearch}/foods`, {
          method: 'POST',
          body: JSON.stringify({ foodId: pickedFood.id, amount, unit: pickUnit }),
        });
      }
      await loadDay(currentDate);
      closeFoodSearch();
    } catch (e) {
      setSearchError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const handleCreateMeal = async (type: string) => {
    let created: Meal | null = null;
    const ok = await runAction(async () => {
      created = await fetchJSON<Meal>('/api/meals', {
        method: 'POST',
        body: JSON.stringify({ name: '', type, date: currentDate }),
      });
    });
    if (ok && created) {
      setEditingMealId((created as Meal).id);
      setEditingName('');
    }
  };

  const startEditing = (meal: Meal) => {
    setEditingMealId(meal.id);
    setEditingName(meal.name);
  };

  const handleSaveMealName = async (mealId: string) => {
    const ok = await runAction(() => fetchJSON(`/api/meals/${mealId}`, {
      method: 'PUT',
      body: JSON.stringify({ name: editingName }),
    }));
    if (ok) setEditingMealId(null);
  };

  const handleDeleteMeal = (mealId: string) => {
    if (!window.confirm('Delete this meal and all its foods?')) return;
    runAction(() => fetchJSON(`/api/meals/${mealId}`, { method: 'DELETE' }));
  };

  const handleDuplicateMeal = (mealId: string) => {
    runAction(() => fetchJSON(`/api/meals/${mealId}/duplicate`, {
      method: 'POST',
      body: JSON.stringify({ date: currentDate }),
    }));
  };

  const handleCopyFromPreviousDay = () => {
    const d = parseDateKey(currentDate);
    if (!d) return;
    runAction(() => fetchJSON<Meal[]>('/api/meals/copy', {
      method: 'POST',
      body: JSON.stringify({ sourceDate: toDateKey(addDays(d, -1)), targetDate: currentDate }),
    }).then(copied => {
      if (copied.length === 0) throw new Error('No meals were logged on the previous day');
    }));
  };

  const handleCreateMealFromRecipe = async (recipeId: string, servings: number, type: string) => {
    await fetchJSON<Meal>(`/api/recipes/${recipeId}/create-meal`, {
      method: 'POST',
      body: JSON.stringify({ date: currentDate, servings, type }),
    });
    await loadDay(currentDate);
    setShowRecipeModal(false);
  };

  const handleToggleFavorite = async (food: Food) => {
    setSearchError(null);
    try {
      if (favorites.some(f => f.id === food.id)) {
        await fetchJSON(`/api/food-favorites/${food.id}`, { method: 'DELETE' });
        setFavorites(prev => prev.filter(f => f.id !== food.id));
      } else {
        await fetchJSON('/api/food-favorites', { method: 'POST', body: JSON.stringify({ foodId: food.id }) });
        setFavorites(prev => [...prev, food]);
      }
    } catch (e) {
      setSearchError(errMsg(e));
    }
  };

  const closeCreateFood = () => {
    setIsCreatingFood(false);
    setNewFood({ servingUnit: 'g' });
    setCreateFoodError(null);
  };

  const handleCreateFood = async () => {
    if (!newFood.name?.trim()) {
      setCreateFoodError('Name is required');
      return;
    }
    for (const k of ['calories', 'protein', 'carbs', 'fat'] as const) {
      const v = newFood[k];
      if (v === undefined || !Number.isFinite(v) || v < 0) {
        setCreateFoodError(`${k} (per 100 g) is required and must be >= 0`);
        return;
      }
    }
    setCreatingFoodBusy(true);
    setCreateFoodError(null);
    try {
      // Only send Food columns; the server assigns profileId/isCustom.
      const food = await fetchJSON<Food>('/api/foods', {
        method: 'POST',
        body: JSON.stringify({
          name: newFood.name.trim(),
          brand: newFood.brand || null,
          categoryId: newFood.categoryId || null,
          calories: newFood.calories,
          protein: newFood.protein,
          carbs: newFood.carbs,
          fat: newFood.fat,
          fiber: newFood.fiber ?? null,
          servingSize: newFood.servingSize || null,
          servingUnit: newFood.servingUnit || 'g',
        }),
      });
      setFoods(prev => [food, ...prev]);
      closeCreateFood();
      if (showFoodSearch) pickFood(food);
    } catch (e) {
      setCreateFoodError(errMsg(e));
    } finally {
      setCreatingFoodBusy(false);
    }
  };

  const handleCreateRecipe = async (recipeData: { name: string; description?: string; instructions?: string; servings?: number; prepTime?: number; cookTime?: number; foods: Array<{ foodId: string; amount: number; unit: string }> }) => {
    const recipe = await fetchJSON<Recipe>('/api/recipes', {
      method: 'POST',
      body: JSON.stringify(recipeData),
    });
    setRecipes(prev => [recipe, ...prev]);
  };

  const handleSaveTargets = async (newTargets: DailyTargets) => {
    if (!activeProfileId) throw new Error('No active profile found; cannot save targets');
    for (const [k, v] of Object.entries(newTargets)) {
      if (!Number.isFinite(v) || v < 0) throw new Error(`${k} must be a number >= 0`);
    }
    await fetchJSON(`/api/profiles/${activeProfileId}`, {
      method: 'PUT',
      body: JSON.stringify({
        targetCalories: Math.round(newTargets.calories),
        targetProtein: newTargets.protein,
        targetCarbs: newTargets.carbs,
        targetFat: newTargets.fat,
        targetFiber: newTargets.fiber,
      }),
    });
    setDailyTargets(newTargets);
    await loadDay(currentDate);
    setShowTargetsModal(false);
  };

  // Filter foods for search
  const q = searchQuery.trim().toLowerCase();
  const filteredFoods = foods.filter(f => {
    const matchesSearch = !q || f.name.toLowerCase().includes(q) || !!f.brand?.toLowerCase().includes(q);
    const matchesCategory = !selectedCategory || f.categoryId === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const shiftDay = (delta: number) => {
    const d = parseDateKey(currentDate);
    if (!d) return;
    setEditingMealId(null);
    setCurrentDate(toDateKey(addDays(d, delta)));
  };
  const goToToday = () => {
    setEditingMealId(null);
    const today = toDateKey(new Date());
    setTodayKey(today);
    setCurrentDate(today);
  };
  const isToday = !!todayKey && currentDate === todayKey;

  // Group ALL meals by type; unknown types go to "Other".
  const knownTypes = new Set(MEAL_TYPES.map(m => m.key));
  const otherMeals = meals.filter(m => !knownTypes.has(m.type));
  const mealGroups = [
    ...MEAL_TYPES.map(t => ({ ...t, meals: meals.filter(m => m.type === t.key) })),
    ...(otherMeals.length ? [{ key: 'other', label: 'Other', icon: Utensils, color: 'blue', order: 99, meals: otherMeals }] : []),
  ];

  const targetMeal = showFoodSearch && showFoodSearch !== 'new' ? meals.find(m => m.id === showFoodSearch) : null;
  const pickedAmountNum = parseFloat(pickAmount);
  const previewMacros = pickedFood && Number.isFinite(pickedAmountNum) && pickedAmountNum > 0
    ? previewFoodMacros(pickedFood, pickedAmountNum, pickUnit)
    : null;

  if (isLoading && !meals.length && !loadError) {
    return (
      <div className="p-4 md:p-6 lg:p-8 space-y-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-bg-tertiary rounded w-1/4"></div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1,2,3,4].map(i => <div key={i} className="h-32 bg-bg-tertiary rounded-xl"></div>)}
          </div>
          <div className="space-y-4">
            {[1,2,3,4,5,6].map(i => <div key={i} className="h-28 bg-bg-tertiary rounded-xl"></div>)}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h1 className="text-3xl md:text-4xl font-bold text-text-primary">Nutrition</h1>
          <p className="mt-1 text-text-secondary">Track your daily macros and meals</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="ghost" size="lg" onClick={() => shiftDay(-1)} aria-label="Previous day">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <Button variant="ghost" size="lg" onClick={goToToday} className="px-4" title="Jump to today">
            <Calendar className="w-5 h-5 mr-2" />
            <span className="font-medium">{isToday ? 'Today' : formatDayLabel(currentDate)}</span>
          </Button>
          <input
            type="date"
            value={currentDate}
            max={todayKey || undefined}
            onChange={(e) => { if (parseDateKey(e.target.value)) { setEditingMealId(null); setCurrentDate(e.target.value); } }}
            className="px-2 py-2 bg-bg-tertiary border border-border-secondary rounded-lg text-sm text-text-primary"
            aria-label="Pick a day"
          />
          <Button variant="ghost" size="lg" onClick={() => shiftDay(1)} aria-label="Next day">
            <ArrowRight className="w-5 h-5" />
          </Button>
          <Button variant="secondary" size="lg" onClick={() => setShowTargetsModal(true)}>
            <Target className="w-5 h-5 mr-2" />
            Targets
          </Button>
          <Button variant="primary" size="lg" onClick={() => openFoodSearch('new')}>
            <Plus className="w-5 h-5 mr-2" />
            Log Food
          </Button>
        </div>
      </motion.div>

      {(loadError || actionError) && (
        <div className="flex items-start gap-3 p-4 rounded-xl border border-accent-red/40 bg-accent-red/10 text-sm" role="alert">
          <AlertCircle className="w-5 h-5 text-accent-red flex-shrink-0" />
          <div className="flex-1 text-text-primary">
            {loadError && <p>Could not load nutrition data: {loadError}</p>}
            {actionError && <p>{actionError}</p>}
          </div>
          {loadError ? (
            <Button variant="secondary" size="sm" onClick={loadData}>Retry</Button>
          ) : (
            <Button variant="ghost" size="sm" onClick={() => setActionError(null)} aria-label="Dismiss"><X className="w-4 h-4" /></Button>
          )}
        </div>
      )}

      {/* Daily Summary Cards */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {[
          { label: 'Calories', current: dailyTotals.calories, target: dailyTargets.calories, unit: 'kcal', icon: Flame, color: 'orange' },
          { label: 'Protein', current: dailyTotals.protein, target: dailyTargets.protein, unit: 'g', icon: Apple, color: 'green' },
          { label: 'Carbs', current: dailyTotals.carbs, target: dailyTargets.carbs, unit: 'g', icon: WheatOff, color: 'blue' },
          { label: 'Fat', current: dailyTotals.fat, target: dailyTargets.fat, unit: 'g', icon: Sandwich, color: 'red' },
        ].map((macro, index) => {
          const pct = macro.target > 0 ? (macro.current / macro.target) * 100 : 0;
          return (
            <motion.div key={macro.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 + index * 0.05 }}>
              <Card variant="hover">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-medium text-text-secondary">{macro.label}</p>
                      <div className="mt-1 flex items-baseline gap-1">
                        <p className="text-2xl font-bold text-text-primary">{Math.round(macro.current)}</p>
                        <span className="text-sm text-text-muted">{macro.unit}</span>
                      </div>
                      <p className="mt-1 text-sm text-text-muted">{macro.target} {macro.unit} target</p>
                    </div>
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: `var(--color-accent-${macro.color}-bg)` }}>
                      <macro.icon className="w-6 h-6" style={{ color: `var(--color-accent-${macro.color})` }} />
                    </div>
                  </div>
                  <div className="mt-3 h-2 bg-bg-tertiary rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(pct, 100)}%` }}
                      transition={{ duration: 1, delay: 0.3, ease: 'easeOut' }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: `var(--color-accent-${macro.color})` }}
                    />
                  </div>
                  <p className="mt-2 text-sm font-medium text-text-secondary">
                    {Math.round(pct)}% of target
                  </p>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>

      {/* Weekly Overview */}
      {weeklyData && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15 }}
        >
          <Card variant="hover">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-bg-tertiary flex items-center justify-center">
                    <BarChart2 className="w-5 h-5 text-text-muted" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-text-primary">Weekly Overview</h3>
                    <p className="text-sm text-text-muted">
                      {formatDayLabel(weeklyData.weekStart)} – {formatDayLabel(weeklyData.weekEnd)} • average of {weeklyData.loggedDays} logged day{weeklyData.loggedDays !== 1 ? 's' : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-sm text-text-secondary">
                  <span>Avg: {weeklyData.averages.calories} kcal</span>
                  <span>•</span>
                  <span>{Math.round(weeklyData.averages.protein)}g P</span>
                  <span>•</span>
                  <span>{Math.round(weeklyData.averages.carbs)}g C</span>
                  <span>•</span>
                  <span>{Math.round(weeklyData.averages.fat)}g F</span>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-7 gap-2">
                {weeklyData.days.map((day, i) => {
                  const d = parseDateKey(day.date);
                  const pct = day.targets.calories > 0 ? (day.calories / day.targets.calories) * 100 : 0;
                  return (
                    <motion.button
                      type="button"
                      key={day.date}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.2 + i * 0.05 }}
                      onClick={() => { setEditingMealId(null); setCurrentDate(day.date); }}
                      className={cn('text-center p-3 bg-bg-tertiary rounded-xl', day.date === currentDate && 'ring-2 ring-accent-blue')}
                      title={`${day.calories} kcal • ${day.protein}g P • ${day.carbs}g C • ${day.fat}g F`}
                    >
                      <p className="text-xs font-medium text-text-secondary">{d?.toLocaleDateString('en-US', { weekday: 'short' })}</p>
                      <p className="text-xs text-text-muted mt-1">{d?.getDate()}</p>
                      <div className="mt-2 h-20 relative">
                        <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-8 bg-accent-orange rounded-t" style={{ height: `${Math.min(pct, 100)}%` }} />
                      </div>
                      <p className="text-xs font-bold text-text-primary mt-1">{day.calories} kcal</p>
                      <p className="text-xs text-text-muted">{Math.round(day.adherence)}%</p>
                    </motion.button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Meals grouped by type (all meals shown) */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="space-y-4"
      >
        {mealGroups.map((group, typeIndex) => {
          const Icon = group.icon;
          const groupCalories = group.meals.reduce((s, m) => s + m.calories, 0);
          return (
            <motion.div key={group.key} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.2 + typeIndex * 0.05 }}>
              <Card variant="hover">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="w-10 h-10 rounded-xl flex-shrink-0 flex items-center justify-center" style={{ backgroundColor: `var(--color-accent-${group.color}-bg)` }}>
                        <Icon className="w-5 h-5" style={{ color: `var(--color-accent-${group.color})` }} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-lg font-bold text-text-primary truncate">{group.label}</h3>
                        <p className="text-sm text-text-muted">
                          {group.meals.length === 0 ? 'Nothing logged' : `${group.meals.length} meal${group.meals.length !== 1 ? 's' : ''} • ${groupCalories} kcal`}
                        </p>
                      </div>
                    </div>
                    {group.key !== 'other' && (
                      <Button variant="secondary" size="sm" onClick={() => handleCreateMeal(group.key)} disabled={busy}>
                        <Plus className="w-4 h-4 mr-1" />
                        Add Meal
                      </Button>
                    )}
                  </div>
                </CardHeader>

                {group.meals.length > 0 && (
                  <CardContent className="space-y-4">
                    {group.meals.map(meal => {
                      const isEditing = editingMealId === meal.id;
                      return (
                        <div key={meal.id} className={cn('rounded-xl border border-border-secondary p-3', isEditing && 'ring-2 ring-accent-blue')}>
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                            <div className="min-w-0">
                              {isEditing ? (
                                <Input
                                  value={editingName}
                                  onChange={(e) => setEditingName(e.target.value)}
                                  placeholder={`${group.label} name (optional)`}
                                  className="w-56"
                                />
                              ) : (
                                <h4 className="font-semibold text-text-primary truncate">{meal.name || group.label}</h4>
                              )}
                              <p className="text-sm text-text-secondary">
                                {meal.foods.length} item{meal.foods.length !== 1 ? 's' : ''} • {meal.calories} kcal • {r1(meal.protein)}g P • {r1(meal.carbs)}g C • {r1(meal.fat)}g F
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              {isEditing ? (
                                <>
                                  <Button variant="primary" size="sm" onClick={() => handleSaveMealName(meal.id)} disabled={busy}>
                                    <Check className="w-4 h-4 mr-1" />
                                    Done
                                  </Button>
                                  <Button variant="ghost" size="sm" onClick={() => setEditingMealId(null)}>
                                    <X className="w-4 h-4 mr-1" />
                                    Close
                                  </Button>
                                </>
                              ) : (
                                <>
                                  <Button variant="ghost" size="sm" onClick={() => startEditing(meal)} aria-label="Edit meal">
                                    <Edit className="w-4 h-4" />
                                  </Button>
                                  <Button variant="ghost" size="sm" onClick={() => handleDuplicateMeal(meal.id)} disabled={busy} aria-label="Duplicate meal">
                                    <Copy className="w-4 h-4" />
                                  </Button>
                                  <Button variant="ghost" size="sm" onClick={() => handleDeleteMeal(meal.id)} disabled={busy} className="text-accent-red hover:text-accent-red/80" aria-label="Delete meal">
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </>
                              )}
                              <Button variant="secondary" size="sm" onClick={() => openFoodSearch(meal.id)}>
                                <Plus className="w-4 h-4 mr-1" />
                                Add Food
                              </Button>
                            </div>
                          </div>

                          {isEditing ? (
                            <div className="space-y-3">
                              {meal.foods.map((foodItem) => (
                                <div key={foodItem.id} className="flex flex-wrap items-center gap-3 p-3 bg-bg-tertiary rounded-xl">
                                  <div className="flex-1 min-w-[150px] font-medium text-text-primary truncate">{foodItem.name}</div>
                                  <div className="flex items-center gap-2">
                                    <Button variant="ghost" size="sm" disabled={busy || foodItem.amount <= 1} onClick={() => handleUpdateItem(meal.id, foodItem, { amount: r1(foodItem.amount - 1) })} className="h-8 w-8" aria-label="Decrease amount">
                                      <Minus className="w-4 h-4" />
                                    </Button>
                                    <Input
                                      type="number"
                                      step="0.1"
                                      min="0.1"
                                      value={amountDrafts[foodItem.id] ?? String(foodItem.amount)}
                                      onChange={(e) => setAmountDrafts(prev => ({ ...prev, [foodItem.id]: e.target.value }))}
                                      onBlur={() => commitAmountDraft(meal.id, foodItem)}
                                      onKeyDown={(e) => { if (e.key === 'Enter') commitAmountDraft(meal.id, foodItem); }}
                                      className="w-20 text-center"
                                      aria-label="Amount"
                                    />
                                    <Button variant="ghost" size="sm" disabled={busy} onClick={() => handleUpdateItem(meal.id, foodItem, { amount: r1(foodItem.amount + 1) })} className="h-8 w-8" aria-label="Increase amount">
                                      <Plus className="w-4 h-4" />
                                    </Button>
                                    <select
                                      value={foodItem.unit}
                                      disabled={busy}
                                      onChange={(e) => handleUpdateItem(meal.id, foodItem, { unit: e.target.value })}
                                      className="px-2 py-1 bg-bg-primary border border-border-secondary rounded-lg text-sm text-text-primary w-28"
                                      aria-label="Unit"
                                    >
                                      {COMMON_UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                                    </select>
                                    <div className="text-sm text-text-secondary w-24 text-right">{foodItem.calories} kcal</div>
                                    <div className="text-sm text-accent-green w-20 text-right">{foodItem.protein}g P</div>
                                    <Button variant="ghost" size="sm" disabled={busy} onClick={() => handleRemoveFood(meal.id, foodItem)} className="text-text-muted hover:text-accent-red ml-2" aria-label="Remove food">
                                      <Trash2 className="w-4 h-4" />
                                    </Button>
                                  </div>
                                </div>
                              ))}
                              {meal.foods.length === 0 && (
                                <div className="text-center py-6 text-text-muted">
                                  <p>No foods added yet</p>
                                  <Button variant="secondary" className="mt-2" onClick={() => openFoodSearch(meal.id)}>
                                    <Plus className="w-4 h-4 mr-1" />
                                    Add First Food
                                  </Button>
                                </div>
                              )}
                              {meal.foods.some(f => !f.foodId) && (
                                <p className="text-xs text-text-muted">Items without a linked food scale proportionally from their stored macros when the amount changes.</p>
                              )}
                            </div>
                          ) : (
                            <div className="flex flex-wrap gap-2">
                              {meal.foods.map((foodItem) => (
                                <div key={foodItem.id} className="flex items-center gap-2 px-3 py-2 bg-bg-tertiary rounded-lg text-sm">
                                  <span className="font-medium text-text-primary">{foodItem.name}</span>
                                  <span className="text-text-secondary">{foodItem.amount} {foodItem.unit}</span>
                                  <span className="text-accent-orange">{foodItem.calories} kcal</span>
                                  <span className="text-accent-green">{foodItem.protein}g P</span>
                                </div>
                              ))}
                              {meal.foods.length === 0 && <p className="text-sm text-text-muted">No foods yet — use Add Food.</p>}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </CardContent>
                )}
              </Card>
            </motion.div>
          );
        })}

        {/* Quick Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.5 }}
          className="grid grid-cols-2 md:grid-cols-4 gap-3"
        >
          <Button variant="outline" onClick={handleCopyFromPreviousDay} disabled={busy} className="h-auto py-3 flex flex-col items-center gap-1">
            <RotateCcw className="w-5 h-5" />
            <span className="text-sm">Copy Previous Day</span>
          </Button>
          <Button variant="outline" onClick={() => openFoodSearch('new')} className="h-auto py-3 flex flex-col items-center gap-1">
            <Search className="w-5 h-5" />
            <span className="text-sm">Search Foods</span>
          </Button>
          <Button variant="outline" onClick={() => setShowRecipeModal(true)} className="h-auto py-3 flex flex-col items-center gap-1">
            <ChefHat className="w-5 h-5" />
            <span className="text-sm">Recipes</span>
          </Button>
          <Button variant="outline" onClick={() => setIsCreatingFood(true)} className="h-auto py-3 flex flex-col items-center gap-1">
            <Plus className="w-5 h-5" />
            <span className="text-sm">Custom Food</span>
          </Button>
        </motion.div>
      </motion.div>

      {/* Food Search Modal */}
      <AnimatePresence>
        {showFoodSearch && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60"
            onClick={closeFoodSearch}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-bg-secondary rounded-2xl max-w-3xl w-full max-h-[85vh] overflow-hidden flex flex-col"
              onClick={e => e.stopPropagation()}
            >
              <div className="p-4 border-b border-border-secondary flex items-center justify-between">
                <h2 className="text-xl font-bold text-text-primary">
                  {targetMeal ? `Add food to ${targetMeal.name || MEAL_TYPES.find(t => t.key === targetMeal.type)?.label || 'meal'}` : `Log food • ${formatDayLabel(currentDate)}`}
                </h2>
                <Button variant="ghost" size="sm" onClick={closeFoodSearch}>
                  <X className="w-5 h-5" />
                </Button>
              </div>

              {pickedFood ? (
                <div className="p-4 space-y-4">
                  <div>
                    <p className="text-lg font-semibold text-text-primary">{pickedFood.name}</p>
                    <p className="text-sm text-text-muted">
                      Per 100 {pickedFood.servingUnit === 'ml' ? 'ml' : 'g'}: {pickedFood.calories} kcal • {pickedFood.protein}g P • {pickedFood.carbs}g C • {pickedFood.fat}g F
                      {pickedFood.servingSize ? ` • 1 serving/piece = ${pickedFood.servingSize} g` : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-end gap-3">
                    <Input label="Amount" type="number" step="0.1" min="0.1" value={pickAmount} onChange={e => setPickAmount(e.target.value)} className="w-28" />
                    <div>
                      <label className="block text-sm font-medium text-text-secondary mb-2">Unit</label>
                      <select value={pickUnit} onChange={e => setPickUnit(e.target.value)} className="px-3 py-2 bg-bg-tertiary border border-border-secondary rounded-lg text-text-primary">
                        {COMMON_UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                      </select>
                    </div>
                    {showFoodSearch === 'new' && (
                      <div>
                        <label className="block text-sm font-medium text-text-secondary mb-2">Meal</label>
                        <select value={pickMealType} onChange={e => setPickMealType(e.target.value)} className="px-3 py-2 bg-bg-tertiary border border-border-secondary rounded-lg text-text-primary">
                          {MEAL_TYPES.map(t => <option key={t.key} value={t.key}>{t.label}</option>)}
                        </select>
                      </div>
                    )}
                  </div>
                  {previewMacros && (
                    <p className="text-sm text-text-secondary">
                      ≈ {previewMacros.calories} kcal • {previewMacros.protein}g P • {previewMacros.carbs}g C • {previewMacros.fat}g F (final values computed on save)
                    </p>
                  )}
                  {showFoodSearch === 'new' && (
                    <p className="text-xs text-text-muted">Added to the existing {MEAL_TYPES.find(t => t.key === pickMealType)?.label.toLowerCase()} for this day, or a new one if none exists.</p>
                  )}
                  {searchError && <p className="text-sm text-accent-red" role="alert">{searchError}</p>}
                  <div className="flex gap-3">
                    <Button variant="secondary" onClick={() => { setPickedFood(null); setSearchError(null); }}>Back</Button>
                    <Button variant="primary" onClick={handleConfirmAddFood} disabled={busy}>
                      {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Plus className="w-4 h-4 mr-1" /> Add</>}
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="p-4 border-b border-border-secondary flex flex-wrap gap-3">
                    <div className="relative flex-1 min-w-[200px]">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
                      <Input
                        placeholder="Search foods..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10"
                        autoFocus
                      />
                    </div>
                    <select
                      value={selectedCategory || ''}
                      onChange={(e) => setSelectedCategory(e.target.value || null)}
                      className="px-3 py-2 bg-bg-tertiary border border-border-secondary rounded-lg text-sm text-text-primary min-w-[150px]"
                    >
                      <option value="">All Categories</option>
                      {categories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
                    </select>
                    <Button variant="secondary" onClick={() => setIsCreatingFood(true)} className="ml-auto">
                      <Plus className="w-4 h-4 mr-1" />
                      Custom Food
                    </Button>
                  </div>
                  {searchError && <p className="px-4 pt-3 text-sm text-accent-red" role="alert">{searchError}</p>}
                  <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {favorites.length > 0 && !q && (
                      <div>
                        <h3 className="text-sm font-semibold text-text-secondary mb-2 flex items-center gap-2">
                          <Star className="w-4 h-4 text-accent-orange" /> Favorites
                        </h3>
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                          {favorites.map(food => (
                            <Button key={food.id} variant="outline" className="h-auto py-3 text-left justify-start gap-2" onClick={() => pickFood(food)}>
                              <Heart className="w-4 h-4 text-accent-red" />
                              <div className="flex-1 text-left min-w-0">
                                <p className="font-medium text-text-primary truncate">{food.name}</p>
                                <p className="text-xs text-text-muted">{food.calories} kcal / 100{food.servingUnit === 'ml' ? 'ml' : 'g'} • {food.protein}g P</p>
                              </div>
                            </Button>
                          ))}
                        </div>
                      </div>
                    )}
                    <div>
                      <h3 className="text-sm font-semibold text-text-secondary mb-2">All Foods ({filteredFoods.length})</h3>
                      {filteredFoods.length === 0 && <p className="text-sm text-text-muted">No foods match. Create a custom food instead.</p>}
                      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                        {filteredFoods.slice(0, 60).map(food => {
                          const isFav = favorites.some(f => f.id === food.id);
                          return (
                            <div key={food.id} className="flex items-stretch rounded-lg border border-border-secondary">
                              <button type="button" className="flex-1 min-w-0 p-3 text-left hover:bg-bg-tertiary rounded-l-lg" onClick={() => pickFood(food)}>
                                <p className="font-medium text-text-primary truncate">{food.name}{food.isCustom ? ' (custom)' : ''}</p>
                                <p className="text-xs text-text-muted">{food.calories} kcal / 100{food.servingUnit === 'ml' ? 'ml' : 'g'} • {food.protein}g P</p>
                              </button>
                              <button type="button" className="px-2 hover:bg-bg-tertiary rounded-r-lg" onClick={() => handleToggleFavorite(food)} aria-label={isFav ? 'Remove favorite' : 'Add favorite'}>
                                <Heart className={cn('w-4 h-4', isFav ? 'text-accent-red fill-current' : 'text-text-muted')} />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Create Custom Food Modal */}
      <AnimatePresence>
        {isCreatingFood && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60"
            onClick={closeCreateFood}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-bg-secondary rounded-2xl max-w-md w-full overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              <div className="p-4 border-b border-border-secondary flex items-center justify-between">
                <h2 className="text-xl font-bold text-text-primary">Create Custom Food</h2>
                <Button variant="ghost" size="sm" onClick={closeCreateFood}>
                  <X className="w-5 h-5" />
                </Button>
              </div>
              <div className="p-4 space-y-4">
                <Input label="Food Name" value={newFood.name || ''} onChange={(e) => setNewFood({...newFood, name: e.target.value})} placeholder="e.g., Homemade Protein Bar" required />
                <Input label="Brand (optional)" value={newFood.brand || ''} onChange={(e) => setNewFood({...newFood, brand: e.target.value})} placeholder="Generic" />
                <select value={newFood.categoryId || ''} onChange={(e) => setNewFood({...newFood, categoryId: e.target.value || null})} className="w-full px-3 py-2 bg-bg-tertiary border border-border-secondary rounded-lg text-text-primary">
                  <option value="">No category</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
                </select>
                <div className="grid grid-cols-2 gap-3">
                  {([
                    ['calories', 'Calories (per 100g)', '250'],
                    ['protein', 'Protein (g per 100g)', '20'],
                    ['carbs', 'Carbs (g per 100g)', '25'],
                    ['fat', 'Fat (g per 100g)', '8'],
                    ['fiber', 'Fiber (g per 100g)', '3'],
                    ['servingSize', 'Serving / piece size (g)', '100'],
                  ] as const).map(([key, label, ph]) => (
                    <Input
                      key={key}
                      label={label}
                      type="number"
                      step="0.1"
                      min="0"
                      value={newFood[key] ?? ''}
                      onChange={(e) => setNewFood({ ...newFood, [key]: e.target.value === '' ? undefined : parseFloat(e.target.value) })}
                      placeholder={ph}
                    />
                  ))}
                </div>
                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-2">Serving measured in</label>
                  <select value={newFood.servingUnit || 'g'} onChange={(e) => setNewFood({...newFood, servingUnit: e.target.value})} className="w-full px-3 py-2 bg-bg-tertiary border border-border-secondary rounded-lg text-text-primary">
                    <option value="g">g</option>
                    <option value="ml">ml</option>
                    <option value="piece">piece</option>
                  </select>
                </div>
                {createFoodError && <p className="text-sm text-accent-red" role="alert">{createFoodError}</p>}
                <div className="flex gap-3 pt-2">
                  <Button variant="secondary" className="flex-1" onClick={closeCreateFood}>Cancel</Button>
                  <Button variant="primary" className="flex-1" onClick={handleCreateFood} disabled={!newFood.name || creatingFoodBusy}>
                    {creatingFoodBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create'}
                  </Button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Recipe Modal */}
      <AnimatePresence>
        {showRecipeModal && (
          <RecipeModal
            foods={foods}
            recipes={recipes}
            onClose={() => setShowRecipeModal(false)}
            onCreateMeal={handleCreateMealFromRecipe}
            onCreateRecipe={handleCreateRecipe}
            defaultMealType={pickMealType}
          />
        )}
      </AnimatePresence>

      {/* Targets Modal */}
      <AnimatePresence>
        {showTargetsModal && (
          <TargetsModal
            targets={dailyTargets}
            onClose={() => setShowTargetsModal(false)}
            onSave={handleSaveTargets}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * Client-side preview only; mirrors computeFoodMacros in src/lib/services/nutrition.ts
 * (macros per 100 g; ml assumes density 1; piece/serving = food.servingSize g).
 */
function previewFoodMacros(food: Food, amount: number, unit: string) {
  const fixed: Record<string, number> = { g: 1, ml: 1, oz: 28.3495, cup: 240, tbsp: 15, tsp: 5 };
  const grams = unit === 'piece' || unit === 'serving'
    ? amount * (food.servingSize && food.servingSize > 0 ? food.servingSize : 100)
    : amount * (fixed[unit] ?? 1);
  const f = grams / 100;
  return { calories: Math.round(food.calories * f), protein: r1(food.protein * f), carbs: r1(food.carbs * f), fat: r1(food.fat * f) };
}

// Recipe Modal Component
function RecipeModal({ foods, recipes, onClose, onCreateMeal, onCreateRecipe, defaultMealType }: {
  foods: Food[];
  recipes: Recipe[];
  onClose: () => void;
  onCreateMeal: (id: string, servings: number, type: string) => Promise<void>;
  onCreateRecipe: (data: { name: string; description?: string; instructions?: string; servings?: number; prepTime?: number; cookTime?: number; foods: Array<{ foodId: string; amount: number; unit: string }> }) => Promise<void>;
  defaultMealType: string;
}) {
  const [mode, setMode] = useState<'list' | 'create'>('list');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [logType, setLogType] = useState(defaultMealType);
  const [logServings, setLogServings] = useState<Record<string, string>>({});
  const [recipeName, setRecipeName] = useState('');
  const [recipeDesc, setRecipeDesc] = useState('');
  const [recipeInstructions, setRecipeInstructions] = useState('');
  const [recipeServings, setRecipeServings] = useState(1);
  const [recipePrepTime, setRecipePrepTime] = useState(0);
  const [recipeCookTime, setRecipeCookTime] = useState(0);
  const [recipeFoods, setRecipeFoods] = useState<Array<{ food: Food; amount: number; unit: string }>>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFoodSearch, setShowFoodSearch] = useState(false);

  const handleAddFood = (food: Food) => {
    setRecipeFoods(prev => [...prev, { food, amount: 100, unit: 'g' }]);
    setShowFoodSearch(false);
  };

  const handleRemoveFood = (idx: number) => {
    setRecipeFoods(prev => prev.filter((_, i) => i !== idx));
  };

  const handleAmountChange = (idx: number, amount: number) => {
    setRecipeFoods(prev => prev.map((f, i) => i === idx ? { ...f, amount } : f));
  };

  const handleUnitChange = (idx: number, unit: string) => {
    setRecipeFoods(prev => prev.map((f, i) => i === idx ? { ...f, unit } : f));
  };

  const handleLog = async (recipe: Recipe) => {
    const servings = parseFloat(logServings[recipe.id] ?? '1');
    if (!Number.isFinite(servings) || servings <= 0) {
      setError('Servings must be a number greater than 0');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onCreateMeal(recipe.id, servings, logType);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setSaving(false);
    }
  };

  const handleCreate = async () => {
    if (!recipeName || recipeFoods.length === 0) return;
    if (recipeFoods.some(f => !Number.isFinite(f.amount) || f.amount <= 0)) {
      setError('Every ingredient amount must be greater than 0');
      return;
    }
    setSaving(true);
    setError(null);
    try {
    await onCreateRecipe({
      name: recipeName,
      description: recipeDesc,
      instructions: recipeInstructions,
      servings: recipeServings,
      prepTime: recipePrepTime,
      cookTime: recipeCookTime,
      foods: recipeFoods.map(f => ({ foodId: f.food.id, amount: f.amount, unit: f.unit })),
    });
    } catch (e) {
      setError(errMsg(e));
      return;
    } finally {
      setSaving(false);
    }
    setMode('list');
    setRecipeName('');
    setRecipeDesc('');
    setRecipeInstructions('');
    setRecipeServings(1);
    setRecipePrepTime(0);
    setRecipeCookTime(0);
    setRecipeFoods([]);
  };

  const filteredFoods = foods.filter(f => f.name.toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="bg-bg-secondary rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-4 border-b border-border-secondary flex items-center justify-between">
          <h2 className="text-xl font-bold text-text-primary">{mode === 'list' ? 'Recipes' : 'Create Recipe'}</h2>
          <div className="flex items-center gap-2">
            {mode === 'list' && (
              <Button variant="secondary" onClick={() => setMode('create')}>
                <Plus className="w-4 h-4 mr-1" />
                Create
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="w-5 h-5" />
            </Button>
          </div>
        </div>

        {mode === 'list' ? (
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {error && <p className="text-sm text-accent-red" role="alert">{error}</p>}
            {recipes.length > 0 && (
              <div className="flex items-center gap-2 text-sm text-text-secondary">
                <span>Log as</span>
                <select value={logType} onChange={e => setLogType(e.target.value)} className="px-2 py-1 bg-bg-tertiary border border-border-secondary rounded-lg text-text-primary">
                  {MEAL_TYPES.map(t => <option key={t.key} value={t.key}>{t.label}</option>)}
                </select>
              </div>
            )}
            {recipes.length === 0 ? (
              <div className="text-center py-12 text-text-muted">
                <ChefHat className="w-12 h-12 mx-auto mb-4 opacity-30" />
                <p>No recipes yet. Create your first recipe!</p>
              </div>
            ) : (
              recipes.map(recipe => (
                <Card key={recipe.id} variant="hover" className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-text-primary">{recipe.name}</h3>
                      <p className="text-sm text-text-muted mt-1">{recipe.description}</p>
                      <div className="flex flex-wrap gap-3 mt-2 text-xs text-text-secondary">
                        <span>{recipe.servings} serving{recipe.servings !== 1 ? 's' : ''}</span>
                        {recipe.prepTime && <span>{recipe.prepTime}min prep</span>}
                        {recipe.cookTime && <span>{recipe.cookTime}min cook</span>}
                        <span>{recipe.foods.length} ingredients</span>
                      </div>
                    </div>
                    <div className="flex items-end gap-2">
                      <Input
                        label="Servings eaten"
                        type="number"
                        step="0.5"
                        min="0.5"
                        value={logServings[recipe.id] ?? '1'}
                        onChange={e => setLogServings(prev => ({ ...prev, [recipe.id]: e.target.value }))}
                        className="w-24"
                      />
                      <Button variant="primary" onClick={() => handleLog(recipe)} disabled={saving}>
                        <Utensils className="w-4 h-4 mr-1" />
                        Log Meal
                      </Button>
                    </div>
                  </div>
                </Card>
              ))
            )}
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <Input label="Recipe Name" value={recipeName} onChange={e => setRecipeName(e.target.value)} placeholder="e.g., High Protein Overnight Oats" required />
            <Input label="Description" value={recipeDesc} onChange={e => setRecipeDesc(e.target.value)} placeholder="Quick description" />
            <Textarea label="Instructions" value={recipeInstructions} onChange={e => setRecipeInstructions(e.target.value)} placeholder="Step by step instructions" rows={3} />
            <div className="grid grid-cols-3 gap-3">
              <Input label="Servings" type="number" value={recipeServings} onChange={e => setRecipeServings(parseInt(e.target.value) || 1)} min="1" />
              <Input label="Prep Time (min)" type="number" value={recipePrepTime} onChange={e => setRecipePrepTime(parseInt(e.target.value) || 0)} min="0" />
              <Input label="Cook Time (min)" type="number" value={recipeCookTime} onChange={e => setRecipeCookTime(parseInt(e.target.value) || 0)} min="0" />
            </div>

            <div className="border-t border-border-secondary pt-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-text-primary">Ingredients</h3>
                <Button variant="secondary" size="sm" onClick={() => setShowFoodSearch(true)}>
                  <Plus className="w-4 h-4 mr-1" />
                  Add Ingredient
                </Button>
              </div>

              {recipeFoods.length === 0 ? (
                <div className="text-center py-8 text-text-muted">
                  <p>No ingredients added yet</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {recipeFoods.map((item, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="flex flex-wrap items-center gap-3 p-3 bg-bg-tertiary rounded-xl"
                    >
                      <div className="flex-1 min-w-[150px] font-medium text-text-primary truncate">{item.food.name}</div>
                      <div className="flex items-center gap-2">
                        <Button variant="ghost" size="sm" onClick={() => handleAmountChange(idx, Math.max(0.1, item.amount - 1))} className="h-8 w-8">
                          <Minus className="w-4 h-4" />
                        </Button>
                        <Input type="number" step="0.1" min="0.1" value={item.amount} onChange={e => handleAmountChange(idx, parseFloat(e.target.value) || 0)} className="w-20 text-center" />
                        <Button variant="ghost" size="sm" onClick={() => handleAmountChange(idx, item.amount + 1)} className="h-8 w-8">
                          <Plus className="w-4 h-4" />
                        </Button>
                        <select value={item.unit} onChange={e => handleUnitChange(idx, e.target.value)} className="px-2 py-1 bg-bg-primary border border-border-secondary rounded-lg text-sm text-text-primary w-24">
                          {COMMON_UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                        </select>
                        <Button variant="ghost" size="sm" onClick={() => handleRemoveFood(idx)} className="text-text-muted hover:text-accent-red ml-2">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            {error && <p className="text-sm text-accent-red" role="alert">{error}</p>}
            <div className="flex gap-3 pt-4 border-t border-border-secondary">
              <Button variant="secondary" className="flex-1" onClick={() => { setMode('list'); setRecipeName(''); setRecipeDesc(''); setRecipeInstructions(''); setRecipeServings(1); setRecipePrepTime(0); setRecipeCookTime(0); setRecipeFoods([]); }}>Cancel</Button>
              <Button variant="primary" className="flex-1" onClick={handleCreate} disabled={saving || !recipeName || recipeFoods.length === 0}>
                Create Recipe
              </Button>
            </div>
          </div>
        )}

        {/* Food Search in Recipe Modal */}
        <AnimatePresence>
          {showFoodSearch && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60"
              onClick={() => setShowFoodSearch(false)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-bg-secondary rounded-2xl max-w-2xl w-full max-h-[70vh] overflow-hidden flex flex-col"
                onClick={e => e.stopPropagation()}
              >
                <div className="p-4 border-b border-border-secondary flex items-center justify-between">
                  <h3 className="font-bold text-text-primary">Add Ingredient</h3>
                  <Button variant="ghost" size="sm" onClick={() => setShowFoodSearch(false)}><X className="w-5 h-5" /></Button>
                </div>
                <div className="p-4 border-b border-border-secondary">
                  <Input placeholder="Search foods..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="max-w-xs" />
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-2">
                  {filteredFoods.slice(0, 30).map(food => (
                    <Button
                      key={food.id}
                      variant="outline"
                      className="h-auto py-3 text-left justify-start gap-2"
                      onClick={() => handleAddFood(food)}
                    >
                      <div className="flex-1 text-left">
                        <p className="font-medium text-text-primary truncate">{food.name}</p>
                        <p className="text-xs text-text-muted">{food.calories} kcal / 100g • {food.protein}g P</p>
                      </div>
                    </Button>
                  ))}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}

// Targets Modal Component
function TargetsModal({ targets, onClose, onSave }: {
  targets: DailyTargets;
  onClose: () => void;
  onSave: (targets: DailyTargets) => Promise<void>;
}) {
  const [newTargets, setNewTargets] = useState(targets);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await onSave(newTargets);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="bg-bg-secondary rounded-2xl max-w-md w-full overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-4 border-b border-border-secondary flex items-center justify-between">
          <h2 className="text-xl font-bold text-text-primary">Daily Macro Targets</h2>
          <Button variant="ghost" size="sm" onClick={onClose}><X className="w-5 h-5" /></Button>
        </div>
        <div className="p-4 space-y-4">
          <div>
            <label className="text-sm font-medium text-text-secondary">Calories (kcal)</label>
            <Input type="number" value={newTargets.calories} onChange={e => setNewTargets({...newTargets, calories: parseInt(e.target.value) || 0})} className="mt-1" />
          </div>
          <div>
            <label className="text-sm font-medium text-text-secondary">Protein (g)</label>
            <Input type="number" value={newTargets.protein} onChange={e => setNewTargets({...newTargets, protein: parseFloat(e.target.value) || 0})} className="mt-1" />
          </div>
          <div>
            <label className="text-sm font-medium text-text-secondary">Carbs (g)</label>
            <Input type="number" value={newTargets.carbs} onChange={e => setNewTargets({...newTargets, carbs: parseFloat(e.target.value) || 0})} className="mt-1" />
          </div>
          <div>
            <label className="text-sm font-medium text-text-secondary">Fat (g)</label>
            <Input type="number" value={newTargets.fat} onChange={e => setNewTargets({...newTargets, fat: parseFloat(e.target.value) || 0})} className="mt-1" />
          </div>
          <div>
            <label className="text-sm font-medium text-text-secondary">Fiber (g)</label>
            <Input type="number" value={newTargets.fiber} onChange={e => setNewTargets({...newTargets, fiber: parseFloat(e.target.value) || 0})} className="mt-1" />
          </div>
          <p className="text-xs text-text-muted">Saved to your active profile.</p>
          {error && <p className="text-sm text-accent-red" role="alert">{error}</p>}
          <div className="flex gap-3 pt-4">
            <Button variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
            <Button variant="primary" className="flex-1" onClick={save} disabled={saving}>
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Targets'}
            </Button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}