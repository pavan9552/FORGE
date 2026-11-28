import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';

export const nutritionService = {
  // Meals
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
      const start = new Date(options.date);
      start.setHours(0, 0, 0, 0);
      const end = new Date(options.date);
      end.setHours(23, 59, 59, 999);
      where.date = { gte: start, lte: end };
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
      orderBy: { date: 'asc' },
      include: { foods: true },
    });
  },

  async getMealsByDate(profileId: string, date: Date) {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);

    return prisma.meal.findMany({
      where: { profileId, date: { gte: start, lte: end } },
      orderBy: { date: 'asc' },
      include: { foods: true },
    });
  },

  async getMealById(id: string) {
    return prisma.meal.findUnique({
      where: { id },
      include: { foods: { include: { food: true } } },
    });
  },

  async createMeal(profileId: string, data: Prisma.MealUncheckedCreateInput) {
    return prisma.meal.create({
      data: { ...data, profileId },
      include: { foods: { include: { food: true } } },
    });
  },

  async updateMeal(id: string, data: Prisma.MealUpdateInput) {
    return prisma.meal.update({
      where: { id },
      data,
      include: { foods: { include: { food: true } } },
    });
  },

  async deleteMeal(id: string) {
    return prisma.meal.delete({ where: { id } });
  },

  // Daily totals
  async getDailyTotals(profileId: string, startDate: Date, endDate?: Date) {
    if (endDate) {
      const meals = await prisma.meal.findMany({
        where: { profileId, date: { gte: startDate, lte: endDate } },
        select: { date: true, calories: true, protein: true, carbs: true, fat: true, fiber: true },
      });

      return meals.map(meal => ({
        date: meal.date,
        calories: meal.calories,
        protein: meal.protein,
        carbs: meal.carbs,
        fat: meal.fat,
        fiber: meal.fiber ?? 0,
      }));
    }

    const meals = await this.getMealsByDate(profileId, startDate);
    return [{
      date: startDate,
      calories: meals.reduce((a, m) => a + m.calories, 0),
      protein: meals.reduce((a, m) => a + m.protein, 0),
      carbs: meals.reduce((a, m) => a + m.carbs, 0),
      fat: meals.reduce((a, m) => a + m.fat, 0),
      fiber: meals.reduce((a, m) => a + (m.fiber ?? 0), 0),
    }];
  },

  async getWeeklyTotals(profileId: string) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - startDate.getDay());
    startDate.setHours(0, 0, 0, 0);
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 6);
    endDate.setHours(23, 59, 59, 999);

    const meals = await prisma.meal.findMany({
      where: { profileId, date: { gte: startDate, lte: endDate } },
      select: { calories: true, protein: true, carbs: true, fat: true, fiber: true },
    });

    let totalCalories = 0, totalProtein = 0, totalCarbs = 0, totalFat = 0, totalFiber = 0;
    for (const meal of meals) {
      totalCalories += meal.calories;
      totalProtein += meal.protein;
      totalCarbs += meal.carbs;
      totalFat += meal.fat;
      totalFiber += meal.fiber ?? 0;
    }
    return { calories: totalCalories, protein: totalProtein, carbs: totalCarbs, fat: totalFat, fiber: totalFiber };
  },

  // Foods
  async getFoods(profileId?: string, options?: {
    search?: string;
    categoryId?: string;
    isCustom?: boolean;
    take?: number;
    skip?: number;
  }) {
    const where: Prisma.FoodWhereInput = {
      ...(profileId ? { OR: [{ profileId }, { profileId: null }, { isVerified: true }] } : { isVerified: true }),
      ...(options?.search ? { name: { contains: options.search } } : {}),
      ...(options?.categoryId ? { categoryId: options.categoryId } : {}),
      ...(options?.isCustom !== undefined ? { isCustom: options.isCustom } : {}),
    };

    return prisma.food.findMany({
      where,
      take: options?.take,
      skip: options?.skip,
      orderBy: [{ isVerified: 'desc' }, { name: 'asc' }],
      include: { category: true },
    });
  },

  async getFoodById(id: string) {
    return prisma.food.findUnique({
      where: { id },
      include: { category: true },
    });
  },

  async getFoodByBarcode(barcode: string) {
    return prisma.food.findUnique({ where: { barcode } });
  },

  async createFood(profileId: string | null, data: Prisma.FoodUncheckedCreateInput) {
    return prisma.food.create({
      data: { ...data, profileId: profileId ?? undefined },
      include: { category: true },
    });
  },

  async updateFood(id: string, data: Prisma.FoodUpdateInput) {
    return prisma.food.update({ where: { id }, data, include: { category: true } });
  },

  async deleteFood(id: string) {
    return prisma.food.delete({ where: { id } });
  },

  // Food Categories
  async getCategories() {
    return prisma.foodCategory.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { foods: true } } },
    });
  },

  async createCategory(data: Prisma.FoodCategoryCreateInput) {
    return prisma.foodCategory.create({ data });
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
    return prisma.foodFavorite.delete({ where: { profileId_foodId: { profileId, foodId } } });
  },

  // Recipes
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

  // Create meal from recipe
  async createMealFromRecipe(profileId: string, recipeId: string, date: Date, servings: number = 1) {
    const recipe = await this.getRecipeById(recipeId);
    if (!recipe) throw new Error('Recipe not found');

    const multiplier = servings / recipe.servings;
    const totalCalories = Math.round(recipe.foods.reduce((sum, rf) => {
      const macros = rf.food;
      const per100g = { calories: macros.calories, protein: macros.protein, carbs: macros.carbs, fat: macros.fat, fiber: macros.fiber ?? 0 };
      const amountGrams = rf.unit === 'ml' ? rf.amount : rf.amount; // simplified
      return sum + (per100g.calories * amountGrams / 100) * multiplier;
    }, 0));

    const totalProtein = Math.round(recipe.foods.reduce((sum, rf) => {
      const per100g = rf.food.protein;
      const amountGrams = rf.unit === 'ml' ? rf.amount : rf.amount;
      return sum + (per100g * amountGrams / 100) * multiplier;
    }, 0) * 10) / 10;

    const totalCarbs = Math.round(recipe.foods.reduce((sum, rf) => {
      const per100g = rf.food.carbs;
      const amountGrams = rf.unit === 'ml' ? rf.amount : rf.amount;
      return sum + (per100g * amountGrams / 100) * multiplier;
    }, 0) * 10) / 10;

    const totalFat = Math.round(recipe.foods.reduce((sum, rf) => {
      const per100g = rf.food.fat;
      const amountGrams = rf.unit === 'ml' ? rf.amount : rf.amount;
      return sum + (per100g * amountGrams / 100) * multiplier;
    }, 0) * 10) / 10;

    const totalFiber = Math.round(recipe.foods.reduce((sum, rf) => {
      const per100g = rf.food.fiber ?? 0;
      const amountGrams = rf.unit === 'ml' ? rf.amount : rf.amount;
      return sum + (per100g * amountGrams / 100) * multiplier;
    }, 0) * 10) / 10;

    return prisma.meal.create({
      data: {
        profileId,
        name: recipe.name,
        type: 'lunch', // default
        date,
        calories: totalCalories,
        protein: totalProtein,
        carbs: totalCarbs,
        fat: totalFat,
        fiber: totalFiber,
        foods: {
          create: recipe.foods.map(rf => ({
            foodId: rf.foodId,
            name: rf.food.name,
            amount: rf.amount * multiplier,
            unit: rf.unit,
            calories: Math.round((rf.food.calories * (rf.unit === 'ml' ? rf.amount : rf.amount) / 100) * multiplier),
            protein: Math.round((rf.food.protein * (rf.unit === 'ml' ? rf.amount : rf.amount) / 100) * multiplier * 10) / 10,
            carbs: Math.round((rf.food.carbs * (rf.unit === 'ml' ? rf.amount : rf.amount) / 100) * multiplier * 10) / 10,
            fat: Math.round((rf.food.fat * (rf.unit === 'ml' ? rf.amount : rf.amount) / 100) * multiplier * 10) / 10,
            fiber: rf.food.fiber ? Math.round((rf.food.fiber * (rf.unit === 'ml' ? rf.amount : rf.amount) / 100) * multiplier * 10) / 10 : null,
          })),
        },
      },
      include: { foods: { include: { food: true } } },
    });
  },

  // Copy meal from previous day
  async copyMealFromDate(profileId: string, sourceDate: Date, targetDate: Date, mealIds?: string[]) {
    const sourceStart = new Date(sourceDate);
    sourceStart.setHours(0, 0, 0, 0);
    const sourceEnd = new Date(sourceDate);
    sourceEnd.setHours(23, 59, 59, 999);

    const meals = await prisma.meal.findMany({
      where: {
        profileId,
        date: { gte: sourceStart, lte: sourceEnd },
        ...(mealIds ? { id: { in: mealIds } } : {}),
      },
      include: { foods: true },
    });

    const created = [];
    for (const meal of meals) {
      const newMeal = await prisma.meal.create({
        data: {
          profileId,
          name: meal.name,
          type: meal.type,
          date: targetDate,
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
        include: { foods: { include: { food: true } } },
      });
      created.push(newMeal);
    }
    return created;
  },

  // Duplicate meal
  async duplicateMeal(profileId: string, mealId: string, newDate?: Date) {
    const meal = await this.getMealById(mealId);
    if (!meal) throw new Error('Meal not found');

    return prisma.meal.create({
      data: {
        profileId,
        name: meal.name,
        type: meal.type,
        date: newDate ?? new Date(),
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
      include: { foods: { include: { food: true } } },
    });
  },

  // Calculate macros from food items
  calculateMacros(foods: Array<{ foodId?: string; name: string; amount: number; unit: string; calories?: number; protein?: number; carbs?: number; fat?: number; fiber?: number; food?: { calories: number; protein: number; carbs: number; fat: number; fiber?: number } }>) {
    return foods.reduce((acc, item) => {
      const multiplier = item.amount / 100;
      let cals = item.calories;
      let prot = item.protein;
      let carb = item.carbs;
      let ft = item.fat;
      let fib = item.fiber ?? 0;

      if (item.food && (cals === undefined || prot === undefined || carb === undefined || ft === undefined)) {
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
  },
};