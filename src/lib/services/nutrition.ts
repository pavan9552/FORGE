import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';
import { addDays, endOfLocalDay, isDateKey, parseDateKey, startOfLocalDay, toDateKey } from '@/lib/dates';

// ---------------------------------------------------------------------------
// Units & macro math
// ---------------------------------------------------------------------------

/**
 * Food rows store macros per 100 g (or per 100 ml for liquids). `servingSize`
 * is the weight in grams of one serving/piece (servingUnit says whether that
 * serving is measured in g, ml or as a piece).
 *
 * Every amount is converted to grams before scaling:
 *  - g:      1:1
 *  - ml:     1:1 — this ASSUMES a density of 1 g/ml (water). Fine for milk,
 *            juices, etc.; inaccurate for oils/syrups. No per-food density is stored.
 *  - oz:     28.3495 g
 *  - cup / tbsp / tsp: volume → ml (240 / 15 / 5) → grams, same density-1 assumption.
 *  - piece / serving: one food serving = food.servingSize grams (100 g if unset).
 */
export const MEAL_UNITS = ['g', 'ml', 'oz', 'cup', 'tbsp', 'tsp', 'piece', 'serving'] as const;
export type MealUnit = (typeof MEAL_UNITS)[number];

export const NUTRITION_MEAL_TYPES = ['breakfast', 'pre_workout', 'post_workout', 'lunch', 'snack', 'dinner'] as const;

const FIXED_GRAMS: Record<string, number> = {
  g: 1,
  ml: 1, // assumes density 1 g/ml
  oz: 28.3495,
  cup: 240, // 240 ml, density 1
  tbsp: 15,
  tsp: 5,
};

export function isMealUnit(u: unknown): u is MealUnit {
  return typeof u === 'string' && (MEAL_UNITS as readonly string[]).includes(u);
}

export function isMealType(t: unknown): t is string {
  return typeof t === 'string' && (NUTRITION_MEAL_TYPES as readonly string[]).includes(t);
}

/** Convert an amount in `unit` to grams. `servingSize` is grams per piece/serving. */
export function toGrams(amount: number, unit: string, servingSize?: number | null): number {
  if (unit === 'piece' || unit === 'serving') {
    return amount * (servingSize && servingSize > 0 ? servingSize : 100);
  }
  return amount * (FIXED_GRAMS[unit] ?? 1);
}

export interface Macros {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

const r1 = (n: number) => Math.round(n * 10) / 10;

export const ZERO_MACROS: Macros = { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };

/** Macros for `amount unit` of a Food whose macros are per 100 g. */
export function computeFoodMacros(
  food: { calories: number; protein: number; carbs: number; fat: number; fiber?: number | null; servingSize?: number | null },
  amount: number,
  unit: string,
): Macros {
  const factor = toGrams(amount, unit, food.servingSize) / 100;
  return {
    calories: Math.round(food.calories * factor),
    protein: r1(food.protein * factor),
    carbs: r1(food.carbs * factor),
    fat: r1(food.fat * factor),
    fiber: r1((food.fiber ?? 0) * factor),
  };
}

export function sumMacros(items: Array<{ calories: number; protein: number; carbs: number; fat: number; fiber?: number | null }>): Macros {
  const t = items.reduce<Macros>(
    (acc, m) => ({
      calories: acc.calories + (m.calories ?? 0),
      protein: acc.protein + (m.protein ?? 0),
      carbs: acc.carbs + (m.carbs ?? 0),
      fat: acc.fat + (m.fat ?? 0),
      fiber: acc.fiber + (m.fiber ?? 0),
    }),
    { ...ZERO_MACROS },
  );
  return { calories: Math.round(t.calories), protein: r1(t.protein), carbs: r1(t.carbs), fat: r1(t.fat), fiber: r1(t.fiber) };
}

/** Finite, >= 0 number check. */
export function isNonNegNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0;
}

/** Foods visible to a profile: built-ins (profileId null) + the profile's own custom foods. */
export function visibleFoodWhere(profileId: string): Prisma.FoodWhereInput {
  return { OR: [{ profileId: null }, { profileId }] };
}

const MEAL_INCLUDE = { foods: { include: { food: true } } } satisfies Prisma.MealInclude;

type DayTotals = Macros & { mealCount: number };
type RangeDayTotals = Macros & { date: Date; mealCount: number };

/**
 * getDailyTotals(profileId, date)       -> one object summing all meals on that local day.
 * getDailyTotals(profileId, start, end) -> one entry per local day (that has meals) in
 *                                         [start, end], `date` = local midnight of that day.
 */
async function getDailyTotals(profileId: string, date: Date): Promise<DayTotals>;
async function getDailyTotals(profileId: string, startDate: Date, endDate: Date): Promise<RangeDayTotals[]>;
async function getDailyTotals(profileId: string, startDate: Date, endDate?: Date): Promise<DayTotals | RangeDayTotals[]> {
  const from = startOfLocalDay(startDate);
  const to = endOfLocalDay(endDate ?? startDate);
  const meals = await prisma.meal.findMany({
    where: { profileId, date: { gte: from, lte: to } },
    select: { date: true, calories: true, protein: true, carbs: true, fat: true, fiber: true },
  });
  if (!endDate) return { ...sumMacros(meals), mealCount: meals.length };

  const byDay = new Map<string, typeof meals>();
  for (const m of meals) {
    const key = toDateKey(m.date);
    byDay.set(key, [...(byDay.get(key) ?? []), m]);
  }
  return Array.from(byDay.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, list]) => ({ date: startOfLocalDay(list[0].date), ...sumMacros(list), mealCount: list.length }));
}

export const DEFAULT_TARGETS: Macros = { calories: 2500, protein: 180, carbs: 250, fat: 85, fiber: 30 };

export const nutritionService = {
  // ---------------------------------------------------------------------------
  // Meals
  // ---------------------------------------------------------------------------
  async getMeals(profileId: string, options?: {
    date?: Date;
    startDate?: Date;
    endDate?: Date;
    type?: string;
    take?: number;
    skip?: number;
  }) {
    const where: Prisma.MealWhereInput = { profileId };
    if (options?.date) {
      where.date = { gte: startOfLocalDay(options.date), lte: endOfLocalDay(options.date) };
    } else if (options?.startDate || options?.endDate) {
      where.date = {
        ...(options.startDate ? { gte: options.startDate } : {}),
        ...(options.endDate ? { lte: options.endDate } : {}),
      };
    }
    if (options?.type) where.type = options.type;

    return prisma.meal.findMany({
      where,
      take: options?.take,
      skip: options?.skip,
      orderBy: [{ date: 'asc' }, { createdAt: 'asc' }],
      include: MEAL_INCLUDE,
    });
  },

  async getMealsByDate(profileId: string, date: Date) {
    return prisma.meal.findMany({
      where: { profileId, date: { gte: startOfLocalDay(date), lte: endOfLocalDay(date) } },
      orderBy: [{ date: 'asc' }, { createdAt: 'asc' }],
      include: MEAL_INCLUDE,
    });
  },

  async getMealById(id: string) {
    return prisma.meal.findUnique({ where: { id }, include: MEAL_INCLUDE });
  },

  /** Returns the meal only if it belongs to the profile. */
  async getOwnedMeal(profileId: string, id: string) {
    const meal = await this.getMealById(id);
    return meal && meal.profileId === profileId ? meal : null;
  },

  async deleteMeal(id: string) {
    return prisma.meal.delete({ where: { id } });
  },

  /** Recompute a meal's totals from its MealFood rows and persist them. */
  async recalcMealTotals(mealId: string) {
    const foods = await prisma.mealFood.findMany({ where: { mealId } });
    const totals = sumMacros(foods);
    return prisma.meal.update({
      where: { id: mealId },
      data: totals,
      include: MEAL_INCLUDE,
    });
  },

  /**
   * Build a MealFood row from a Food in the DB. Throws a 'Food not found' error
   * if the food doesn't exist or isn't visible to the profile.
   */
  async buildMealFoodFromFood(profileId: string, foodId: string, amount: number, unit: string) {
    const food = await prisma.food.findFirst({ where: { id: foodId, ...visibleFoodWhere(profileId) } });
    if (!food) throw new NutritionError('Food not found', 404);
    const macros = computeFoodMacros(food, amount, unit);
    return { foodId: food.id, name: food.name, amount, unit, ...macros };
  },

  async addFoodToMeal(profileId: string, mealId: string, input: { foodId: string; amount: number; unit: string }) {
    const row = await this.buildMealFoodFromFood(profileId, input.foodId, input.amount, input.unit);
    await prisma.mealFood.create({ data: { ...row, mealId } });
    return this.recalcMealTotals(mealId);
  },

  /**
   * Update amount/unit of a MealFood and recompute its macros. Linked foods use
   * the Food's per-100g values; legacy rows without a food link are scaled
   * proportionally from their stored macros (by grams).
   */
  async updateMealFood(mealId: string, mealFoodId: string, input: { amount?: number; unit?: string }) {
    const item = await prisma.mealFood.findUnique({ where: { id: mealFoodId }, include: { food: true } });
    if (!item || item.mealId !== mealId) throw new NutritionError('Meal item not found', 404);
    const amount = input.amount ?? item.amount;
    const unit = input.unit ?? item.unit;

    let macros: Macros;
    if (item.food) {
      macros = computeFoodMacros(item.food, amount, unit);
    } else {
      const oldGrams = toGrams(item.amount, item.unit, null);
      const newGrams = toGrams(amount, unit, null);
      const ratio = oldGrams > 0 ? newGrams / oldGrams : 0;
      macros = {
        calories: Math.round(item.calories * ratio),
        protein: r1(item.protein * ratio),
        carbs: r1(item.carbs * ratio),
        fat: r1(item.fat * ratio),
        fiber: r1((item.fiber ?? 0) * ratio),
      };
    }
    await prisma.mealFood.update({ where: { id: mealFoodId }, data: { amount, unit, ...macros } });
    return this.recalcMealTotals(mealId);
  },

  async removeMealFood(mealId: string, mealFoodId: string) {
    const item = await prisma.mealFood.findUnique({ where: { id: mealFoodId } });
    if (!item || item.mealId !== mealId) throw new NutritionError('Meal item not found', 404);
    await prisma.mealFood.delete({ where: { id: mealFoodId } });
    return this.recalcMealTotals(mealId);
  },

  /**
   * Log a food to the most recent meal of `type` on `date`, creating the meal
   * if none exists (used by "Search Foods" and the scanner).
   */
  async logFood(profileId: string, input: { date: Date; type: string; foodId: string; amount: number; unit: string }) {
    const row = await this.buildMealFoodFromFood(profileId, input.foodId, input.amount, input.unit);
    const existing = await prisma.meal.findFirst({
      where: { profileId, type: input.type, date: { gte: startOfLocalDay(input.date), lte: endOfLocalDay(input.date) } },
      orderBy: { createdAt: 'desc' },
    });
    const mealId = existing
      ? existing.id
      : (await prisma.meal.create({
          data: { profileId, name: '', type: input.type, date: input.date, ...ZERO_MACROS },
        })).id;
    await prisma.mealFood.create({ data: { ...row, mealId } });
    return this.recalcMealTotals(mealId);
  },

  // ---------------------------------------------------------------------------
  // Totals & targets
  // ---------------------------------------------------------------------------

  getDailyTotals,

  /** Sum of all meals in the local week (Sunday..Saturday) containing `date`. */
  async getWeeklyTotals(profileId: string, date: Date = new Date()): Promise<Macros> {
    const start = startOfLocalDay(addDays(date, -date.getDay()));
    const end = endOfLocalDay(addDays(start, 6));
    const meals = await prisma.meal.findMany({
      where: { profileId, date: { gte: start, lte: end } },
      select: { calories: true, protein: true, carbs: true, fat: true, fiber: true },
    });
    return sumMacros(meals);
  },

  /** Per-local-day totals for `days` days starting at the local day of `start`. */
  async getDailySeries(profileId: string, start: Date, days: number) {
    const first = startOfLocalDay(start);
    const last = endOfLocalDay(addDays(first, days - 1));
    const meals = await prisma.meal.findMany({
      where: { profileId, date: { gte: first, lte: last } },
      select: { date: true, calories: true, protein: true, carbs: true, fat: true, fiber: true },
    });
    const byDay = new Map<string, typeof meals>();
    for (const m of meals) {
      const key = toDateKey(m.date);
      const list = byDay.get(key) ?? [];
      list.push(m);
      byDay.set(key, list);
    }
    const result: Array<Macros & { date: string; mealCount: number }> = [];
    for (let i = 0; i < days; i++) {
      const key = toDateKey(addDays(first, i));
      const list = byDay.get(key) ?? [];
      result.push({ date: key, ...sumMacros(list), mealCount: list.length });
    }
    return result;
  },

  /** Nutrition targets. Profile columns are the single source of truth; defaults when unset. */
  async getTargets(profileId: string): Promise<Macros> {
    const profile = await prisma.profile.findUnique({
      where: { id: profileId },
      select: { targetCalories: true, targetProtein: true, targetCarbs: true, targetFat: true, targetFiber: true },
    });
    return {
      calories: profile?.targetCalories ?? DEFAULT_TARGETS.calories,
      protein: profile?.targetProtein ?? DEFAULT_TARGETS.protein,
      carbs: profile?.targetCarbs ?? DEFAULT_TARGETS.carbs,
      fat: profile?.targetFat ?? DEFAULT_TARGETS.fat,
      fiber: profile?.targetFiber ?? DEFAULT_TARGETS.fiber,
    };
  },

  // ---------------------------------------------------------------------------
  // Foods
  // ---------------------------------------------------------------------------
  async getFoods(profileId: string, options?: {
    search?: string;
    categoryId?: string;
    isCustom?: boolean;
    take?: number;
    skip?: number;
  }) {
    const where: Prisma.FoodWhereInput = {
      AND: [
        visibleFoodWhere(profileId),
        ...(options?.search ? [{ OR: [{ name: { contains: options.search, mode: 'insensitive' as const } }, { brand: { contains: options.search, mode: 'insensitive' as const } }] }] : []),
        ...(options?.categoryId ? [{ categoryId: options.categoryId }] : []),
        ...(options?.isCustom !== undefined ? [{ isCustom: options.isCustom }] : []),
      ],
    };

    return prisma.food.findMany({
      where,
      take: options?.take,
      skip: options?.skip,
      orderBy: [{ isCustom: 'desc' }, { name: 'asc' }],
      include: { category: true },
    });
  },

  async getFoodById(id: string) {
    return prisma.food.findUnique({ where: { id }, include: { category: true } });
  },

  async getVisibleFood(profileId: string, id: string) {
    return prisma.food.findFirst({ where: { id, ...visibleFoodWhere(profileId) }, include: { category: true } });
  },

  async getFoodByBarcode(profileId: string, barcode: string) {
    return prisma.food.findFirst({ where: { barcode, ...visibleFoodWhere(profileId) }, include: { category: true } });
  },

  async createFood(profileId: string, data: Omit<Prisma.FoodUncheckedCreateInput, 'profileId'>) {
    return prisma.food.create({
      data: { ...data, profileId, isCustom: true, isVerified: false },
      include: { category: true },
    });
  },

  async updateFood(id: string, data: Prisma.FoodUncheckedUpdateInput) {
    return prisma.food.update({ where: { id }, data, include: { category: true } });
  },

  async deleteFood(id: string) {
    return prisma.food.delete({ where: { id } });
  },

  // Food Categories (built-in: profileId null; plus the profile's own)
  async getCategories(profileId: string) {
    return prisma.foodCategory.findMany({
      where: { OR: [{ profileId: null }, { profileId }] },
      orderBy: { name: 'asc' },
      include: { _count: { select: { foods: true } } },
    });
  },

  async createCategory(profileId: string, data: { name: string; icon?: string | null; color?: string | null }) {
    return prisma.foodCategory.create({ data: { ...data, profileId } });
  },

  // Food Favorites
  async getFavorites(profileId: string) {
    return prisma.foodFavorite.findMany({
      where: { profileId },
      include: { food: { include: { category: true } } },
      orderBy: { createdAt: 'desc' },
    });
  },

  async addFavorite(profileId: string, foodId: string) {
    return prisma.foodFavorite.upsert({
      where: { profileId_foodId: { profileId, foodId } },
      update: {},
      create: { profileId, foodId },
      include: { food: { include: { category: true } } },
    });
  },

  async removeFavorite(profileId: string, foodId: string) {
    return prisma.foodFavorite.deleteMany({ where: { profileId, foodId } });
  },

  // ---------------------------------------------------------------------------
  // Recipes
  // ---------------------------------------------------------------------------
  async getRecipes(profileId: string, options?: { take?: number; skip?: number }) {
    return prisma.recipe.findMany({
      where: { profileId },
      take: options?.take,
      skip: options?.skip,
      orderBy: { createdAt: 'desc' },
      include: { foods: { include: { food: { include: { category: true } } } } },
    });
  },

  async getRecipeById(id: string) {
    return prisma.recipe.findUnique({
      where: { id },
      include: { foods: { include: { food: { include: { category: true } } } } },
    });
  },

  async createRecipe(profileId: string, data: Prisma.RecipeUncheckedCreateInput) {
    return prisma.recipe.create({
      data: { ...data, profileId },
      include: { foods: { include: { food: { include: { category: true } } } } },
    });
  },

  async updateRecipe(id: string, data: Prisma.RecipeUpdateInput) {
    return prisma.recipe.update({ where: { id }, data, include: { foods: { include: { food: { include: { category: true } } } } } });
  },

  async deleteRecipe(id: string) {
    return prisma.recipe.delete({ where: { id } });
  },

  /** Create a meal from a recipe. `servings` is how many servings were eaten. */
  async createMealFromRecipe(profileId: string, recipeId: string, date: Date, servings: number = 1, type: string = 'lunch') {
    const recipe = await this.getRecipeById(recipeId);
    if (!recipe || recipe.profileId !== profileId) throw new NutritionError('Recipe not found', 404);

    const multiplier = servings / (recipe.servings > 0 ? recipe.servings : 1);
    const rows = recipe.foods.map(rf => {
      const amount = rf.amount * multiplier;
      return { foodId: rf.foodId, name: rf.food.name, amount, unit: rf.unit, ...computeFoodMacros(rf.food, amount, rf.unit) };
    });

    return prisma.meal.create({
      data: {
        profileId,
        name: recipe.name,
        type,
        date,
        ...sumMacros(rows),
        foods: { create: rows },
      },
      include: MEAL_INCLUDE,
    });
  },

  // Copy meals from one local day to another
  async copyMealFromDate(profileId: string, sourceDate: Date, targetDate: Date, mealIds?: string[]) {
    const meals = await prisma.meal.findMany({
      where: {
        profileId,
        date: { gte: startOfLocalDay(sourceDate), lte: endOfLocalDay(sourceDate) },
        ...(mealIds ? { id: { in: mealIds } } : {}),
      },
      include: { foods: true },
    });

    const created = [];
    for (const meal of meals) {
      created.push(await this.cloneMeal(profileId, meal, targetDate));
    }
    return created;
  },

  async cloneMeal(
    profileId: string,
    meal: { name: string; type: string; calories: number; protein: number; carbs: number; fat: number; fiber: number | null; notes: string | null; foods: Array<{ foodId: string | null; name: string; amount: number; unit: string; calories: number; protein: number; carbs: number; fat: number; fiber: number | null }> },
    date: Date,
  ) {
    return prisma.meal.create({
      data: {
        profileId,
        name: meal.name,
        type: meal.type,
        date,
        calories: meal.calories,
        protein: meal.protein,
        carbs: meal.carbs,
        fat: meal.fat,
        fiber: meal.fiber,
        notes: meal.notes,
        foods: {
          create: meal.foods.map(f => ({
            foodId: f.foodId,
            name: f.name,
            amount: f.amount,
            unit: f.unit,
            calories: f.calories,
            protein: f.protein,
            carbs: f.carbs,
            fat: f.fat,
            fiber: f.fiber,
          })),
        },
      },
      include: MEAL_INCLUDE,
    });
  },

  /** Duplicate a meal the profile owns. */
  async duplicateMeal(profileId: string, mealId: string, newDate?: Date) {
    const meal = await this.getOwnedMeal(profileId, mealId);
    if (!meal) throw new NutritionError('Meal not found', 404);
    return this.cloneMeal(profileId, meal, newDate ?? meal.date);
  },
};

/** Error carrying an HTTP status for route handlers. */
export class NutritionError extends Error {
  constructor(message: string, public status: number = 400) {
    super(message);
    this.name = 'NutritionError';
  }
}

/** Map a thrown error to a JSON response body + status. */
export function nutritionErrorResponse(error: unknown, fallback: string): { body: { error: string }; status: number } {
  if (error instanceof NutritionError) return { body: { error: error.message }, status: error.status };
  console.error(fallback, error);
  return { body: { error: error instanceof Error ? `${fallback}: ${error.message}` : fallback }, status: 500 };
}

// ---------------------------------------------------------------------------
// Small request validators (no zod in this project)
// ---------------------------------------------------------------------------

/** Parse a JSON object body; throws NutritionError(400) on bad JSON / non-object. */
export async function readJsonObject(request: Request): Promise<Record<string, unknown>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new NutritionError('Request body must be valid JSON', 400);
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new NutritionError('Request body must be a JSON object', 400);
  }
  return body as Record<string, unknown>;
}

/** Optional finite >= 0 number field. Returns undefined when absent/null. */
export function optNumber(body: Record<string, unknown>, key: string, opts?: { positive?: boolean; int?: boolean }): number | undefined {
  const v = body[key];
  if (v === undefined || v === null || v === '') return undefined;
  const n = typeof v === 'string' ? Number(v) : v;
  if (!isNonNegNumber(n)) throw new NutritionError(`${key} must be a finite number >= 0`, 400);
  if (opts?.positive && n <= 0) throw new NutritionError(`${key} must be greater than 0`, 400);
  return opts?.int ? Math.round(n) : n;
}

/** Optional string field (trimmed). Returns undefined when absent; null when explicitly null. */
export function optString(body: Record<string, unknown>, key: string, maxLen = 500): string | null | undefined {
  const v = body[key];
  if (v === undefined) return undefined;
  if (v === null) return null;
  if (typeof v !== 'string') throw new NutritionError(`${key} must be a string`, 400);
  const t = v.trim();
  if (t.length > maxLen) throw new NutritionError(`${key} is too long (max ${maxLen})`, 400);
  return t;
}

export function optUnit(body: Record<string, unknown>, key = 'unit'): MealUnit | undefined {
  const v = body[key];
  if (v === undefined || v === null) return undefined;
  if (!isMealUnit(v)) throw new NutritionError(`${key} must be one of ${MEAL_UNITS.join(', ')}`, 400);
  return v;
}

/**
 * Validate the whitelisted Food columns from a request body. `partial` allows
 * omitting required fields (for PUT).
 */
export async function parseFoodInput(profileId: string, body: Record<string, unknown>, partial: boolean) {
  const data: Prisma.FoodUncheckedUpdateInput = {};
  const name = optString(body, 'name', 200);
  if (name !== undefined) {
    if (!name) throw new NutritionError('name is required', 400);
    data.name = name;
  } else if (!partial) {
    throw new NutritionError('name is required', 400);
  }
  const brand = optString(body, 'brand', 200);
  if (brand !== undefined) data.brand = brand || null;

  for (const key of ['calories', 'protein', 'carbs', 'fat'] as const) {
    const v = optNumber(body, key, key === 'calories' ? { int: true } : undefined);
    if (v !== undefined) data[key] = v;
    else if (!partial) throw new NutritionError(`${key} (per 100 g) is required`, 400);
  }
  const fiber = optNumber(body, 'fiber');
  if (fiber !== undefined) data.fiber = fiber;
  const servingSize = optNumber(body, 'servingSize', { positive: true });
  if (servingSize !== undefined) data.servingSize = servingSize;
  if (body.servingUnit !== undefined && body.servingUnit !== null) {
    if (!['g', 'ml', 'piece'].includes(body.servingUnit as string)) {
      throw new NutritionError('servingUnit must be g, ml or piece', 400);
    }
    data.servingUnit = body.servingUnit as string;
  }
  if (body.categoryId !== undefined) {
    if (body.categoryId === null || body.categoryId === '') {
      data.categoryId = null;
    } else {
      if (typeof body.categoryId !== 'string') throw new NutritionError('categoryId must be a string', 400);
      const cat = await prisma.foodCategory.findFirst({
        where: { id: body.categoryId, OR: [{ profileId: null }, { profileId }] },
      });
      if (!cat) throw new NutritionError('categoryId does not match a known category', 400);
      data.categoryId = cat.id;
    }
  }
  const barcode = optString(body, 'barcode', 64);
  if (barcode !== undefined) data.barcode = barcode || null;
  return data;
}


/** Validate recipe ingredient list: [{ foodId, amount, unit }] with foods visible to the profile. */
export async function parseRecipeFoods(profileId: string, raw: unknown) {
  if (!Array.isArray(raw)) throw new NutritionError('foods must be an array', 400);
  const out: Array<{ foodId: string; amount: number; unit: string; order: number }> = [];
  for (let i = 0; i < raw.length; i++) {
    const f = raw[i];
    if (!f || typeof f !== 'object') throw new NutritionError('each ingredient must be an object', 400);
    const rec = f as Record<string, unknown>;
    if (typeof rec.foodId !== 'string' || !rec.foodId) throw new NutritionError('each ingredient needs a foodId', 400);
    const food = await prisma.food.findFirst({ where: { id: rec.foodId, ...visibleFoodWhere(profileId) }, select: { id: true } });
    if (!food) throw new NutritionError(`Food ${rec.foodId} not found`, 400);
    const amount = optNumber(rec, 'amount', { positive: true });
    if (amount === undefined) throw new NutritionError('each ingredient needs an amount', 400);
    out.push({ foodId: food.id, amount, unit: optUnit(rec) ?? 'g', order: i });
  }
  return out;
}

/** Whitelist + validate SocialMeal fields. `partial` for updates. */
export function parseSocialMealInput(body: Record<string, unknown>, partial: boolean) {
  const data: {
    name?: string; date?: Date; type?: string; location?: string | null; notes?: string | null; isCheatMeal?: boolean;
    estimatedCalories?: number | null; estimatedProtein?: number | null; estimatedCarbs?: number | null; estimatedFat?: number | null;
  } = {};
  const name = optString(body, 'name', 200);
  if (name) data.name = name;
  else if (!partial || name !== undefined) throw new NutritionError('name is required', 400);
  if (body.date !== undefined && body.date !== null) {
    const d = parseDayKey(body.date);
    if (!d) throw new NutritionError('date must be yyyy-mm-dd', 400);
    data.date = d;
  }
  const type = optString(body, 'type', 50);
  if (type) data.type = type;
  const location = optString(body, 'location', 200);
  if (location !== undefined) data.location = location || null;
  const notes = optString(body, 'notes', 2000);
  if (notes !== undefined) data.notes = notes || null;
  if (typeof body.isCheatMeal === 'boolean') data.isCheatMeal = body.isCheatMeal;
  const cal = optNumber(body, 'estimatedCalories', { int: true });
  if (cal !== undefined) data.estimatedCalories = cal;
  for (const k of ['estimatedProtein', 'estimatedCarbs', 'estimatedFat'] as const) {
    const v = optNumber(body, k);
    if (v !== undefined) data[k] = v;
  }
  return data;
}

/** Strict local day key parser for request input: only `yyyy-mm-dd`, returns local midnight. */
export function parseDayKey(value: unknown): Date | null {
  return isDateKey(value) ? parseDateKey(value) : null;
}
