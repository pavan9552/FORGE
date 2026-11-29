'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Utensils, Plus, Calendar, Search, Filter, ChevronDown, Apple, WheatOff, Sandwich, Droplets, Flame, TrendingUp, Clock, Zap,
  X, Edit, Trash2, Copy, Heart, Star, ChefHat, Loader2, ArrowLeft, ArrowRight, BarChart2, Target, ScrollText,
  Minus, Maximize2, RotateCcw, Check, AlertCircle, Info
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { Button } from '@/components/ui';
import { Badge } from '@/components/ui';
import { Input, Textarea } from '@/components/ui';
import { cn, formatDate, calculateMacros } from '@/lib/utils';

const MEAL_TYPES = [
  { key: 'breakfast', label: 'Breakfast', icon: Apple, color: 'orange', order: 1 },
  { key: 'pre_workout', label: 'Pre-Workout', icon: Flame, color: 'red', order: 2 },
  { key: 'post_workout', label: 'Post-Workout', icon: Zap, color: 'blue', order: 3 },
  { key: 'lunch', label: 'Lunch', icon: Sandwich, color: 'green', order: 4 },
  { key: 'snack', label: 'Snack', icon: WheatOff, color: 'orange', order: 5 },
  { key: 'dinner', label: 'Dinner', icon: Utensils, color: 'purple', order: 6 },
];

const COMMON_UNITS = ['g', 'ml', 'oz', 'cup', 'tbsp', 'tsp', 'piece'];

interface FoodItem {
  id: string;
  foodId?: string;
  name: string;
  amount: number;
  unit: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number;
  food?: { calories: number; protein: number; carbs: number; fat: number; fiber?: number };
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
  fiber?: number;
  notes?: string;
  foods: FoodItem[];
}

interface Food {
  id: string;
  name: string;
  brand?: string;
  categoryId?: string;
  category?: { name: string; icon?: string; color?: string };
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number;
  servingSize?: number;
  servingUnit?: string;
  isVerified: boolean;
  isCustom: boolean;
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

interface DailyTargets {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

interface WeeklyData {
  weekStart: string;
  days: Array<{
    date: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
    targets: DailyTargets;
    adherence: number;
  }>;
  averages: DailyTotals;
  targets: DailyTargets;
}

async function fetchJSON<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...options, headers: { 'Content-Type': 'application/json', ...options?.headers } });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export default function NutritionPage() {
  const [currentDate, setCurrentDate] = useState<string>('');
  const [meals, setMeals] = useState<Meal[]>([]);
  const [dailyTotals, setDailyTotals] = useState<DailyTotals>({ calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 });
  const [dailyTargets, setDailyTargets] = useState<DailyTargets>({ calories: 2500, protein: 180, carbs: 250, fat: 85, fiber: 30 });
  const [weeklyData, setWeeklyData] = useState<WeeklyData | null>(null);
  const [foods, setFoods] = useState<Food[]>([]);
  const [favorites, setFavorites] = useState<Food[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [showFoodSearch, setShowFoodSearch] = useState<string | null>(null);
  const [showRecipeModal, setShowRecipeModal] = useState(false);
  const [editingMeal, setEditingMeal] = useState<Meal | null>(null);
  const [newFood, setNewFood] = useState<Partial<Food> & { amount: number; unit: string }>({ amount: 100, unit: 'g' });
  const [isCreatingFood, setIsCreatingFood] = useState(false);
  const [showTargetsModal, setShowTargetsModal] = useState(false);

  // Load all data
  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [mealsRes, totalsRes, weeklyRes, foodsRes, favoritesRes, recipesRes] = await Promise.all([
        fetchJSON<Meal[]>(`/api/meals?date=${currentDate}`),
        fetchJSON<{ totals: DailyTotals; targets: DailyTargets }>(`/api/nutrition/daily?date=${currentDate}`),
        fetchJSON<WeeklyData>(`/api/nutrition/weekly?date=${currentDate}`),
        fetchJSON<Food[]>('/api/foods?limit=200'),
        fetchJSON<Array<{ food: Food }>>('/api/food-favorites'),
        fetchJSON<Recipe[]>('/api/recipes?limit=20'),
      ]);

      setMeals(mealsRes);
      setDailyTotals({
        calories: totalsRes.totals.calories ?? 0,
        protein: totalsRes.totals.protein ?? 0,
        carbs: totalsRes.totals.carbs ?? 0,
        fat: totalsRes.totals.fat ?? 0,
        fiber: totalsRes.totals.fiber ?? 0,
      });
      setDailyTargets({
        calories: totalsRes.targets.calories ?? 2500,
        protein: totalsRes.targets.protein ?? 180,
        carbs: totalsRes.targets.carbs ?? 250,
        fat: totalsRes.targets.fat ?? 85,
        fiber: totalsRes.targets.fiber ?? 30,
      });
      setWeeklyData(weeklyRes);
      setFoods(foodsRes);
      setFavorites(favoritesRes.map(f => f.food));
      setRecipes(recipesRes);
    } catch (e) {
      console.error('Failed to load nutrition data:', e);
    } finally {
      setIsLoading(false);
    }
  }, [currentDate]);

  useEffect(() => {
    setCurrentDate(formatDate(new Date()));
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Calculate meal totals from foods
  const getMealTotals = (foods: FoodItem[]) => {
    return foods.reduce((acc, item) => {
      const multiplier = item.amount / 100;
      let cals = item.calories;
      let prot = item.protein;
      let carb = item.carbs;
      let ft = item.fat;
      let fib = item.fiber ?? 0;

      if (item.food && (cals === 0 || prot === 0 || carb === 0 || ft === 0)) {
        cals = Math.round(item.food.calories * multiplier);
        prot = Math.round(item.food.protein * multiplier * 10) / 10;
        carb = Math.round(item.food.carbs * multiplier * 10) / 10;
        ft = Math.round(item.food.fat * multiplier * 10) / 10;
        fib = item.food.fiber ? Math.round(item.food.fiber * multiplier * 10) / 10 : 0;
      }

      return {
        calories: acc.calories + (cals ?? 0),
        protein: acc.protein + (prot ?? 0),
        carbs: acc.carbs + (carb ?? 0),
        fat: acc.fat + (ft ?? 0),
        fiber: acc.fiber + (fib ?? 0),
      };
    }, { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 });
  };

  // Recalculate meal macros when food amount changes
  const recalcMealMacros = (mealId: string, updatedFoods: FoodItem[]) => {
    const totals = getMealTotals(updatedFoods);
    setMeals(prev => prev.map(m =>
      m.id === mealId ? { ...m, ...totals, foods: updatedFoods } : m
    ));
    // Update daily totals
    const newDaily = meals
      .filter(m => m.id !== mealId)
      .reduce((acc, m) => ({
        calories: acc.calories + m.calories,
        protein: acc.protein + m.protein,
        carbs: acc.carbs + m.carbs,
        fat: acc.fat + m.fat,
        fiber: acc.fiber + (m.fiber ?? 0),
      }), totals);
    setDailyTotals(newDaily);
  };

  // Handle food amount change
  const handleAmountChange = (mealId: string, foodIndex: number, newAmount: number) => {
    const meal = meals.find(m => m.id === mealId);
    if (!meal) return;
    const updatedFoods = [...meal.foods];
    updatedFoods[foodIndex] = { ...updatedFoods[foodIndex], amount: newAmount };
    recalcMealMacros(mealId, updatedFoods);
  };

  // Handle unit change
  const handleUnitChange = (mealId: string, foodIndex: number, newUnit: string) => {
    const meal = meals.find(m => m.id === mealId);
    if (!meal) return;
    const updatedFoods = [...meal.foods];
    updatedFoods[foodIndex] = { ...updatedFoods[foodIndex], unit: newUnit };
    recalcMealMacros(mealId, updatedFoods);
  };

  // Add food to meal
  const handleAddFoodToMeal = async (mealId: string, food: Food, amount: number = 100, unit: string = 'g') => {
    const multiplier = amount / 100;
    const newFoodItem: FoodItem = {
      id: `temp-${Date.now()}`,
      foodId: food.id,
      name: food.name,
      amount,
      unit,
      calories: Math.round(food.calories * multiplier),
      protein: Math.round(food.protein * multiplier * 10) / 10,
      carbs: Math.round(food.carbs * multiplier * 10) / 10,
      fat: Math.round(food.fat * multiplier * 10) / 10,
      fiber: food.fiber ? Math.round(food.fiber * multiplier * 10) / 10 : undefined,
      food,
    };

    const meal = meals.find(m => m.id === mealId);
    if (!meal) return;
    const updatedFoods = [...meal.foods, newFoodItem];
    recalcMealMacros(mealId, updatedFoods);
    setShowFoodSearch(null);
    setSearchQuery('');
  };

  // Remove food from meal
  const handleRemoveFood = (mealId: string, foodIndex: number) => {
    const meal = meals.find(m => m.id === mealId);
    if (!meal) return;
    const updatedFoods = meal.foods.filter((_, i) => i !== foodIndex);
    recalcMealMacros(mealId, updatedFoods);
  };

  // Create new meal
  const handleCreateMeal = async (type: string) => {
    const meal = await fetchJSON<Meal>('/api/meals', {
      method: 'POST',
      body: JSON.stringify({
        name: '',
        type,
        date: currentDate,
        calories: 0,
        protein: 0,
        carbs: 0,
        fat: 0,
        fiber: 0,
        foods: [],
      }),
    });
    setMeals(prev => [...prev, meal]);
    setEditingMeal(meal);
  };

  // Update meal
  const handleUpdateMeal = async (meal: Meal) => {
    await fetchJSON(`/api/meals/${meal.id}`, {
      method: 'PUT',
      body: JSON.stringify({ ...meal, foods: meal.foods }),
    });
    setEditingMeal(null);
  };

  // Delete meal
  const handleDeleteMeal = async (mealId: string) => {
    await fetchJSON(`/api/meals/${mealId}`, { method: 'DELETE' });
    setMeals(prev => prev.filter(m => m.id !== mealId));
    loadData();
  };

  // Duplicate meal
  const handleDuplicateMeal = async (mealId: string) => {
    const newMeal = await fetchJSON<Meal>(`/api/meals/${mealId}/duplicate`, {
      method: 'POST',
      body: JSON.stringify({ date: currentDate }),
    });
    setMeals(prev => [...prev, newMeal]);
    loadData();
  };

  // Copy meals from previous day
  const handleCopyFromPreviousDay = async () => {
    const prevDate = new Date(currentDate);
    prevDate.setDate(prevDate.getDate() - 1);
    const prevDateStr = formatDate(prevDate);

    const copied = await fetchJSON<Meal[]>('/api/meals/copy', {
      method: 'POST',
      body: JSON.stringify({ sourceDate: prevDateStr, targetDate: currentDate }),
    });
    setMeals(prev => [...prev, ...copied]);
    loadData();
  };

  // Create meal from recipe
  const handleCreateMealFromRecipe = async (recipeId: string, servings: number = 1) => {
    const meal = await fetchJSON<Meal>(`/api/recipes/${recipeId}/create-meal`, {
      method: 'POST',
      body: JSON.stringify({ date: currentDate, servings }),
    });
    setMeals(prev => [...prev, meal]);
    loadData();
    setShowRecipeModal(false);
  };

  // Toggle favorite
  const handleToggleFavorite = async (food: Food) => {
    const isFav = favorites.some(f => f.id === food.id);
    if (isFav) {
      await fetchJSON(`/api/food-favorites/${food.id}`, { method: 'DELETE' });
      setFavorites(prev => prev.filter(f => f.id !== food.id));
    } else {
      await fetchJSON('/api/food-favorites', {
        method: 'POST',
        body: JSON.stringify({ foodId: food.id }),
      });
      setFavorites(prev => [...prev, food]);
    }
  };

  // Create custom food
  const handleCreateFood = async () => {
    if (!newFood.name) return;
    setIsCreatingFood(true);
    try {
      const food = await fetchJSON<Food>('/api/foods', {
        method: 'POST',
        body: JSON.stringify({
          ...newFood,
          isCustom: true,
          userId: 'default-user',
        }),
      });
      setFoods(prev => [food, ...prev]);
      setNewFood({ amount: 100, unit: 'g' });
      setShowFoodSearch(null);
    } finally {
      setIsCreatingFood(false);
    }
  };

  // Create recipe
  const handleCreateRecipe = async (recipeData: { name: string; description?: string; instructions?: string; servings?: number; prepTime?: number; cookTime?: number; foods: Array<{ foodId: string; amount: number; unit: string }>; imageUrl?: string; isPublic?: boolean }) => {
    const recipe = await fetchJSON<Recipe>('/api/recipes', {
      method: 'POST',
      body: JSON.stringify(recipeData),
    });
    setRecipes(prev => [recipe, ...prev]);
    setShowRecipeModal(false);
  };

  // Filter foods for search
  const filteredFoods = foods.filter(f => {
    const matchesSearch = f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.brand?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = !selectedCategory || f.categoryId === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const categoryMap = new Map<string, { name: string; icon?: string; color?: string } | undefined>();
  foods.forEach(f => {
    if (f.categoryId && f.category) {
      categoryMap.set(f.categoryId, f.category);
    }
  });
  const categories = Array.from(categoryMap.values()).filter((c): c is { name: string; icon?: string; color?: string } => !!c);

  // Navigation handlers
  const goToPreviousDay = () => {
    const d = new Date(currentDate);
    d.setDate(d.getDate() - 1);
    setCurrentDate(formatDate(d));
  };

  const goToNextDay = () => {
    const d = new Date(currentDate);
    d.setDate(d.getDate() + 1);
    setCurrentDate(formatDate(d));
  };

  const goToToday = () => {
    setCurrentDate(formatDate(new Date()));
  };

  // Sort meals by meal type order
  const sortedMeals = [...meals].sort((a, b) => {
    const aOrder = MEAL_TYPES.find(m => m.key === a.type)?.order ?? 99;
    const bOrder = MEAL_TYPES.find(m => m.key === b.type)?.order ?? 99;
    return aOrder - bOrder;
  });

  if (isLoading) {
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
          <Button variant="ghost" size="lg" onClick={goToPreviousDay}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <Button variant="ghost" size="lg" onClick={goToToday} className="px-4">
            <Calendar className="w-5 h-5 mr-2" />
            <span className="font-medium">{currentDate}</span>
          </Button>
          <Button variant="ghost" size="lg" onClick={goToNextDay}>
            <ArrowRight className="w-5 h-5" />
          </Button>
          <Button variant="secondary" size="lg" onClick={() => setShowTargetsModal(true)}>
            <Target className="w-5 h-5 mr-2" />
            Targets
          </Button>
          <Button variant="primary" size="lg" onClick={() => setShowRecipeModal(true)}>
            <Plus className="w-5 h-5 mr-2" />
            Log Meal
          </Button>
        </div>
      </motion.div>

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
        ].map((macro, index) => (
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
                    animate={{ width: `${Math.min((macro.current / macro.target) * 100, 100)}%` }}
                    transition={{ duration: 1, delay: 0.3, ease: 'easeOut' }}
                    className="h-full rounded-full"
                    style={{ backgroundColor: `var(--color-accent-${macro.color})` }}
                  />
                </div>
                <p className="mt-2 text-sm font-medium text-text-secondary">
                  {Math.min(Math.round((macro.current / macro.target) * 100), 100)}% complete
                </p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      {/* Weekly Analytics Preview */}
      {weeklyData && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15 }}
        >
          <Card variant="hover">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-bg-tertiary flex items-center justify-center">
                    <BarChart2 className="w-5 h-5 text-text-muted" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-text-primary">Weekly Overview</h3>
                    <p className="text-sm text-text-muted">{weeklyData.weekStart} - 7 day average</p>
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
                {weeklyData.days.map((day, i) => (
                  <motion.div
                    key={day.date}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.2 + i * 0.05 }}
                    className="text-center p-3 bg-bg-tertiary rounded-xl"
                  >
                    <p className="text-xs font-medium text-text-secondary">{new Date(day.date).toLocaleDateString('en-US', { weekday: 'short' })}</p>
                    <p className="text-xs text-text-muted mt-1">{day.date.split('-')[2]}</p>
                    <div className="mt-2 h-20 relative">
                      <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-8 bg-accent-orange rounded-t" style={{ height: `${Math.min((day.calories / day.targets.calories) * 100, 100)}%` }} />
                    </div>
                    <p className="text-xs font-bold text-text-primary mt-1">{Math.round(day.adherence)}%</p>
                  </motion.div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Meals Timeline */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="space-y-4"
      >
        {MEAL_TYPES.map((mealType, typeIndex) => {
          const meal = sortedMeals.find(m => m.type === mealType.key);
          const Icon = mealType.icon;
          const isEditing = editingMeal?.id === meal?.id;

          return (
            <motion.div key={mealType.key} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.2 + typeIndex * 0.05 }}>
              <Card variant="hover" className={cn(isEditing && 'ring-2 ring-accent-blue')}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="w-10 h-10 rounded-xl flex-shrink-0 flex items-center justify-center" style={{ backgroundColor: `var(--color-accent-${mealType.color}-bg)` }}>
                        <Icon className="w-5 h-5" style={{ color: `var(--color-accent-${mealType.color})` }} />
                      </div>
                      <div className="min-w-0">
                        {isEditing ? (
                          <Input
                            value={meal?.name || ''}
                            onChange={(e) => setEditingMeal(prev => prev ? { ...prev, name: e.target.value } : null)}
                            placeholder="Meal name"
                            className="w-48"
                          />
                        ) : (
                          <h3 className="text-lg font-bold text-text-primary truncate">{meal?.name || mealType.label}</h3>
                        )}
                        {meal && !isEditing ? (
                          <p className="text-sm text-text-secondary">
                            {meal.foods.length} item{meal.foods.length !== 1 ? 's' : ''} • {meal.calories} kcal • {meal.protein}g P
                          </p>
                        ) : (
                          <p className="text-sm text-text-muted">Click to add foods</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {meal ? (
                        <>
                          {!isEditing && (
                            <>
                              <Button variant="ghost" size="sm" onClick={() => setEditingMeal(meal)}>
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button variant="ghost" size="sm" onClick={() => handleDuplicateMeal(meal.id)}>
                                <Copy className="w-4 h-4" />
                              </Button>
                              <Button variant="ghost" size="sm" onClick={() => handleDeleteMeal(meal.id)} className="text-accent-red hover:text-accent-red/80">
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </>
                          )}
                          {isEditing && (
                            <>
                              <Button variant="primary" size="sm" onClick={() => handleUpdateMeal(meal!)}>
                                <Check className="w-4 h-4 mr-1" />
                                Save
                              </Button>
                              <Button variant="ghost" size="sm" onClick={() => setEditingMeal(null)}>
                                <X className="w-4 h-4 mr-1" />
                                Cancel
                              </Button>
                            </>
                          )}
                          {!meal && (
                            <Button variant="secondary" size="sm" onClick={() => handleCreateMeal(mealType.key)}>
                              <Plus className="w-4 h-4 mr-1" />
                              Add
                            </Button>
                          )}
                          {meal && !isEditing && (
                            <Button variant="secondary" size="sm" onClick={() => setShowFoodSearch(meal.id)}>
                              <Plus className="w-4 h-4 mr-1" />
                              Add Food
                            </Button>
                          )}
                        </>
                      ) : (
                        <Button variant="secondary" size="sm" onClick={() => handleCreateMeal(mealType.key)}>
                          <Plus className="w-4 h-4 mr-1" />
                          Add
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>

                {meal && (
                  <CardContent className={cn(isEditing ? 'pt-0' : '')}>
                    {isEditing ? (
                      <div className="space-y-3">
                        {meal.foods.map((foodItem, idx) => (
                          <motion.div
                            key={foodItem.id}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: idx * 0.05 }}
                            className="flex flex-wrap items-center gap-3 p-3 bg-bg-tertiary rounded-xl"
                          >
                            <div className="flex-1 min-w-[150px] font-medium text-text-primary truncate">{foodItem.name}</div>
                            <div className="flex items-center gap-2">
                              <Button variant="ghost" size="sm" onClick={() => handleAmountChange(meal.id, idx, Math.max(0.1, foodItem.amount - 1))} className="h-8 w-8">
                                <Minus className="w-4 h-4" />
                              </Button>
                              <Input
                                type="number"
                                step="0.1"
                                min="0.1"
                                value={foodItem.amount}
                                onChange={(e) => handleAmountChange(meal.id, idx, parseFloat(e.target.value) || 0)}
                                className="w-20 text-center"
                              />
                              <Button variant="ghost" size="sm" onClick={() => handleAmountChange(meal.id, idx, foodItem.amount + 1)} className="h-8 w-8">
                                <Plus className="w-4 h-4" />
                              </Button>
                              <select
                                value={foodItem.unit}
                                onChange={(e) => handleUnitChange(meal.id, idx, e.target.value)}
                                className="px-2 py-1 bg-bg-primary border border-border-secondary rounded-lg text-sm text-text-primary w-28"
                              >
                                {COMMON_UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                              </select>
                              <div className="text-sm text-text-secondary w-24 text-right">{foodItem.calories} kcal</div>
                              <div className="text-sm text-accent-green w-20 text-right">{foodItem.protein}g P</div>
                              <Button variant="ghost" size="sm" onClick={() => handleRemoveFood(meal.id, idx)} className="text-text-muted hover:text-accent-red ml-2">
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </motion.div>
                        ))}
                        {meal.foods.length === 0 && (
                          <div className="text-center py-8 text-text-muted">
                            <p>No foods added yet</p>
                            <Button variant="secondary" className="mt-2" onClick={() => setShowFoodSearch(meal.id)}>
                              <Plus className="w-4 h-4 mr-1" />
                              Add First Food
                            </Button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <>
                        {meal.foods.length > 0 && (
                          <div className="grid grid-cols-4 gap-3 mb-4">
                            <div className="p-3 bg-bg-tertiary rounded-xl">
                              <p className="text-xl font-bold text-accent-orange">{meal.calories}</p>
                              <p className="text-xs text-text-muted">Calories</p>
                            </div>
                            <div className="p-3 bg-bg-tertiary rounded-xl">
                              <p className="text-xl font-bold text-accent-green">{meal.protein}g</p>
                              <p className="text-xs text-text-muted">Protein</p>
                            </div>
                            <div className="p-3 bg-bg-tertiary rounded-xl">
                              <p className="text-xl font-bold text-accent-blue">{meal.carbs}g</p>
                              <p className="text-xs text-text-muted">Carbs</p>
                            </div>
                            <div className="p-3 bg-bg-tertiary rounded-xl">
                              <p className="text-xl font-bold text-accent-red">{meal.fat}g</p>
                              <p className="text-xs text-text-muted">Fat</p>
                            </div>
                          </div>
                        )}
                        <div className="flex flex-wrap gap-2">
                          {meal.foods.map((foodItem, idx) => (
                            <motion.div
                              key={foodItem.id}
                              initial={{ opacity: 0, scale: 0.9 }}
                              animate={{ opacity: 1, scale: 1 }}
                              transition={{ delay: idx * 0.05 }}
                              className="flex items-center gap-2 px-3 py-2 bg-bg-tertiary rounded-lg text-sm"
                            >
                              <span className="font-medium text-text-primary">{foodItem.name}</span>
                              <span className="text-text-secondary">{foodItem.amount}{foodItem.unit}</span>
                              <span className="text-accent-orange">{foodItem.calories} kcal</span>
                              <span className="text-accent-green">{foodItem.protein}g P</span>
                            </motion.div>
                          ))}
                        </div>
                      </>
                    )}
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
          <Button variant="outline" onClick={handleCopyFromPreviousDay} className="h-auto py-3 flex flex-col items-center gap-1">
            <RotateCcw className="w-5 h-5" />
            <span className="text-sm">Copy Yesterday</span>
          </Button>
          <Button variant="outline" onClick={() => setShowFoodSearch('new')} className="h-auto py-3 flex flex-col items-center gap-1">
            <Search className="w-5 h-5" />
            <span className="text-sm">Search Foods</span>
          </Button>
          <Button variant="outline" onClick={() => setShowRecipeModal(true)} className="h-auto py-3 flex flex-col items-center gap-1">
            <ChefHat className="w-5 h-5" />
            <span className="text-sm">Create Recipe</span>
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
            onClick={() => setShowFoodSearch(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-bg-secondary rounded-2xl max-w-3xl w-full max-h-[80vh] overflow-hidden flex flex-col"
              onClick={e => e.stopPropagation()}
            >
              <div className="p-4 border-b border-border-secondary flex items-center justify-between">
                <h2 className="text-xl font-bold text-text-primary">Search Foods</h2>
                <Button variant="ghost" size="sm" onClick={() => setShowFoodSearch(null)}>
                  <X className="w-5 h-5" />
                </Button>
              </div>
              <div className="p-4 border-b border-border-secondary flex flex-wrap gap-3">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
                  <Input
                    placeholder="Search foods..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <select
                  value={selectedCategory || ''}
                  onChange={(e) => setSelectedCategory(e.target.value || null)}
                  className="px-3 py-2 bg-bg-tertiary border border-border-secondary rounded-lg text-sm text-text-primary min-w-[150px]"
                >
                  <option value="">All Categories</option>
                  {categories.map(c => <option key={c?.name} value={c?.name}>{c?.icon} {c?.name}</option>)}
                </select>
                <Button variant="secondary" onClick={() => setIsCreatingFood(true)} className="ml-auto">
                  <Plus className="w-4 h-4 mr-1" />
                  Custom Food
                </Button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-2">
                {favorites.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-text-secondary mb-2 flex items-center gap-2">
                      <Star className="w-4 h-4 text-accent-orange" /> Favorites
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                      {favorites.map(food => (
                        <Button
                          key={food.id}
                          variant="outline"
                          className="h-auto py-3 text-left justify-start gap-2"
                          onClick={() => handleAddFoodToMeal(showFoodSearch!, food)}
                        >
                          <Heart className="w-4 h-4 text-accent-red" />
                          <div className="flex-1 text-left">
                            <p className="font-medium text-text-primary truncate">{food.name}</p>
                            <p className="text-xs text-text-muted">{food.calories} kcal / 100g • {food.protein}g P</p>
                          </div>
                        </Button>
                      ))}
                    </div>
                  </div>
                )}
                <div>
                  <h3 className="text-sm font-semibold text-text-secondary mb-2">All Foods</h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                    {filteredFoods.slice(0, 50).map(food => (
                      <Button
                        key={food.id}
                        variant="outline"
                        className="h-auto py-3 text-left justify-start gap-2"
                        onClick={() => handleAddFoodToMeal(showFoodSearch!, food)}
                      >
                        {favorites.some(f => f.id === food.id) && <Heart className="w-4 h-4 text-accent-red" />}
                        <div className="flex-1 text-left">
                          <p className="font-medium text-text-primary truncate">{food.name}</p>
                          <p className="text-xs text-text-muted">{food.calories} kcal / 100g • {food.protein}g P</p>
                        </div>
                        <Button variant="ghost" size="sm" className="p-1" onClick={(e) => { e.stopPropagation(); handleToggleFavorite(food); }}>
                          {favorites.some(f => f.id === food.id) ? <Heart className="w-4 h-4 text-accent-red fill-current" /> : <Heart className="w-4 h-4" />}
                        </Button>
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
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
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60"
            onClick={() => { setIsCreatingFood(false); setNewFood({ amount: 100, unit: 'g' }); }}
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
                <Button variant="ghost" size="sm" onClick={() => { setIsCreatingFood(false); setNewFood({ amount: 100, unit: 'g' }); }}>
                  <X className="w-5 h-5" />
                </Button>
              </div>
              <div className="p-4 space-y-4">
                <Input label="Food Name" value={newFood.name || ''} onChange={(e) => setNewFood({...newFood, name: e.target.value})} placeholder="e.g., Homemade Protein Bar" required />
                <Input label="Brand (optional)" value={newFood.brand || ''} onChange={(e) => setNewFood({...newFood, brand: e.target.value})} placeholder="Generic" />
                <select value={newFood.categoryId || ''} onChange={(e) => setNewFood({...newFood, categoryId: e.target.value})} className="w-full px-3 py-2 bg-bg-tertiary border border-border-secondary rounded-lg text-text-primary">
                  <option value="">Select Category</option>
                  {categories.map(c => <option key={c?.name} value={c?.name}>{c?.icon} {c?.name}</option>)}
                </select>
                <div className="grid grid-cols-2 gap-3">
                  <Input label="Calories (per 100g)" type="number" value={newFood.calories || ''} onChange={(e) => setNewFood({...newFood, calories: parseFloat(e.target.value) || 0})} placeholder="250" required />
                  <Input label="Protein (g per 100g)" type="number" step="0.1" value={newFood.protein || ''} onChange={(e) => setNewFood({...newFood, protein: parseFloat(e.target.value) || 0})} placeholder="20" required />
                  <Input label="Carbs (g per 100g)" type="number" step="0.1" value={newFood.carbs || ''} onChange={(e) => setNewFood({...newFood, carbs: parseFloat(e.target.value) || 0})} placeholder="25" required />
                  <Input label="Fat (g per 100g)" type="number" step="0.1" value={newFood.fat || ''} onChange={(e) => setNewFood({...newFood, fat: parseFloat(e.target.value) || 0})} placeholder="8" required />
                  <Input label="Fiber (g per 100g)" type="number" step="0.1" value={newFood.fiber || ''} onChange={(e) => setNewFood({...newFood, fiber: parseFloat(e.target.value) || 0})} placeholder="3" />
                  <Input label="Default Serving Size" type="number" value={newFood.servingSize || ''} onChange={(e) => setNewFood({...newFood, servingSize: parseFloat(e.target.value) || 0})} placeholder="100" />
                </div>
                <select value={newFood.servingUnit || 'g'} onChange={(e) => setNewFood({...newFood, servingUnit: e.target.value})} className="w-full px-3 py-2 bg-bg-tertiary border border-border-secondary rounded-lg text-text-primary">
                  <option value="g">g</option>
                  <option value="ml">ml</option>
                  <option value="piece">piece</option>
                </select>
                <div className="flex gap-3 pt-4">
                  <Button variant="secondary" className="flex-1" onClick={() => { setIsCreatingFood(false); setNewFood({ amount: 100, unit: 'g' }); }}>Cancel</Button>
                  <Button variant="primary" className="flex-1" onClick={handleCreateFood} disabled={!newFood.name || isCreatingFood}>
                    {isCreatingFood ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create'}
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
            currentDate={currentDate}
          />
        )}
      </AnimatePresence>

      {/* Targets Modal */}
      <AnimatePresence>
        {showTargetsModal && (
          <TargetsModal
            targets={dailyTargets}
            onClose={() => setShowTargetsModal(false)}
            onSave={async (newTargets: DailyTargets) => {
              await fetchJSON('/api/settings', {
                method: 'PUT',
                body: JSON.stringify(newTargets),
              });
              setDailyTargets(newTargets);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// Recipe Modal Component
function RecipeModal({ foods, recipes, onClose, onCreateMeal, onCreateRecipe, currentDate }: {
  foods: Food[];
  recipes: Recipe[];
  onClose: () => void;
  onCreateMeal: (id: string, servings: number) => void;
  onCreateRecipe: (data: any) => void;
  currentDate: string;
}) {
  const [mode, setMode] = useState<'list' | 'create'>('list');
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

  const handleCreate = async () => {
    if (!recipeName || recipeFoods.length === 0) return;
    await onCreateRecipe({
      name: recipeName,
      description: recipeDesc,
      instructions: recipeInstructions,
      servings: recipeServings,
      prepTime: recipePrepTime,
      cookTime: recipeCookTime,
      foods: recipeFoods.map(f => ({ foodId: f.food.id, amount: f.amount, unit: f.unit })),
    });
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
                    <Button variant="primary" onClick={() => onCreateMeal(recipe.id, recipe.servings)}>
                      <Utensils className="w-4 h-4 mr-1" />
                      Log Meal
                    </Button>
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

            <div className="flex gap-3 pt-4 border-t border-border-secondary">
              <Button variant="secondary" className="flex-1" onClick={() => { setMode('list'); setRecipeName(''); setRecipeDesc(''); setRecipeInstructions(''); setRecipeServings(1); setRecipePrepTime(0); setRecipeCookTime(0); setRecipeFoods([]); }}>Cancel</Button>
              <Button variant="primary" className="flex-1" onClick={handleCreate} disabled={!recipeName || recipeFoods.length === 0}>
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
  onSave: (targets: DailyTargets) => void;
}) {
  const [newTargets, setNewTargets] = useState(targets);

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
          <div className="flex gap-3 pt-4">
            <Button variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>
            <Button variant="primary" className="flex-1" onClick={() => onSave(newTargets)}>Save Targets</Button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}