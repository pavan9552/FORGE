import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create default user
  const user = await prisma.user.upsert({
    where: { id: 'default-user' },
    update: {},
    create: {
      id: 'default-user',
      name: 'Athlete',
      email: 'athlete@forge.local',
      height: 180,
      weight: 82.5,
      birthDate: new Date('1995-06-15'),
      gender: 'male',
      activityLevel: 'active',
      goal: 'muscle_gain',
    },
  });

  console.log(`✅ Created user: ${user.name}`);

  // Create default profile for user
  const profile = await prisma.profile.upsert({
    where: { id: 'default-profile' },
    update: {},
    create: {
      id: 'default-profile',
      userId: user.id,
      name: 'Main',
      avatar: '💪',
      age: 29,
      height: 180,
      weight: 82.5,
      fitnessGoal: 'muscle_gain',
      fitnessLevel: 'intermediate',
      activityLevel: 'active',
      targetCalories: 2800,
      targetProtein: 180,
      targetCarbs: 300,
      targetFat: 90,
      targetFiber: 30,
      targetSteps: 10000,
      targetWater: 3.5,
      targetSleep: 8,
      isActive: true,
      sortOrder: 0,
    },
  });

  // Set as active profile for user
  await prisma.user.update({
    where: { id: user.id },
    data: { activeProfileId: profile.id },
  });

  console.log(`✅ Created profile: ${profile.name}`);

  // Create food categories
  const categories = [
    { name: 'Protein', icon: '🥩', color: '#EF4444', profileId: profile.id },
    { name: 'Carbohydrates', icon: '🍚', color: '#F59E0B', profileId: profile.id },
    { name: 'Fats', icon: '🥑', color: '#10B981', profileId: profile.id },
    { name: 'Vegetables', icon: '🥦', color: '#22C55E', profileId: profile.id },
    { name: 'Fruits', icon: '🍎', color: '#EAB308', profileId: profile.id },
    { name: 'Dairy', icon: '🥛', color: '#64748B', profileId: profile.id },
    { name: 'Supplements', icon: '💊', color: '#8B5CF6', profileId: profile.id },
    { name: 'Beverages', icon: '🥤', color: '#06B6D4', profileId: profile.id },
    { name: 'Indian Foods', icon: '🍛', color: '#FF6B35', profileId: profile.id },
  ];

  const createdCategories: Record<string, string> = {};
  for (const cat of categories) {
    const created = await prisma.foodCategory.upsert({
      where: { name: cat.name },
      update: {},
      create: cat,
    });
    createdCategories[cat.name] = created.id;
  }
  console.log(`✅ Created ${categories.length} food categories`);

  // Create food database
  const foods = [
    // Protein
    { name: 'Chicken Breast', brand: 'Generic', categoryId: createdCategories['Protein'], calories: 165, protein: 31, carbs: 0, fat: 3.6, fiber: 0, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Salmon', brand: 'Generic', categoryId: createdCategories['Protein'], calories: 208, protein: 20, carbs: 0, fat: 13, fiber: 0, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Eggs', brand: 'Generic', categoryId: createdCategories['Protein'], calories: 155, protein: 13, carbs: 1.1, fat: 11, fiber: 0, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Greek Yogurt (0%)', brand: 'Generic', categoryId: createdCategories['Protein'], calories: 59, protein: 10, carbs: 3.6, fat: 0.4, fiber: 0, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Cottage Cheese (2%)', brand: 'Generic', categoryId: createdCategories['Protein'], calories: 98, protein: 11, carbs: 3.4, fat: 4.3, fiber: 0, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Whey Protein Isolate', brand: 'Optimum Nutrition', categoryId: createdCategories['Protein'], calories: 380, protein: 80, carbs: 3, fat: 2, fiber: 1, servingSize: 30, servingUnit: 'g', isVerified: true },
    { name: 'Tofu (Firm)', brand: 'Generic', categoryId: createdCategories['Protein'], calories: 144, protein: 17, carbs: 3, fat: 8, fiber: 2, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Ground Beef (93%)', brand: 'Generic', categoryId: createdCategories['Protein'], calories: 176, protein: 21, carbs: 0, fat: 10, fiber: 0, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Turkey Breast', brand: 'Generic', categoryId: createdCategories['Protein'], calories: 135, protein: 30, carbs: 0, fat: 1, fiber: 0, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Tuna (canned in water)', brand: 'Generic', categoryId: createdCategories['Protein'], calories: 116, protein: 26, carbs: 0, fat: 1, fiber: 0, servingSize: 100, servingUnit: 'g', isVerified: true },

    // Carbohydrates
    { name: 'White Rice (cooked)', brand: 'Generic', categoryId: createdCategories['Carbohydrates'], calories: 130, protein: 2.7, carbs: 28, fat: 0.3, fiber: 0.4, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Brown Rice (cooked)', brand: 'Generic', categoryId: createdCategories['Carbohydrates'], calories: 111, protein: 2.6, carbs: 23, fat: 0.9, fiber: 1.8, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Oats (rolled)', brand: 'Generic', categoryId: createdCategories['Carbohydrates'], calories: 389, protein: 17, carbs: 66, fat: 7, fiber: 10, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Sweet Potato', brand: 'Generic', categoryId: createdCategories['Carbohydrates'], calories: 86, protein: 1.6, carbs: 20, fat: 0.1, fiber: 3, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Potato', brand: 'Generic', categoryId: createdCategories['Carbohydrates'], calories: 77, protein: 2, carbs: 17, fat: 0.1, fiber: 2.2, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Quinoa (cooked)', brand: 'Generic', categoryId: createdCategories['Carbohydrates'], calories: 120, protein: 4.4, carbs: 22, fat: 1.9, fiber: 2.8, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Pasta (cooked)', brand: 'Generic', categoryId: createdCategories['Carbohydrates'], calories: 131, protein: 5, carbs: 25, fat: 1.1, fiber: 1.8, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Bread (whole wheat)', brand: 'Generic', categoryId: createdCategories['Carbohydrates'], calories: 247, protein: 13, carbs: 41, fat: 4.2, fiber: 7, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Banana', brand: 'Generic', categoryId: createdCategories['Carbohydrates'], calories: 89, protein: 1.1, carbs: 23, fat: 0.3, fiber: 2.6, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Honey', brand: 'Generic', categoryId: createdCategories['Carbohydrates'], calories: 304, protein: 0.3, carbs: 82, fat: 0, fiber: 0.2, servingSize: 100, servingUnit: 'g', isVerified: true },

    // Fats
    { name: 'Olive Oil', brand: 'Generic', categoryId: createdCategories['Fats'], calories: 884, protein: 0, carbs: 0, fat: 100, fiber: 0, servingSize: 15, servingUnit: 'ml', isVerified: true },
    { name: 'Avocado', brand: 'Generic', categoryId: createdCategories['Fats'], calories: 160, protein: 2, carbs: 9, fat: 15, fiber: 7, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Almonds', brand: 'Generic', categoryId: createdCategories['Fats'], calories: 579, protein: 21, carbs: 22, fat: 50, fiber: 12, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Peanut Butter', brand: 'Generic', categoryId: createdCategories['Fats'], calories: 588, protein: 25, carbs: 20, fat: 50, fiber: 6, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Butter', brand: 'Generic', categoryId: createdCategories['Fats'], calories: 717, protein: 0.9, carbs: 0.1, fat: 81, fiber: 0, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Coconut Oil', brand: 'Generic', categoryId: createdCategories['Fats'], calories: 892, protein: 0, carbs: 0, fat: 99, fiber: 0, servingSize: 15, servingUnit: 'ml', isVerified: true },

    // Vegetables
    { name: 'Broccoli', brand: 'Generic', categoryId: createdCategories['Vegetables'], calories: 34, protein: 2.8, carbs: 7, fat: 0.4, fiber: 2.6, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Spinach', brand: 'Generic', categoryId: createdCategories['Vegetables'], calories: 23, protein: 2.9, carbs: 3.6, fat: 0.4, fiber: 2.2, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Asparagus', brand: 'Generic', categoryId: createdCategories['Vegetables'], calories: 20, protein: 2.2, carbs: 3.9, fat: 0.2, fiber: 2.1, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Bell Pepper', brand: 'Generic', categoryId: createdCategories['Vegetables'], calories: 31, protein: 1, carbs: 6, fat: 0.3, fiber: 2.1, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Carrots', brand: 'Generic', categoryId: createdCategories['Vegetables'], calories: 41, protein: 0.9, carbs: 10, fat: 0.2, fiber: 2.8, servingSize: 100, servingUnit: 'g', isVerified: true },

    // Fruits
    { name: 'Apple', brand: 'Generic', categoryId: createdCategories['Fruits'], calories: 52, protein: 0.3, carbs: 14, fat: 0.2, fiber: 2.4, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Orange', brand: 'Generic', categoryId: createdCategories['Fruits'], calories: 47, protein: 0.9, carbs: 12, fat: 0.1, fiber: 2.4, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Strawberries', brand: 'Generic', categoryId: createdCategories['Fruits'], calories: 32, protein: 0.7, carbs: 7.7, fat: 0.3, fiber: 2, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Blueberries', brand: 'Generic', categoryId: createdCategories['Fruits'], calories: 57, protein: 0.7, carbs: 14, fat: 0.3, fiber: 2.4, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Avocado', brand: 'Generic', categoryId: createdCategories['Fruits'], calories: 160, protein: 2, carbs: 9, fat: 15, fiber: 7, servingSize: 100, servingUnit: 'g', isVerified: true },

    // Dairy
    { name: 'Milk (whole)', brand: 'Generic', categoryId: createdCategories['Dairy'], calories: 61, protein: 3.3, carbs: 4.8, fat: 3.3, fiber: 0, servingSize: 100, servingUnit: 'ml', isVerified: true },
    { name: 'Milk (skim)', brand: 'Generic', categoryId: createdCategories['Dairy'], calories: 34, protein: 3.4, carbs: 5, fat: 0.1, fiber: 0, servingSize: 100, servingUnit: 'ml', isVerified: true },
    { name: 'Almond Milk (unsweetened)', brand: 'Generic', categoryId: createdCategories['Dairy'], calories: 13, protein: 0.4, carbs: 0, fat: 1.1, fiber: 0, servingSize: 100, servingUnit: 'ml', isVerified: true },
    { name: 'Cheddar Cheese', brand: 'Generic', categoryId: createdCategories['Dairy'], calories: 403, protein: 25, carbs: 1.3, fat: 33, fiber: 0, servingSize: 100, servingUnit: 'g', isVerified: true },

    // Supplements
    { name: 'Creatine Monohydrate', brand: 'Generic', categoryId: createdCategories['Supplements'], calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, servingSize: 5, servingUnit: 'g', isVerified: true },
    { name: 'Pre-Workout', brand: 'Generic', categoryId: createdCategories['Supplements'], calories: 10, protein: 0, carbs: 2, fat: 0, fiber: 0, servingSize: 15, servingUnit: 'g', isVerified: true },
    { name: 'BCAA', brand: 'Generic', categoryId: createdCategories['Supplements'], calories: 20, protein: 5, carbs: 0, fat: 0, fiber: 0, servingSize: 10, servingUnit: 'g', isVerified: true },
    { name: 'Chia Seeds', brand: 'Generic', categoryId: createdCategories['Supplements'], calories: 486, protein: 17, carbs: 42, fat: 31, fiber: 34, servingSize: 15, servingUnit: 'g', isVerified: true },
    { name: 'Baking Powder', brand: 'Generic', categoryId: createdCategories['Supplements'], calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, servingSize: 5, servingUnit: 'g', isVerified: true },

    // Beverages
    { name: 'Water', brand: 'Generic', categoryId: createdCategories['Beverages'], calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, servingSize: 250, servingUnit: 'ml', isVerified: true },
    { name: 'Coffee (black)', brand: 'Generic', categoryId: createdCategories['Beverages'], calories: 2, protein: 0.3, carbs: 0, fat: 0, fiber: 0, servingSize: 250, servingUnit: 'ml', isVerified: true },
    { name: 'Green Tea', brand: 'Generic', categoryId: createdCategories['Beverages'], calories: 1, protein: 0, carbs: 0, fat: 0, fiber: 0, servingSize: 250, servingUnit: 'ml', isVerified: true },

    // Indian Foods
    { name: 'Chicken Tikka Masala', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 150, protein: 18, carbs: 8, fat: 6, fiber: 1.5, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Butter Chicken', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 180, protein: 16, carbs: 10, fat: 10, fiber: 1, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Chana Masala (Chickpea Curry)', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 130, protein: 6, carbs: 18, fat: 4, fiber: 5, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Dal Makhani', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 110, protein: 5, carbs: 15, fat: 3.5, fiber: 4, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Palak Paneer', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 140, protein: 8, carbs: 6, fat: 10, fiber: 2, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Rajma (Kidney Bean Curry)', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 120, protein: 7, carbs: 18, fat: 2.5, fiber: 6, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Baingan Bharta (Eggplant)', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 85, protein: 2, carbs: 10, fat: 5, fiber: 3.5, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Aloo Gobi (Potato Cauliflower)', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 95, protein: 2.5, carbs: 15, fat: 3.5, fiber: 3, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Bhindi Masala (Okra)', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 75, protein: 2, carbs: 8, fat: 4.5, fiber: 3.5, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Fish Curry', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 125, protein: 18, carbs: 4, fat: 5, fiber: 0.5, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Mutton Curry', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 195, protein: 20, carbs: 5, fat: 11, fiber: 0.5, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Egg Curry', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 135, protein: 9, carbs: 6, fat: 9, fiber: 1, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Sambar', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 65, protein: 3, carbs: 10, fat: 2, fiber: 2.5, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Rasam', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 45, protein: 2, carbs: 7, fat: 1.5, fiber: 1.5, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Jeera Rice (Cumin Rice)', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 145, protein: 2.8, carbs: 30, fat: 1.5, fiber: 0.8, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Biryani (Chicken)', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 165, protein: 10, carbs: 22, fat: 5.5, fiber: 1.2, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Biryani (Vegetable)', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 140, protein: 3.5, carbs: 25, fat: 3.5, fiber: 2, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Roti (Whole Wheat)', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 297, protein: 11, carbs: 46, fat: 9, fiber: 12, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Naan', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 310, protein: 9, carbs: 48, fat: 11, fiber: 2, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Paratha (Plain)', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 330, protein: 8, carbs: 45, fat: 14, fiber: 3, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Paratha (Aloo)', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 220, protein: 5, carbs: 32, fat: 8, fiber: 2.5, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Dosa (Plain)', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 165, protein: 4, carbs: 28, fat: 4, fiber: 1.5, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Dosa (Masala)', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 195, protein: 5, carbs: 30, fat: 6, fiber: 2, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Idli', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 58, protein: 2, carbs: 12, fat: 0.4, fiber: 0.8, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Uttapam', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 145, protein: 4, carbs: 22, fat: 4.5, fiber: 1.5, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Upma', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 110, protein: 3, carbs: 18, fat: 3, fiber: 1.5, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Poha', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 110, protein: 2.5, carbs: 20, fat: 2.5, fiber: 1.2, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Coconut Chutney', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 180, protein: 2, carbs: 6, fat: 18, fiber: 3.5, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Mint Coriander Chutney', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 45, protein: 2, carbs: 5, fat: 2.5, fiber: 1.5, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Raita (Cucumber Yogurt)', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 55, protein: 3.5, carbs: 4, fat: 3, fiber: 0.5, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Gajar Ka Halwa', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 180, protein: 4, carbs: 22, fat: 9, fiber: 1.5, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Gulab Jamun', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 330, protein: 4, carbs: 45, fat: 15, fiber: 0.5, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Kheer (Rice Pudding)', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 125, protein: 3.5, carbs: 18, fat: 4.5, fiber: 0.3, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Lassi (Sweet)', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 95, protein: 3.5, carbs: 14, fat: 3, fiber: 0, servingSize: 100, servingUnit: 'ml', isVerified: true },
    { name: 'Lassi (Salted)', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 55, protein: 3.5, carbs: 4, fat: 3, fiber: 0, servingSize: 100, servingUnit: 'ml', isVerified: true },
    { name: 'Masala Chai', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 45, protein: 1.5, carbs: 6, fat: 2, fiber: 0, servingSize: 100, servingUnit: 'ml', isVerified: true },
    { name: 'Paneer (Raw)', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 265, protein: 18, carbs: 2, fat: 20, fiber: 0, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Sprouted Moong', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 30, protein: 3, carbs: 4, fat: 0.2, fiber: 1.8, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Besan Chilla (Gram Flour Pancake)', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 150, protein: 7, carbs: 16, fat: 6, fiber: 2.5, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Dhokla', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 110, protein: 5, carbs: 18, fat: 2.5, fiber: 1.5, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Khandvi', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 95, protein: 5, carbs: 12, fat: 3.5, fiber: 1.2, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Papad', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 330, protein: 25, carbs: 60, fat: 1.5, fiber: 12, servingSize: 100, servingUnit: 'g', isVerified: true },
    { name: 'Pickle (Mango)', brand: 'Generic', categoryId: createdCategories['Indian Foods'], calories: 210, protein: 1, carbs: 15, fat: 16, fiber: 2.5, servingSize: 100, servingUnit: 'g', isVerified: true },
  ];

  for (const food of foods) {
    await prisma.food.upsert({
      where: { id: `food-${food.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` },
      update: {},
      create: {
        id: `food-${food.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        ...food,
      },
    });
  }
  console.log(`✅ Created ${foods.length} foods`);

  // Create default exercises
  const exercises = [
    // Chest
    { name: 'Bench Press', category: 'chest', muscleGroup: JSON.stringify(['chest', 'triceps', 'front_delts']), equipment: 'barbell', instructions: 'Lie on bench, grip bar slightly wider than shoulders, lower to chest, press up.' },
    { name: 'Incline Dumbbell Press', category: 'chest', muscleGroup: JSON.stringify(['upper_chest', 'triceps', 'front_delts']), equipment: 'dumbbell', instructions: 'Set bench to 30-45 degrees, press dumbbells from chest level.' },
    { name: 'Dips', category: 'chest', muscleGroup: JSON.stringify(['chest', 'triceps', 'front_delts']), equipment: 'bodyweight', instructions: 'Support body on parallel bars, lower until shoulders below elbows, push up.' },
    { name: 'Cable Flyes', category: 'chest', muscleGroup: JSON.stringify(['chest']), equipment: 'cable', instructions: 'Stand between cables, bring handles together in hugging motion.' },
    { name: 'Push-Ups', category: 'chest', muscleGroup: JSON.stringify(['chest', 'triceps', 'front_delts', 'core']), equipment: 'bodyweight', instructions: 'Standard push-up position, lower chest to floor, push up.' },

    // Back
    { name: 'Deadlift', category: 'back', muscleGroup: JSON.stringify(['lower_back', 'glutes', 'hamstrings', 'traps', 'lats']), equipment: 'barbell', instructions: 'Stand with feet hip-width, grip bar outside legs, drive through heels, stand tall.' },
    { name: 'Pull-Ups', category: 'back', muscleGroup: JSON.stringify(['lats', 'biceps', 'rear_delts']), equipment: 'bodyweight', instructions: 'Hang from bar, pull chin over bar, lower with control.' },
    { name: 'Barbell Row', category: 'back', muscleGroup: JSON.stringify(['lats', 'rhomboids', 'rear_delts', 'biceps']), equipment: 'barbell', instructions: 'Hinge at hips, pull bar to lower chest, squeeze shoulder blades.' },
    { name: 'Lat Pulldown', category: 'back', muscleGroup: JSON.stringify(['lats', 'biceps', 'rear_delts']), equipment: 'machine', instructions: 'Sit at machine, pull bar to upper chest, control return.' },
    { name: 'Face Pulls', category: 'back', muscleGroup: JSON.stringify(['rear_delts', 'traps', 'rotator_cuff']), equipment: 'cable', instructions: 'Pull rope to face level, separate hands, squeeze rear delts.' },

    // Legs
    { name: 'Back Squat', category: 'legs', muscleGroup: JSON.stringify(['quads', 'glutes', 'hamstrings', 'core']), equipment: 'barbell', instructions: 'Bar on upper back, squat to parallel or below, drive up.' },
    { name: 'Romanian Deadlift', category: 'legs', muscleGroup: JSON.stringify(['hamstrings', 'glutes', 'lower_back']), equipment: 'barbell', instructions: 'Hinge at hips with slight knee bend, lower bar to shin level, squeeze glutes up.' },
    { name: 'Leg Press', category: 'legs', muscleGroup: JSON.stringify(['quads', 'glutes', 'hamstrings']), equipment: 'machine', instructions: 'Feet shoulder-width on platform, lower until 90 degrees, press up.' },
    { name: 'Walking Lunges', category: 'legs', muscleGroup: JSON.stringify(['quads', 'glutes', 'hamstrings', 'core']), equipment: 'dumbbell', instructions: 'Step forward, lower back knee, push through front heel.' },
    { name: 'Leg Curls', category: 'legs', muscleGroup: JSON.stringify(['hamstrings']), equipment: 'machine', instructions: 'Lie face down, curl heels to glutes, control return.' },
    { name: 'Hip Thrusts', category: 'legs', muscleGroup: JSON.stringify(['glutes', 'hamstrings']), equipment: 'barbell', instructions: 'Upper back on bench, drive hips up, squeeze glutes.' },
    { name: 'Bulgarian Split Squat', category: 'legs', muscleGroup: JSON.stringify(['quads', 'glutes', 'hamstrings']), equipment: 'dumbbell', instructions: 'Rear foot elevated, lower front knee, drive up.' },

    // Shoulders
    { name: 'Overhead Press', category: 'shoulders', muscleGroup: JSON.stringify(['front_delts', 'side_delts', 'triceps', 'core']), equipment: 'barbell', instructions: 'Press bar from front rack position overhead, lock out.' },
    { name: 'Lateral Raises', category: 'shoulders', muscleGroup: JSON.stringify(['side_delts']), equipment: 'dumbbell', instructions: 'Raise dumbbells to shoulder height, slight elbow bend, control down.' },
    { name: 'Rear Delt Flyes', category: 'shoulders', muscleGroup: JSON.stringify(['rear_delts', 'traps']), equipment: 'dumbbell', instructions: 'Hinge at hips, fly arms back, squeeze rear delts.' },
    { name: 'Arnold Press', category: 'shoulders', muscleGroup: JSON.stringify(['front_delts', 'side_delts', 'triceps']), equipment: 'dumbbell', instructions: 'Start palms facing you, rotate as you press overhead.' },
    { name: 'Upright Rows', category: 'shoulders', muscleGroup: JSON.stringify(['side_delts', 'traps', 'biceps']), equipment: 'barbell', instructions: 'Pull bar to chin level, elbows high.' },

    // Arms
    { name: 'Barbell Curl', category: 'arms', muscleGroup: JSON.stringify(['biceps']), equipment: 'barbell', instructions: 'Curl bar to shoulders, keep elbows pinned, control down.' },
    { name: 'Hammer Curls', category: 'arms', muscleGroup: JSON.stringify(['biceps', 'brachialis', 'forearms']), equipment: 'dumbbell', instructions: 'Neutral grip, curl to shoulders, squeeze at top.' },
    { name: 'Tricep Pushdowns', category: 'arms', muscleGroup: JSON.stringify(['triceps']), equipment: 'cable', instructions: 'Push rope/bar down, lock elbows, squeeze triceps.' },
    { name: 'Overhead Tricep Extension', category: 'arms', muscleGroup: JSON.stringify(['triceps']), equipment: 'dumbbell', instructions: 'Lower dumbbell behind head, extend arms up.' },
    { name: 'Incline Dumbbell Curl', category: 'arms', muscleGroup: JSON.stringify(['biceps']), equipment: 'dumbbell', instructions: 'Incline bench, curl dumbbells with full stretch.' },
    { name: 'Skull Crushers', category: 'arms', muscleGroup: JSON.stringify(['triceps']), equipment: 'barbell', instructions: 'Lower bar to forehead, extend arms.' },

    // Core
    { name: 'Plank', category: 'core', muscleGroup: JSON.stringify(['abs', 'obliques', 'lower_back']), equipment: 'bodyweight', instructions: 'Hold straight line from head to heels, brace core.' },
    { name: 'Hanging Leg Raises', category: 'core', muscleGroup: JSON.stringify(['lower_abs', 'hip_flexors']), equipment: 'bodyweight', instructions: 'Hang from bar, raise legs to parallel, control down.' },
    { name: 'Russian Twists', category: 'core', muscleGroup: JSON.stringify(['obliques', 'abs']), equipment: 'bodyweight', instructions: 'Sit leaning back, rotate torso side to side.' },
    { name: 'Ab Wheel Rollout', category: 'core', muscleGroup: JSON.stringify(['abs', 'lower_back', 'shoulders']), equipment: 'bodyweight', instructions: 'Roll wheel forward keeping core tight, pull back.' },
    { name: 'Cable Crunches', category: 'core', muscleGroup: JSON.stringify(['abs']), equipment: 'cable', instructions: 'Kneel at cable, crunch down with rope behind head.' },

    // Cardio
    { name: 'Running', category: 'cardio', muscleGroup: JSON.stringify(['legs', 'heart']), equipment: 'bodyweight', instructions: 'Steady state or interval running.' },
    { name: 'Cycling', category: 'cardio', muscleGroup: JSON.stringify(['legs', 'heart']), equipment: 'machine', instructions: 'Stationary or outdoor cycling.' },
    { name: 'Rowing', category: 'cardio', muscleGroup: JSON.stringify(['full_body', 'heart']), equipment: 'machine', instructions: 'Full body rowing machine intervals.' },
    { name: 'Swimming', category: 'cardio', muscleGroup: JSON.stringify(['full_body', 'heart']), equipment: 'bodyweight', instructions: 'Lap swimming for cardio.' },
    { name: 'HIIT', category: 'cardio', muscleGroup: JSON.stringify(['full_body', 'heart']), equipment: 'bodyweight', instructions: 'High intensity interval training.' },
  ];

  for (const exercise of exercises) {
    await prisma.exercise.upsert({
      where: { id: `exercise-${exercise.name.toLowerCase().replace(/\s+/g, '-')}` },
      update: {},
      create: {
        id: `exercise-${exercise.name.toLowerCase().replace(/\s+/g, '-')}`,
        ...exercise,
        profileId: profile.id,
      },
    });
  }
  console.log(`✅ Created ${exercises.length} exercises`);

  // Create exercise configs for default user
  const favoriteExercises = ['Bench Press', 'Deadlift', 'Back Squat', 'Overhead Press', 'Pull-Ups'];
  for (const exName of favoriteExercises) {
    const ex = await prisma.exercise.findFirst({ where: { name: exName } });
    if (ex) {
      await prisma.exerciseConfig.upsert({
        where: { profileId_exerciseId: { profileId: profile.id, exerciseId: ex.id } },
        update: { isFavorite: true },
        create: { profileId: profile.id, exerciseId: ex.id, isFavorite: true },
      });
    }
  }

  // Create sample workouts
  const workouts = [
    {
      name: 'Push Day - Strength',
      description: 'Heavy compound focus for chest, shoulders, triceps',
      date: new Date('2026-11-24T10:00:00'),
      duration: 75,
      volume: 8420,
      rpe: 8.5,
      completed: true,
      exercises: [
        { exerciseName: 'Bench Press', order: 1, sets: 4, reps: 6, weight: 100, restTime: 180, rpe: 9, rir: 1 },
        { exerciseName: 'Incline Dumbbell Press', order: 2, sets: 3, reps: 8, weight: 35, restTime: 120, rpe: 8, rir: 2 },
        { exerciseName: 'Overhead Press', order: 3, sets: 3, reps: 6, weight: 60, restTime: 150, rpe: 8, rir: 2 },
        { exerciseName: 'Lateral Raises', order: 4, sets: 4, reps: 12, weight: 12, restTime: 90, rpe: 7, rir: 3 },
        { exerciseName: 'Tricep Pushdowns', order: 5, sets: 3, reps: 10, weight: 40, restTime: 90, rpe: 8, rir: 2 },
        { exerciseName: 'Overhead Tricep Extension', order: 6, sets: 3, reps: 12, weight: 20, restTime: 90, rpe: 7, rir: 3 },
      ],
    },
    {
      name: 'Pull Day - Hypertrophy',
      description: 'Volume focus for back and biceps',
      date: new Date('2026-11-22T10:00:00'),
      duration: 68,
      volume: 7180,
      rpe: 8,
      completed: true,
      exercises: [
        { exerciseName: 'Deadlift', order: 1, sets: 3, reps: 5, weight: 140, restTime: 240, rpe: 9, rir: 1 },
        { exerciseName: 'Pull-Ups', order: 2, sets: 4, reps: 8, weight: 0, restTime: 120, rpe: 8, rir: 2 },
        { exerciseName: 'Barbell Row', order: 3, sets: 4, reps: 8, weight: 80, restTime: 120, rpe: 8, rir: 2 },
        { exerciseName: 'Face Pulls', order: 4, sets: 3, reps: 15, weight: 20, restTime: 60, rpe: 7, rir: 3 },
        { exerciseName: 'Barbell Curl', order: 5, sets: 3, reps: 10, weight: 40, restTime: 90, rpe: 8, rir: 2 },
        { exerciseName: 'Hammer Curls', order: 6, sets: 3, reps: 12, weight: 16, restTime: 90, rpe: 7, rir: 3 },
      ],
    },
    {
      name: 'Leg Day - Squat Focus',
      description: 'Heavy squats with accessory work',
      date: new Date('2026-11-20T10:00:00'),
      duration: 82,
      volume: 9650,
      rpe: 9,
      completed: true,
      exercises: [
        { exerciseName: 'Back Squat', order: 1, sets: 5, reps: 5, weight: 120, restTime: 240, rpe: 9, rir: 1 },
        { exerciseName: 'Romanian Deadlift', order: 2, sets: 4, reps: 8, weight: 100, restTime: 150, rpe: 8, rir: 2 },
        { exerciseName: 'Leg Press', order: 3, sets: 3, reps: 10, weight: 180, restTime: 120, rpe: 8, rir: 2 },
        { exerciseName: 'Walking Lunges', order: 4, sets: 3, reps: 12, weight: 20, restTime: 90, rpe: 7, rir: 3 },
        { exerciseName: 'Leg Curls', order: 5, sets: 4, reps: 12, weight: 50, restTime: 90, rpe: 8, rir: 2 },
        { exerciseName: 'Plank', order: 6, sets: 3, reps: 1, weight: 0, restTime: 60, rpe: 8, rir: 0 },
      ],
    },
    {
      name: 'Push Day - Volume',
      description: 'Higher rep ranges for hypertrophy',
      date: new Date('2026-11-18T10:00:00'),
      duration: 70,
      volume: 7890,
      rpe: 7.5,
      completed: false,
      exercises: [
        { exerciseName: 'Bench Press', order: 1, sets: 4, reps: 10, weight: 80, restTime: 120, rpe: 8, rir: 2 },
        { exerciseName: 'Incline Dumbbell Press', order: 2, sets: 4, reps: 12, weight: 28, restTime: 90, rpe: 7, rir: 3 },
        { exerciseName: 'Cable Flyes', order: 3, sets: 3, reps: 15, weight: 25, restTime: 90, rpe: 7, rir: 3 },
        { exerciseName: 'Overhead Press', order: 4, sets: 3, reps: 10, weight: 50, restTime: 120, rpe: 8, rir: 2 },
        { exerciseName: 'Lateral Raises', order: 5, sets: 4, reps: 15, weight: 10, restTime: 60, rpe: 7, rir: 3 },
        { exerciseName: 'Tricep Pushdowns', order: 6, sets: 4, reps: 12, weight: 35, restTime: 60, rpe: 8, rir: 2 },
      ],
    },
  ];

  for (const workout of workouts) {
    const exMap: Record<string, string> = {};
    for (const ex of workout.exercises) {
      const exercise = await prisma.exercise.findFirst({ where: { name: ex.exerciseName } });
      if (exercise) exMap[ex.exerciseName] = exercise.id;
    }

    await prisma.workout.create({
      data: {
        name: workout.name,
        description: workout.description,
        date: workout.date,
        duration: workout.duration,
        volume: workout.volume,
        rpe: workout.rpe,
        completed: workout.completed,
        profileId: profile.id,
        exercises: {
          create: workout.exercises.map((ex) => ({
            order: ex.order,
            sets: ex.sets,
            reps: ex.reps,
            weight: ex.weight,
            restTime: ex.restTime,
            rir: ex.rir,
            rpe: ex.rpe,
            exerciseId: exMap[ex.exerciseName]!,
          })),
        },
      },
    });
    console.log(`✅ Created workout: ${workout.name}`);
  }

  // Create sample meals
  const meals = [
    {
      name: 'Breakfast - Protein Oats',
      type: 'breakfast',
      date: new Date('2026-11-25T07:30:00'),
      calories: 520,
      protein: 42,
      carbs: 58,
      fat: 16,
      fiber: 8,
      foods: [
        { name: 'Rolled Oats', amount: 80, unit: 'g', calories: 304, protein: 10.4, carbs: 51.2, fat: 5.6, fiber: 8 },
        { name: 'Whey Protein', amount: 30, unit: 'g', calories: 120, protein: 24, carbs: 2, fat: 2, fiber: 0 },
        { name: 'Banana', amount: 100, unit: 'g', calories: 89, protein: 1.1, carbs: 22.8, fat: 0.3, fiber: 2.6 },
        { name: 'Almond Butter', amount: 15, unit: 'g', calories: 88, protein: 2.1, carbs: 2.6, fat: 8, fiber: 1 },
      ],
    },
    {
      name: 'Pre-Workout',
      type: 'pre_workout',
      date: new Date('2026-11-25T09:30:00'),
      calories: 280,
      protein: 25,
      carbs: 35,
      fat: 6,
      fiber: 1,
      foods: [
        { name: 'Greek Yogurt (0%)', amount: 150, unit: 'g', calories: 90, protein: 15, carbs: 5, fat: 0.4, fiber: 0 },
        { name: 'Honey', amount: 20, unit: 'g', calories: 61, protein: 0, carbs: 17, fat: 0, fiber: 0 },
        { name: 'Creatine Monohydrate', amount: 5, unit: 'g', calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 },
        { name: 'Banana', amount: 80, unit: 'g', calories: 71, protein: 0.9, carbs: 18.3, fat: 0.2, fiber: 2 },
      ],
    },
    {
      name: 'Post-Workout Shake',
      type: 'post_workout',
      date: new Date('2026-11-25T11:30:00'),
      calories: 380,
      protein: 40,
      carbs: 45,
      fat: 4,
      fiber: 2,
      foods: [
        { name: 'Whey Protein', amount: 40, unit: 'g', calories: 160, protein: 32, carbs: 3, fat: 2, fiber: 0 },
        { name: 'Dextrose', amount: 30, unit: 'g', calories: 110, protein: 0, carbs: 30, fat: 0, fiber: 0 },
        { name: 'Almond Milk (unsweetened)', amount: 250, unit: 'ml', calories: 30, protein: 1, carbs: 1, fat: 2.5, fiber: 0 },
        { name: 'Frozen Berries', amount: 80, unit: 'g', calories: 42, protein: 0.6, carbs: 9, fat: 0.3, fiber: 2 },
      ],
    },
    {
      name: 'Lunch - Chicken Rice Bowl',
      type: 'lunch',
      date: new Date('2026-11-25T13:00:00'),
      calories: 680,
      protein: 48,
      carbs: 72,
      fat: 22,
      fiber: 6,
      foods: [
        { name: 'Chicken Breast', amount: 180, unit: 'g', calories: 295, protein: 55, carbs: 0, fat: 6.5, fiber: 0 },
        { name: 'White Rice (cooked)', amount: 200, unit: 'g', calories: 260, protein: 5.4, carbs: 57, fat: 0.6, fiber: 0.8 },
        { name: 'Broccoli', amount: 150, unit: 'g', calories: 51, protein: 4.2, carbs: 10, fat: 0.5, fiber: 3.9 },
        { name: 'Olive Oil', amount: 15, unit: 'ml', calories: 133, protein: 0, carbs: 0, fat: 15, fiber: 0 },
      ],
    },
    {
      name: 'Snack - Protein Bar',
      type: 'snack',
      date: new Date('2026-11-25T16:00:00'),
      calories: 220,
      protein: 20,
      carbs: 22,
      fat: 7,
      fiber: 3,
      foods: [
        { name: 'Protein Bar', amount: 60, unit: 'g', calories: 220, protein: 20, carbs: 22, fat: 7, fiber: 3 },
      ],
    },
    {
      name: 'Dinner - Salmon Sweet Potato',
      type: 'dinner',
      date: new Date('2026-11-25T19:00:00'),
      calories: 620,
      protein: 42,
      carbs: 48,
      fat: 28,
      fiber: 7,
      foods: [
        { name: 'Salmon', amount: 180, unit: 'g', calories: 367, protein: 39, carbs: 0, fat: 22, fiber: 0 },
        { name: 'Sweet Potato', amount: 200, unit: 'g', calories: 172, protein: 3.2, carbs: 40, fat: 0.2, fiber: 6 },
        { name: 'Asparagus', amount: 150, unit: 'g', calories: 30, protein: 3.4, carbs: 6, fat: 0.2, fiber: 3 },
        { name: 'Butter', amount: 10, unit: 'g', calories: 72, protein: 0.1, carbs: 0, fat: 8, fiber: 0 },
      ],
    },
  ];

  for (const meal of meals) {
    const { foods, ...mealData } = meal;
    await prisma.meal.create({
      data: {
        ...mealData,
        profileId: profile.id,
        foods: {
          create: foods,
        },
      },
    });
    console.log(`✅ Created meal: ${meal.name}`);
  }

  // Create sample measurements
  const measurements = [
    { date: new Date('2026-10-01'), weight: 85.2, bodyFat: 16.5, chest: 104, waist: 88, hips: 98, bicep: 34, thigh: 56 },
    { date: new Date('2026-10-15'), weight: 84.5, bodyFat: 15.8, chest: 105, waist: 87, hips: 98, bicep: 34.5, thigh: 56.5 },
    { date: new Date('2026-11-01'), weight: 83.2, bodyFat: 15.2, chest: 106, waist: 85, hips: 99, bicep: 35, thigh: 57 },
    { date: new Date('2026-11-15'), weight: 82.5, bodyFat: 14.2, chest: 107, waist: 84, hips: 99, bicep: 35.5, thigh: 57.5 },
  ];

  for (const m of measurements) {
    await prisma.measurement.create({
      data: { ...m, profileId: profile.id },
    });
  }
  console.log(`✅ Created ${measurements.length} measurements`);

  // Create sample cardio sessions
  const cardioSessions = [
    { type: 'running', name: 'Morning Run', date: new Date('2026-11-24T06:30:00'), duration: 2700, distance: 7.2, calories: 580, avgHeartRate: 148, maxHeartRate: 168, pace: 6.25, completed: true },
    { type: 'cycling', name: 'Evening Ride', date: new Date('2026-11-22T18:00:00'), duration: 3600, distance: 22.5, calories: 520, avgHeartRate: 135, maxHeartRate: 158, pace: 3.87, completed: true },
    { type: 'rowing', name: 'HIIT Rowing', date: new Date('2026-11-20T07:00:00'), duration: 1500, distance: 5.0, calories: 340, avgHeartRate: 162, maxHeartRate: 178, pace: 2.0, completed: true },
    { type: 'running', name: 'Long Run', date: new Date('2026-11-18T06:00:00'), duration: 4500, distance: 13.5, calories: 1020, avgHeartRate: 142, maxHeartRate: 165, pace: 5.55, completed: false },
    { type: 'cycling', name: 'Hill Intervals', date: new Date('2026-11-16T18:00:00'), duration: 2400, distance: 15.2, calories: 480, avgHeartRate: 155, maxHeartRate: 172, pace: 3.95, completed: true },
  ];

  for (const cs of cardioSessions) {
    await prisma.cardioSession.create({ data: { ...cs, profileId: profile.id } });
  }
  console.log(`✅ Created ${cardioSessions.length} cardio sessions`);

  // Create sample steps entries (last 14 days)
  for (let i = 13; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    date.setHours(0, 0, 0, 0);
    await prisma.stepsEntry.upsert({
      where: { profileId_date: { profileId: profile.id, date } },
      update: {},
      create: {
        profileId: profile.id,
        date,
        steps: 8000 + Math.floor(Math.random() * 5000),
        goal: 10000,
      },
    });
  }
  console.log('✅ Created steps entries');

  // Create sample water entries (last 14 days)
  for (let i = 13; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    date.setHours(0, 0, 0, 0);
    await prisma.waterEntry.upsert({
      where: { profileId_date: { profileId: profile.id, date } },
      update: {},
      create: {
        profileId: profile.id,
        date,
        amount: 2.5 + Math.random() * 1.5,
        goal: 3.5,
      },
    });
  }
  console.log('✅ Created water entries');

  // Create sample sleep entries (last 14 days)
  for (let i = 13; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    date.setHours(0, 0, 0, 0);

    const bedTime = new Date(date);
    bedTime.setHours(22, 30, 0, 0);
    bedTime.setDate(bedTime.getDate() - 1);

    const wakeTime = new Date(date);
    wakeTime.setHours(6, 30, 0, 0);

    const duration = 7.5 + (Math.random() - 0.5);
    await prisma.sleepEntry.upsert({
      where: { profileId_date: { profileId: profile.id, date } },
      update: {},
      create: {
        profileId: profile.id,
        date,
        bedTime,
        wakeTime,
        duration,
        quality: Math.floor(Math.random() * 4) + 7,
        deepSleep: 1.5 + Math.random(),
        remSleep: 1.5 + Math.random(),
        lightSleep: 4 + Math.random(),
        awakeTime: 0.2 + Math.random() * 0.3,
        hrv: 50 + Math.floor(Math.random() * 20),
        rhr: 55 + Math.floor(Math.random() * 10),
      },
    });
  }
  console.log('✅ Created sleep entries');

  // Create sample habits
  const habits = [
    { name: 'Morning Walk', description: '30 min walk after waking', frequency: 'daily', targetCount: 1, unit: 'times', color: '#22C55E', icon: 'Footprints', isActive: true, reminderTime: '07:00' },
    { name: 'Drink 3L Water', description: 'Stay hydrated throughout the day', frequency: 'daily', targetCount: 3, unit: 'liters', color: '#3B82F6', icon: 'Droplets', isActive: true, reminderTime: '09:00' },
    { name: 'Sleep by 10:30 PM', description: 'Consistent sleep schedule', frequency: 'daily', targetCount: 1, unit: 'times', color: '#8B5CF6', icon: 'Moon', isActive: true, reminderTime: '22:00' },
    { name: 'Hit Protein Target', description: '180g protein daily', frequency: 'daily', targetCount: 180, unit: 'g', color: '#EF4444', icon: 'Target', isActive: true },
    { name: 'No Phone in Bed', description: 'Better sleep hygiene', frequency: 'daily', targetCount: 1, unit: 'times', color: '#F59E0B', icon: 'Smartphone', isActive: true },
    { name: 'Stretch Session', description: '15 min mobility work', frequency: 'weekly', targetCount: 3, unit: 'times', color: '#22C55E', icon: 'Activity', isActive: true },
    { name: 'Creatine', description: '5g daily', frequency: 'daily', targetCount: 5, unit: 'g', color: '#8B5CF6', icon: 'Pill', isActive: true, reminderTime: '08:00' },
  ];

  for (const habit of habits) {
    const created = await prisma.habit.create({ data: { ...habit, profileId: profile.id } });

    // Add some completions for the last 14 days
    for (let i = 13; i >= 0; i--) {
      if (Math.random() > 0.3) { // 70% completion rate
        const date = new Date();
        date.setDate(date.getDate() - i);
        date.setHours(0, 0, 0, 0);
        await prisma.habitCompletion.upsert({
          where: { habitId_date: { habitId: created.id, date } },
          update: {},
          create: { habitId: created.id, date, count: habit.targetCount },
        });
      }
    }
  }
  console.log(`✅ Created ${habits.length} habits with completions`);

  // Create sample creatine entries (last 14 days)
  for (let i = 13; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    date.setHours(0, 0, 0, 0);
    await prisma.creatineEntry.upsert({
      where: { profileId_date: { profileId: profile.id, date } },
      update: {},
      create: { profileId: profile.id, date, amount: 5, taken: Math.random() > 0.1 },
    });
  }
  console.log('✅ Created creatine entries');

  // Create sample daily check-ins (last 14 days)
  for (let i = 13; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    date.setHours(0, 0, 0, 0);

    const mood = Math.floor(Math.random() * 3) + 7;
    const energy = Math.floor(Math.random() * 3) + 6;
    const stress = Math.floor(Math.random() * 4) + 3;
    const soreness = Math.floor(Math.random() * 3) + 2;
    const motivation = Math.floor(Math.random() * 3) + 7;
    const appetite = Math.floor(Math.random() * 3) + 6;
    const digestion = Math.floor(Math.random() * 3) + 7;
    const readinessScore = Math.round(((mood + energy + (10 - stress) + (10 - soreness) + motivation + appetite + digestion) / 70) * 100);

    await prisma.dailyCheckIn.upsert({
      where: { profileId_date: { profileId: profile.id, date } },
      update: {},
      create: {
        profileId: profile.id,
        date,
        mood,
        energy,
        stress,
        soreness,
        motivation,
        appetite,
        digestion,
        readinessScore,
      },
    });
  }
  console.log('✅ Created daily check-ins');

  // Create sample social meals
  const socialMeals = [
    { name: 'Birthday Dinner', date: new Date('2026-11-20T19:00:00'), estimatedCalories: 1200, estimatedProtein: 50, estimatedCarbs: 120, estimatedFat: 55, location: 'Steakhouse', isCheatMeal: true, notes: 'Ribeye + wine + dessert' },
    { name: 'Team Lunch', date: new Date('2026-11-15T12:30:00'), estimatedCalories: 800, estimatedProtein: 40, estimatedCarbs: 90, estimatedFat: 30, location: 'Office cafeteria', isCheatMeal: false, notes: 'Grilled chicken + salad' },
    { name: 'Weekend Brunch', date: new Date('2026-11-10T10:00:00'), estimatedCalories: 900, estimatedProtein: 35, estimatedCarbs: 100, estimatedFat: 40, location: 'Cafe', isCheatMeal: true, notes: 'Eggs benedict + mimosa' },
  ];

  for (const sm of socialMeals) {
    await prisma.socialMeal.create({ data: { ...sm, profileId: profile.id } });
  }
  console.log(`✅ Created ${socialMeals.length} social meals`);

  // Create sample recipes
  const recipes = [
    {
      name: 'High Protein Overnight Oats',
      description: 'Make ahead breakfast with 40g+ protein',
      instructions: 'Mix oats, protein powder, chia seeds, and milk. Refrigerate overnight. Top with berries in morning.',
      servings: 1,
      prepTime: 5,
      cookTime: 0,
      foods: [
        { foodName: 'Oats (rolled)', amount: 60, unit: 'g' },
        { foodName: 'Whey Protein Isolate', amount: 30, unit: 'g' },
        { foodName: 'Chia Seeds', amount: 15, unit: 'g' },
        { foodName: 'Almond Milk (unsweetened)', amount: 200, unit: 'ml' },
        { foodName: 'Blueberries', amount: 80, unit: 'g' },
      ],
    },
    {
      name: 'Post-Workout Recovery Bowl',
      description: 'Fast carbs + protein for optimal recovery',
      instructions: 'Cook rice. Mix with chicken, veggies, and sauce. Great for meal prep.',
      servings: 2,
      prepTime: 10,
      cookTime: 20,
      foods: [
        { foodName: 'Chicken Breast', amount: 200, unit: 'g' },
        { foodName: 'White Rice (cooked)', amount: 300, unit: 'g' },
        { foodName: 'Broccoli', amount: 150, unit: 'g' },
        { foodName: 'Olive Oil', amount: 10, unit: 'ml' },
      ],
    },
    {
      name: 'Indian Thali (Veg)',
      description: 'Balanced vegetarian meal with dal, sabzi, roti, rice',
      instructions: 'Cook dal and sabzi separately. Serve with roti, rice, raita, and pickle.',
      servings: 1,
      prepTime: 15,
      cookTime: 30,
      foods: [
        { foodName: 'Dal Makhani', amount: 150, unit: 'g' },
        { foodName: 'Aloo Gobi (Potato Cauliflower)', amount: 150, unit: 'g' },
        { foodName: 'Roti (Whole Wheat)', amount: 80, unit: 'g' },
        { foodName: 'Jeera Rice (Cumin Rice)', amount: 150, unit: 'g' },
        { foodName: 'Raita (Cucumber Yogurt)', amount: 100, unit: 'g' },
        { foodName: 'Pickle (Mango)', amount: 15, unit: 'g' },
      ],
    },
    {
      name: 'Protein Pancakes',
      description: 'Fluffy high-protein pancakes',
      instructions: 'Blend all ingredients. Cook on non-stick pan. Top with fruit and honey.',
      servings: 2,
      prepTime: 5,
      cookTime: 10,
      foods: [
        { foodName: 'Oats (rolled)', amount: 60, unit: 'g' },
        { foodName: 'Eggs', amount: 100, unit: 'g' },
        { foodName: 'Cottage Cheese (2%)', amount: 100, unit: 'g' },
        { foodName: 'Baking Powder', amount: 5, unit: 'g' },
        { foodName: 'Banana', amount: 100, unit: 'g' },
      ],
    },
    {
      name: 'Chicken Biryani Bowl (High Protein)',
      description: 'Macro-friendly biryani with extra chicken',
      instructions: 'Marinate chicken with spices. Cook with rice. Layer and steam.',
      servings: 3,
      prepTime: 20,
      cookTime: 40,
      foods: [
        { foodName: 'Chicken Breast', amount: 300, unit: 'g' },
        { foodName: 'Biryani (Chicken)', amount: 400, unit: 'g' },
        { foodName: 'Raita (Cucumber Yogurt)', amount: 150, unit: 'g' },
        { foodName: 'Mint Coriander Chutney', amount: 30, unit: 'g' },
      ],
    },
  ];

  const foodMap: Record<string, string> = {};
  const allFoods = await prisma.food.findMany();
  for (const f of allFoods) {
    foodMap[f.name] = f.id;
  }

  for (const recipe of recipes) {
    const { foods, ...recipeData } = recipe;
    await prisma.recipe.create({
      data: {
        ...recipeData,
        profileId: profile.id,
        foods: {
          create: foods.map((f, idx) => ({
            foodId: foodMap[f.foodName],
            amount: f.amount,
            unit: f.unit,
            order: idx,
          })),
        },
      },
    });
    console.log(`✅ Created recipe: ${recipe.name}`);
  }

  // Create sample food favorites
  const favoriteFoodNames = [
    'Chicken Breast',
    'Whey Protein Isolate',
    'White Rice (cooked)',
    'Eggs',
    'Greek Yogurt (0%)',
    'Banana',
    'Olive Oil',
    'Broccoli',
    'Salmon',
    'Paneer (Raw)',
    'Chana Masala (Chickpea Curry)',
    'Roti (Whole Wheat)',
  ];

  for (const foodName of favoriteFoodNames) {
    const food = await prisma.food.findFirst({ where: { name: foodName } });
    if (food) {
      await prisma.foodFavorite.upsert({
        where: { profileId_foodId: { profileId: profile.id, foodId: food.id } },
        update: {},
        create: { profileId: profile.id, foodId: food.id },
      });
    }
  }
  console.log(`✅ Created ${favoriteFoodNames.length} food favorites`);

  // Create settings
  await prisma.settings.upsert({
    where: { profileId: profile.id },
    update: {},
    create: {
      profileId: profile.id,
      theme: 'dark',
      units: 'metric',
      language: 'en',
      notifications: true,
      autoBackup: false,
    },
  });
  console.log('✅ Created settings');

  // Create workout routine templates
  const exerciseMap: Record<string, string> = {};
  const allExercises = await prisma.exercise.findMany();
  for (const ex of allExercises) {
    exerciseMap[ex.name] = ex.id;
  }

  const routineTemplates = [
    {
      name: 'Push/Pull/Legs - Push A',
      description: 'Push Day A - Strength focus for chest, shoulders, triceps',
      type: 'push_pull_legs',
      isTemplate: true,
      exercises: [
        { exerciseName: 'Bench Press', order: 1, sets: 4, reps: '6-8', restTime: 180, rpe: 8.5 },
        { exerciseName: 'Incline Dumbbell Press', order: 2, sets: 3, reps: '8-10', restTime: 120, rpe: 8 },
        { exerciseName: 'Overhead Press', order: 3, sets: 3, reps: '6-8', restTime: 150, rpe: 8 },
        { exerciseName: 'Lateral Raises', order: 4, sets: 4, reps: '12-15', restTime: 90, rpe: 7 },
        { exerciseName: 'Tricep Pushdowns', order: 5, sets: 3, reps: '10-12', restTime: 90, rpe: 8 },
        { exerciseName: 'Overhead Tricep Extension', order: 6, sets: 3, reps: '12-15', restTime: 90, rpe: 7 },
      ],
    },
    {
      name: 'Push/Pull/Legs - Pull A',
      description: 'Pull Day A - Strength focus for back, biceps, rear delts',
      type: 'push_pull_legs',
      isTemplate: true,
      exercises: [
        { exerciseName: 'Deadlift', order: 1, sets: 3, reps: '5', restTime: 240, rpe: 9 },
        { exerciseName: 'Pull-Ups', order: 2, sets: 4, reps: '8-10', restTime: 120, rpe: 8 },
        { exerciseName: 'Barbell Row', order: 3, sets: 4, reps: '8-10', restTime: 120, rpe: 8 },
        { exerciseName: 'Face Pulls', order: 4, sets: 3, reps: '15-20', restTime: 60, rpe: 7 },
        { exerciseName: 'Barbell Curl', order: 5, sets: 3, reps: '10-12', restTime: 90, rpe: 8 },
        { exerciseName: 'Hammer Curls', order: 6, sets: 3, reps: '12-15', restTime: 90, rpe: 7 },
      ],
    },
    {
      name: 'Push/Pull/Legs - Legs A',
      description: 'Leg Day A - Squat focus for quads, glutes, hamstrings',
      type: 'push_pull_legs',
      isTemplate: true,
      exercises: [
        { exerciseName: 'Back Squat', order: 1, sets: 5, reps: '5', restTime: 240, rpe: 9 },
        { exerciseName: 'Romanian Deadlift', order: 2, sets: 4, reps: '8-10', restTime: 150, rpe: 8 },
        { exerciseName: 'Leg Press', order: 3, sets: 3, reps: '10-12', restTime: 120, rpe: 8 },
        { exerciseName: 'Walking Lunges', order: 4, sets: 3, reps: '12-15', restTime: 90, rpe: 7 },
        { exerciseName: 'Leg Curls', order: 5, sets: 4, reps: '12-15', restTime: 90, rpe: 8 },
        { exerciseName: 'Plank', order: 6, sets: 3, reps: '45-60s', restTime: 60, rpe: 8 },
      ],
    },
    {
      name: 'Upper/Lower - Upper A',
      description: 'Upper Body A - Balanced push/pull for strength',
      type: 'upper_lower',
      isTemplate: true,
      exercises: [
        { exerciseName: 'Bench Press', order: 1, sets: 4, reps: '6-8', restTime: 180, rpe: 8.5 },
        { exerciseName: 'Pull-Ups', order: 2, sets: 4, reps: '8-10', restTime: 120, rpe: 8 },
        { exerciseName: 'Overhead Press', order: 3, sets: 3, reps: '6-8', restTime: 150, rpe: 8 },
        { exerciseName: 'Barbell Row', order: 4, sets: 4, reps: '8-10', restTime: 120, rpe: 8 },
        { exerciseName: 'Lateral Raises', order: 5, sets: 3, reps: '12-15', restTime: 90, rpe: 7 },
        { exerciseName: 'Face Pulls', order: 6, sets: 3, reps: '15-20', restTime: 60, rpe: 7 },
        { exerciseName: 'Barbell Curl', order: 7, sets: 3, reps: '10-12', restTime: 90, rpe: 8 },
        { exerciseName: 'Tricep Pushdowns', order: 8, sets: 3, reps: '10-12', restTime: 90, rpe: 8 },
      ],
    },
    {
      name: 'Upper/Lower - Lower A',
      description: 'Lower Body A - Squat and hinge pattern focus',
      type: 'upper_lower',
      isTemplate: true,
      exercises: [
        { exerciseName: 'Back Squat', order: 1, sets: 4, reps: '6-8', restTime: 240, rpe: 8.5 },
        { exerciseName: 'Romanian Deadlift', order: 2, sets: 4, reps: '8-10', restTime: 150, rpe: 8 },
        { exerciseName: 'Leg Press', order: 3, sets: 3, reps: '10-12', restTime: 120, rpe: 8 },
        { exerciseName: 'Bulgarian Split Squat', order: 4, sets: 3, reps: '10-12', restTime: 90, rpe: 8 },
        { exerciseName: 'Leg Curls', order: 5, sets: 4, reps: '12-15', restTime: 90, rpe: 8 },
        { exerciseName: 'Hip Thrusts', order: 6, sets: 3, reps: '10-12', restTime: 120, rpe: 8 },
        { exerciseName: 'Plank', order: 7, sets: 3, reps: '45-60s', restTime: 60, rpe: 8 },
      ],
    },
    {
      name: 'Full Body A',
      description: 'Full Body Workout A - Compound movements for overall strength',
      type: 'full_body',
      isTemplate: true,
      exercises: [
        { exerciseName: 'Back Squat', order: 1, sets: 3, reps: '6-8', restTime: 240, rpe: 8.5 },
        { exerciseName: 'Bench Press', order: 2, sets: 3, reps: '6-8', restTime: 180, rpe: 8.5 },
        { exerciseName: 'Deadlift', order: 3, sets: 3, reps: '5', restTime: 240, rpe: 9 },
        { exerciseName: 'Overhead Press', order: 4, sets: 3, reps: '6-8', restTime: 150, rpe: 8 },
        { exerciseName: 'Barbell Row', order: 5, sets: 3, reps: '8-10', restTime: 120, rpe: 8 },
        { exerciseName: 'Pull-Ups', order: 6, sets: 3, reps: '8-10', restTime: 120, rpe: 8 },
        { exerciseName: 'Plank', order: 7, sets: 3, reps: '45-60s', restTime: 60, rpe: 8 },
      ],
    },
    {
      name: 'Full Body B',
      description: 'Full Body Workout B - Alternate compound movements',
      type: 'full_body',
      isTemplate: true,
      exercises: [
        { exerciseName: 'Romanian Deadlift', order: 1, sets: 3, reps: '8-10', restTime: 180, rpe: 8.5 },
        { exerciseName: 'Incline Dumbbell Press', order: 2, sets: 3, reps: '8-10', restTime: 120, rpe: 8 },
        { exerciseName: 'Pull-Ups', order: 3, sets: 3, reps: '8-10', restTime: 120, rpe: 8 },
        { exerciseName: 'Overhead Press', order: 4, sets: 3, reps: '6-8', restTime: 150, rpe: 8 },
        { exerciseName: 'Bulgarian Split Squat', order: 5, sets: 3, reps: '10-12', restTime: 90, rpe: 8 },
        { exerciseName: 'Face Pulls', order: 6, sets: 3, reps: '15-20', restTime: 60, rpe: 7 },
        { exerciseName: 'Hanging Leg Raises', order: 7, sets: 3, reps: '10-12', restTime: 90, rpe: 8 },
      ],
    },
  ];

  for (const routine of routineTemplates) {
    await prisma.workoutRoutine.create({
      data: {
        name: routine.name,
        description: routine.description,
        type: routine.type,
        isTemplate: routine.isTemplate,
        profileId: profile.id,
        exercises: {
          create: routine.exercises.map((ex) => ({
            order: ex.order,
            sets: ex.sets,
            reps: ex.reps,
            restTime: ex.restTime,
            rpe: ex.rpe,
            exerciseId: exerciseMap[ex.exerciseName]!,
          })),
        },
      },
    });
    console.log(`✅ Created routine template: ${routine.name}`);
  }

  // Create a sample active workout session (in progress)
  const activeSession = await prisma.workoutSession.create({
    data: {
      name: 'Push Day - Strength',
      description: 'Heavy compound focus for chest, shoulders, triceps',
      date: new Date(),
      startTime: new Date(Date.now() - 30 * 60 * 1000), // Started 30 minutes ago
      status: 'active',
      profileId: profile.id,
      routineId: (await prisma.workoutRoutine.findFirst({ where: { name: 'Push/Pull/Legs - Push A' } }))?.id,
      exercises: {
        create: [
          {
            order: 1,
            exerciseId: exerciseMap['Bench Press']!,
            notes: 'Focus on controlled eccentric',
            sets: {
              create: [
                { setNumber: 1, weight: 60, reps: 8, rir: 3, rpe: 7, isWarmup: true, completed: true, completedAt: new Date() },
                { setNumber: 2, weight: 80, reps: 6, rir: 2, rpe: 8, isWarmup: true, completed: true, completedAt: new Date() },
                { setNumber: 3, weight: 100, reps: 6, rir: 1, rpe: 9, isWarmup: false, completed: true, completedAt: new Date() },
                { setNumber: 4, weight: 100, reps: 5, rir: 1, rpe: 9, isWarmup: false, completed: true, completedAt: new Date() },
                { setNumber: 5, weight: 100, reps: 0, rir: 0, rpe: 0, isWarmup: false, completed: false },
              ],
            },
          },
          {
            order: 2,
            exerciseId: exerciseMap['Incline Dumbbell Press']!,
            notes: '30 degree incline',
            sets: {
              create: [
                { setNumber: 1, weight: 20, reps: 10, rir: 3, rpe: 7, isWarmup: true, completed: true, completedAt: new Date() },
                { setNumber: 2, weight: 30, reps: 8, rir: 2, rpe: 8, isWarmup: false, completed: true, completedAt: new Date() },
                { setNumber: 3, weight: 35, reps: 8, rir: 2, rpe: 8, isWarmup: false, completed: false },
                { setNumber: 4, weight: 35, reps: 0, rir: 0, rpe: 0, isWarmup: false, completed: false },
              ],
            },
          },
          {
            order: 3,
            exerciseId: exerciseMap['Overhead Press']!,
            notes: 'Standing, strict form',
            sets: {
              create: [
                { setNumber: 1, weight: 35, reps: 8, rir: 3, rpe: 7, isWarmup: true, completed: true, completedAt: new Date() },
                { setNumber: 2, weight: 50, reps: 6, rir: 2, rpe: 8, isWarmup: false, completed: false },
                { setNumber: 3, weight: 50, reps: 0, rir: 0, rpe: 0, isWarmup: false, completed: false },
              ],
            },
          },
          {
            order: 4,
            exerciseId: exerciseMap['Lateral Raises']!,
            notes: 'Control tempo, no momentum',
            sets: {
              create: [
                { setNumber: 1, weight: 10, reps: 12, rir: 3, rpe: 7, isWarmup: false, completed: false },
                { setNumber: 2, weight: 10, reps: 0, rir: 0, rpe: 0, isWarmup: false, completed: false },
                { setNumber: 3, weight: 10, reps: 0, rir: 0, rpe: 0, isWarmup: false, completed: false },
                { setNumber: 4, weight: 10, reps: 0, rir: 0, rpe: 0, isWarmup: false, completed: false },
              ],
            },
          },
        ],
      },
    },
  });
  console.log(`✅ Created active workout session: ${activeSession.name}`);

  // Create completed workout sessions
  const completedSessions = [
    {
      name: 'Push Day - Strength',
      description: 'Heavy compound focus for chest, shoulders, triceps',
      date: new Date('2026-11-24T10:00:00'),
      startTime: new Date('2026-11-24T10:00:00'),
      endTime: new Date('2026-11-24T11:15:00'),
      duration: 75,
      volume: 8420,
      rpe: 8.5,
      completed: true,
      status: 'completed',
      routineId: (await prisma.workoutRoutine.findFirst({ where: { name: 'Push/Pull/Legs - Push A' } }))?.id,
      exercises: [
        { exerciseName: 'Bench Press', order: 1, sets: [{ setNumber: 1, weight: 60, reps: 8, rir: 3, rpe: 7, isWarmup: true }, { setNumber: 2, weight: 80, reps: 6, rir: 2, rpe: 8, isWarmup: true }, { setNumber: 3, weight: 100, reps: 6, rir: 1, rpe: 9, isWarmup: false }, { setNumber: 4, weight: 100, reps: 5, rir: 1, rpe: 9, isWarmup: false }] },
        { exerciseName: 'Incline Dumbbell Press', order: 2, sets: [{ setNumber: 1, weight: 20, reps: 10, rir: 3, rpe: 7, isWarmup: true }, { setNumber: 2, weight: 30, reps: 8, rir: 2, rpe: 8, isWarmup: false }, { setNumber: 3, weight: 35, reps: 8, rir: 2, rpe: 8, isWarmup: false }] },
        { exerciseName: 'Overhead Press', order: 3, sets: [{ setNumber: 1, weight: 35, reps: 8, rir: 3, rpe: 7, isWarmup: true }, { setNumber: 2, weight: 50, reps: 6, rir: 2, rpe: 8, isWarmup: false }, { setNumber: 3, weight: 60, reps: 6, rir: 1, rpe: 9, isWarmup: false }] },
        { exerciseName: 'Lateral Raises', order: 4, sets: [{ setNumber: 1, weight: 12, reps: 12, rir: 3, rpe: 7, isWarmup: false }, { setNumber: 2, weight: 12, reps: 15, rir: 3, rpe: 7, isWarmup: false }, { setNumber: 3, weight: 10, reps: 15, rir: 3, rpe: 7, isWarmup: false }, { setNumber: 4, weight: 10, reps: 12, rir: 3, rpe: 7, isWarmup: false }] },
        { exerciseName: 'Tricep Pushdowns', order: 5, sets: [{ setNumber: 1, weight: 40, reps: 10, rir: 2, rpe: 8, isWarmup: false }, { setNumber: 2, weight: 40, reps: 10, rir: 2, rpe: 8, isWarmup: false }, { setNumber: 3, weight: 40, reps: 8, rir: 3, rpe: 8, isWarmup: false }] },
        { exerciseName: 'Overhead Tricep Extension', order: 6, sets: [{ setNumber: 1, weight: 20, reps: 12, rir: 3, rpe: 7, isWarmup: false }, { setNumber: 2, weight: 20, reps: 12, rir: 3, rpe: 7, isWarmup: false }, { setNumber: 3, weight: 18, reps: 15, rir: 3, rpe: 7, isWarmup: false }] },
      ],
    },
    {
      name: 'Pull Day - Hypertrophy',
      description: 'Volume focus for back and biceps',
      date: new Date('2026-11-22T10:00:00'),
      startTime: new Date('2026-11-22T10:00:00'),
      endTime: new Date('2026-11-22T11:08:00'),
      duration: 68,
      volume: 7180,
      rpe: 8,
      completed: true,
      status: 'completed',
      routineId: (await prisma.workoutRoutine.findFirst({ where: { name: 'Push/Pull/Legs - Pull A' } }))?.id,
      exercises: [
        { exerciseName: 'Deadlift', order: 1, sets: [{ setNumber: 1, weight: 100, reps: 5, rir: 3, rpe: 7, isWarmup: true }, { setNumber: 2, weight: 120, reps: 5, rir: 2, rpe: 8, isWarmup: true }, { setNumber: 3, weight: 140, reps: 5, rir: 1, rpe: 9, isWarmup: false }] },
        { exerciseName: 'Pull-Ups', order: 2, sets: [{ setNumber: 1, weight: 0, reps: 10, rir: 2, rpe: 8, isWarmup: false }, { setNumber: 2, weight: 0, reps: 8, rir: 2, rpe: 8, isWarmup: false }, { setNumber: 3, weight: 0, reps: 8, rir: 2, rpe: 8, isWarmup: false }, { setNumber: 4, weight: 0, reps: 6, rir: 3, rpe: 8, isWarmup: false }] },
        { exerciseName: 'Barbell Row', order: 3, sets: [{ setNumber: 1, weight: 60, reps: 8, rir: 3, rpe: 7, isWarmup: true }, { setNumber: 2, weight: 80, reps: 8, rir: 2, rpe: 8, isWarmup: false }, { setNumber: 3, weight: 80, reps: 8, rir: 2, rpe: 8, isWarmup: false }, { setNumber: 4, weight: 75, reps: 10, rir: 2, rpe: 8, isWarmup: false }] },
        { exerciseName: 'Face Pulls', order: 4, sets: [{ setNumber: 1, weight: 20, reps: 15, rir: 3, rpe: 7, isWarmup: false }, { setNumber: 2, weight: 20, reps: 18, rir: 3, rpe: 7, isWarmup: false }, { setNumber: 3, weight: 18, reps: 20, rir: 3, rpe: 7, isWarmup: false }] },
        { exerciseName: 'Barbell Curl', order: 5, sets: [{ setNumber: 1, weight: 30, reps: 10, rir: 2, rpe: 8, isWarmup: false }, { setNumber: 2, weight: 30, reps: 10, rir: 2, rpe: 8, isWarmup: false }, { setNumber: 3, weight: 30, reps: 8, rir: 3, rpe: 8, isWarmup: false }] },
        { exerciseName: 'Hammer Curls', order: 6, sets: [{ setNumber: 1, weight: 16, reps: 12, rir: 3, rpe: 7, isWarmup: false }, { setNumber: 2, weight: 16, reps: 12, rir: 3, rpe: 7, isWarmup: false }, { setNumber: 3, weight: 14, reps: 15, rir: 3, rpe: 7, isWarmup: false }] },
      ],
    },
    {
      name: 'Leg Day - Squat Focus',
      description: 'Heavy squats with accessory work',
      date: new Date('2026-11-20T10:00:00'),
      startTime: new Date('2026-11-20T10:00:00'),
      endTime: new Date('2026-11-20T11:22:00'),
      duration: 82,
      volume: 9650,
      rpe: 9,
      completed: true,
      status: 'completed',
      routineId: (await prisma.workoutRoutine.findFirst({ where: { name: 'Push/Pull/Legs - Legs A' } }))?.id,
      exercises: [
        { exerciseName: 'Back Squat', order: 1, sets: [{ setNumber: 1, weight: 60, reps: 5, rir: 3, rpe: 7, isWarmup: true }, { setNumber: 2, weight: 100, reps: 5, rir: 2, rpe: 8, isWarmup: true }, { setNumber: 3, weight: 120, reps: 5, rir: 1, rpe: 9, isWarmup: false }, { setNumber: 4, weight: 120, reps: 5, rir: 1, rpe: 9, isWarmup: false }, { setNumber: 5, weight: 120, reps: 4, rir: 0, rpe: 10, isWarmup: false }] },
        { exerciseName: 'Romanian Deadlift', order: 2, sets: [{ setNumber: 1, weight: 80, reps: 8, rir: 3, rpe: 7, isWarmup: true }, { setNumber: 2, weight: 100, reps: 8, rir: 2, rpe: 8, isWarmup: false }, { setNumber: 3, weight: 100, reps: 8, rir: 2, rpe: 8, isWarmup: false }, { setNumber: 4, weight: 100, reps: 8, rir: 2, rpe: 8, isWarmup: false }] },
        { exerciseName: 'Leg Press', order: 3, sets: [{ setNumber: 1, weight: 140, reps: 10, rir: 3, rpe: 7, isWarmup: true }, { setNumber: 2, weight: 180, reps: 10, rir: 2, rpe: 8, isWarmup: false }, { setNumber: 3, weight: 180, reps: 8, rir: 3, rpe: 8, isWarmup: false }] },
        { exerciseName: 'Walking Lunges', order: 4, sets: [{ setNumber: 1, weight: 20, reps: 12, rir: 3, rpe: 7, isWarmup: false }, { setNumber: 2, weight: 20, reps: 12, rir: 3, rpe: 7, isWarmup: false }, { setNumber: 3, weight: 20, reps: 10, rir: 3, rpe: 7, isWarmup: false }] },
        { exerciseName: 'Leg Curls', order: 5, sets: [{ setNumber: 1, weight: 50, reps: 12, rir: 2, rpe: 8, isWarmup: false }, { setNumber: 2, weight: 50, reps: 12, rir: 2, rpe: 8, isWarmup: false }, { setNumber: 3, weight: 50, reps: 10, rir: 3, rpe: 8, isWarmup: false }, { setNumber: 4, weight: 45, reps: 12, rir: 3, rpe: 7, isWarmup: false }] },
        { exerciseName: 'Plank', order: 6, sets: [{ setNumber: 1, weight: 0, reps: 60, rir: 0, rpe: 8, isWarmup: false }, { setNumber: 2, weight: 0, reps: 45, rir: 0, rpe: 8, isWarmup: false }, { setNumber: 3, weight: 0, reps: 45, rir: 0, rpe: 8, isWarmup: false }] },
      ],
    },
  ];

  for (const session of completedSessions) {
    await prisma.workoutSession.create({
      data: {
        name: session.name,
        description: session.description,
        date: session.date,
        startTime: session.startTime,
        endTime: session.endTime,
        duration: session.duration,
        volume: session.volume,
        rpe: session.rpe,
        completed: session.completed,
        status: session.status,
        profileId: profile.id,
        routineId: session.routineId,
        exercises: {
          create: session.exercises.map((ex) => ({
            order: ex.order,
            exerciseId: exerciseMap[ex.exerciseName]!,
            notes: '',
            sets: {
              create: ex.sets.map((s) => ({
                setNumber: s.setNumber,
                weight: s.weight,
                reps: s.reps,
                rir: s.rir,
                rpe: s.rpe,
                isWarmup: s.isWarmup ?? false,
                completed: true,
                completedAt: new Date(session.date.getTime() + s.setNumber * 60000),
              })),
            },
          })),
        },
      },
    });
    console.log(`✅ Created completed session: ${session.name}`);
  }

  console.log('🎉 Seeding completed!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });