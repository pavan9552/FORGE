import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';

export interface ScannedFood {
  name: string;
  confidence: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number;
  portionGrams: number;
  portionDescription: string;
  alternatives: string[];
}

export interface ScannedEquipment {
  name: string;
  confidence: number;
  type: string;
  muscleGroups: string[];
  exercises: Array<{
    name: string;
    category: string;
    primaryMuscles: string[];
  }>;
  alternatives: string[];
}

export interface ScanResult<T> {
  success: boolean;
  data?: T;
  error?: string;
  modelUsed?: string;
  fallbackUsed: boolean;
}

interface LocalModel {
  id: string;
  name: string;
  type: 'food' | 'equipment' | 'both';
  path: string;
  loaded: boolean;
  version: string;
}

class ScannerService {
  private models: Map<string, LocalModel> = new Map();
  private initialized = false;

  async initialize() {
    if (this.initialized) return;

    // Check for available local models
    await this.discoverModels();
    this.initialized = true;
  }

  private async discoverModels() {
    // In the future, this would scan a local models directory
    // For now, no models are available
    console.log('[Scanner] No local AI models found. Using fallback workflows.');
  }

  async loadModel(modelId: string): Promise<boolean> {
    const model = this.models.get(modelId);
    if (!model) return false;

    // Future: Load ONNX/TensorFlow.js model
    // model.loaded = await loadModelFromPath(model.path);
    return false;
  }

  // Food Scanner
  async scanFood(imageData: string | File): Promise<ScanResult<ScannedFood[]>> {
    await this.initialize();

    // Check if any food model is loaded
    const foodModel = Array.from(this.models.values()).find(m =>
      m.type === 'food' || m.type === 'both'
    );

    if (foodModel?.loaded) {
      // Future: Run inference with local model
      // const results = await runInference(foodModel, imageData);
      return {
        success: true,
        data: [],
        modelUsed: foodModel.id,
        fallbackUsed: false,
      };
    }

    // Fallback: Return empty result with flag indicating manual entry needed
    return {
      success: true,
      data: [],
      fallbackUsed: true,
      error: 'No local food recognition model available. Please identify food manually.',
    };
  }

  // Equipment Scanner
  async scanEquipment(imageData: string | File): Promise<ScanResult<ScannedEquipment[]>> {
    await this.initialize();

    const equipmentModel = Array.from(this.models.values()).find(m =>
      m.type === 'equipment' || m.type === 'both'
    );

    if (equipmentModel?.loaded) {
      // Future: Run inference with local model
      return {
        success: true,
        data: [],
        modelUsed: equipmentModel.id,
        fallbackUsed: false,
      };
    }

    return {
      success: true,
      data: [],
      fallbackUsed: true,
      error: 'No local equipment recognition model available. Please select equipment manually.',
    };
  }

  // Get food from database by name (fallback search)
  async searchFoodDatabase(query: string): Promise<ScannedFood[]> {
    const foods = await prisma.food.findMany({
      where: {
        OR: [
          { name: { contains: query } },
          { brand: { contains: query } },
        ],
      },
      include: { category: true },
      take: 10,
    });

    return foods.map(food => ({
      name: food.name,
      confidence: 1.0,
      calories: food.calories,
      protein: food.protein,
      carbs: food.carbs,
      fat: food.fat,
      fiber: food.fiber ?? undefined,
      portionGrams: food.servingSize ?? 100,
      portionDescription: `${food.servingSize ?? 100}g`,
      alternatives: [],
    }));
  }

  // Get equipment from database (predefined list)
  async searchEquipmentDatabase(query: string): Promise<ScannedEquipment[]> {
    const equipmentList = [
      {
        name: 'Barbell',
        type: 'free_weight',
        muscleGroups: ['Chest', 'Back', 'Legs', 'Shoulders', 'Arms'],
        exercises: [
          { name: 'Bench Press', category: 'Chest', primaryMuscles: ['Chest', 'Triceps', 'Front Delts'] },
          { name: 'Deadlift', category: 'Back', primaryMuscles: ['Back', 'Glutes', 'Hamstrings'] },
          { name: 'Squat', category: 'Legs', primaryMuscles: ['Quads', 'Glutes'] },
          { name: 'Overhead Press', category: 'Shoulders', primaryMuscles: ['Front Delts', 'Triceps'] },
          { name: 'Bent Over Row', category: 'Back', primaryMuscles: ['Lats', 'Rhomboids', 'Rear Delts'] },
        ],
      },
      {
        name: 'Dumbbells',
        type: 'free_weight',
        muscleGroups: ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs'],
        exercises: [
          { name: 'Dumbbell Bench Press', category: 'Chest', primaryMuscles: ['Chest', 'Triceps', 'Front Delts'] },
          { name: 'Dumbbell Row', category: 'Back', primaryMuscles: ['Lats', 'Rhomboids', 'Rear Delts'] },
          { name: 'Dumbbell Shoulder Press', category: 'Shoulders', primaryMuscles: ['Front Delts', 'Side Delts', 'Triceps'] },
          { name: 'Dumbbell Curl', category: 'Arms', primaryMuscles: ['Biceps'] },
          { name: 'Dumbbell Lunge', category: 'Legs', primaryMuscles: ['Quads', 'Glutes'] },
        ],
      },
      {
        name: 'Cable Machine',
        type: 'machine',
        muscleGroups: ['Chest', 'Back', 'Shoulders', 'Arms'],
        exercises: [
          { name: 'Cable Fly', category: 'Chest', primaryMuscles: ['Chest'] },
          { name: 'Cable Row', category: 'Back', primaryMuscles: ['Lats', 'Rhomboids'] },
          { name: 'Face Pull', category: 'Shoulders', primaryMuscles: ['Rear Delts', 'Traps'] },
          { name: 'Tricep Pushdown', category: 'Arms', primaryMuscles: ['Triceps'] },
          { name: 'Cable Curl', category: 'Arms', primaryMuscles: ['Biceps'] },
        ],
      },
      {
        name: 'Pull-up Bar',
        type: 'bodyweight',
        muscleGroups: ['Back', 'Arms', 'Core'],
        exercises: [
          { name: 'Pull-up', category: 'Back', primaryMuscles: ['Lats', 'Biceps'] },
          { name: 'Chin-up', category: 'Back', primaryMuscles: ['Lats', 'Biceps'] },
          { name: 'Hanging Leg Raise', category: 'Core', primaryMuscles: ['Abs', 'Hip Flexors'] },
        ],
      },
      {
        name: 'Kettlebell',
        type: 'free_weight',
        muscleGroups: ['Full Body', 'Legs', 'Core', 'Shoulders'],
        exercises: [
          { name: 'Kettlebell Swing', category: 'Cardio', primaryMuscles: ['Glutes', 'Hamstrings', 'Core'] },
          { name: 'Goblet Squat', category: 'Legs', primaryMuscles: ['Quads', 'Glutes'] },
          { name: 'Turkish Get-up', category: 'Full Body', primaryMuscles: ['Shoulders', 'Core', 'Full Body'] },
        ],
      },
      {
        name: 'Resistance Bands',
        type: 'band',
        muscleGroups: ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Core'],
        exercises: [
          { name: 'Band Pull Apart', category: 'Shoulders', primaryMuscles: ['Rear Delts', 'Traps'] },
          { name: 'Band Row', category: 'Back', primaryMuscles: ['Lats', 'Rhomboids'] },
          { name: 'Band Press', category: 'Chest', primaryMuscles: ['Chest', 'Triceps'] },
          { name: 'Band Squat', category: 'Legs', primaryMuscles: ['Quads', 'Glutes'] },
        ],
      },
      {
        name: 'Treadmill',
        type: 'cardio',
        muscleGroups: ['Legs', 'Cardio'],
        exercises: [
          { name: 'Running', category: 'Cardio', primaryMuscles: ['Quads', 'Hamstrings', 'Calves', 'Heart'] },
          { name: 'Walking Incline', category: 'Cardio', primaryMuscles: ['Glutes', 'Calves', 'Heart'] },
        ],
      },
      {
        name: 'Rowing Machine',
        type: 'cardio',
        muscleGroups: ['Back', 'Legs', 'Arms', 'Cardio'],
        exercises: [
          { name: 'Rowing', category: 'Cardio', primaryMuscles: ['Lats', 'Quads', 'Biceps', 'Heart'] },
        ],
      },
    ];

    const filtered = equipmentList.filter(eq =>
      eq.name.toLowerCase().includes(query.toLowerCase()) ||
      eq.type.toLowerCase().includes(query.toLowerCase()) ||
      eq.muscleGroups.some(m => m.toLowerCase().includes(query.toLowerCase()))
    );

    return filtered.map(eq => ({
      name: eq.name,
      confidence: 1.0,
      type: eq.type,
      muscleGroups: eq.muscleGroups,
      exercises: eq.exercises,
      alternatives: [],
    }));
  }

  // Calculate nutrition for a portion
  calculateNutrition(food: ScannedFood, portionGrams: number): ScannedFood {
    const ratio = portionGrams / food.portionGrams;
    return {
      ...food,
      calories: Math.round(food.calories * ratio),
      protein: Math.round(food.protein * ratio * 10) / 10,
      carbs: Math.round(food.carbs * ratio * 10) / 10,
      fat: Math.round(food.fat * ratio * 10) / 10,
      fiber: food.fiber ? Math.round(food.fiber * ratio * 10) / 10 : undefined,
      portionGrams,
      portionDescription: `${portionGrams}g`,
    };
  }

  // Get available models status
  getModelsStatus(): LocalModel[] {
    return Array.from(this.models.values());
  }

  // Register a local model (for future use)
  registerModel(model: LocalModel) {
    this.models.set(model.id, model);
  }
}

export const scannerService = new ScannerService();