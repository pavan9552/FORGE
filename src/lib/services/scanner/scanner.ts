import { prisma } from '@/lib/prisma';
import { computeFoodMacros, visibleFoodWhere } from '@/lib/services/nutrition';

/** Human-readable reason shown whenever image recognition is requested. */
export const NO_MODEL_MESSAGE = 'No on-device recognition model installed. Image scanning is unavailable; search the food database or enter a barcode instead.';

/**
 * A food from the local database. `per100` holds the stored per-100 g (or ml)
 * values; calories/protein/carbs/fat/fiber are for `portionGrams`.
 */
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
    // No model loader is implemented, so nothing is ever registered: image
    // recognition is unavailable and scanFood/scanEquipment always report that.
  }

  /** True only if a loaded model exists for the given kind (currently never). */
  hasModel(kind: 'food' | 'equipment'): boolean {
    return Array.from(this.models.values()).some(m => m.loaded && (m.type === kind || m.type === 'both'));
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
      error: NO_MODEL_MESSAGE,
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
      error: 'No on-device recognition model installed. Image scanning is unavailable; search the equipment reference list instead.',
    };
  }

  /** Map a Food row to a ScannedFood with macros for one default serving. */
  private toScannedFood(food: { id: string; name: string; brand: string | null; calories: number; protein: number; carbs: number; fat: number; fiber: number | null; servingSize: number | null; servingUnit: string | null }): ScannedFood {
    // Macros are stored per 100 g (per 100 ml for liquids, density assumed 1).
    const portionGrams = food.servingSize && food.servingSize > 0 ? food.servingSize : 100;
    const macros = computeFoodMacros(food, portionGrams, 'g');
    const baseUnit = food.servingUnit === 'ml' ? 'ml' : 'g';
    return {
      foodId: food.id,
      name: food.name,
      brand: food.brand,
      confidence: 1.0,
      ...macros,
      fiber: food.fiber ?? undefined,
      per100: { calories: food.calories, protein: food.protein, carbs: food.carbs, fat: food.fat, fiber: food.fiber ?? undefined, unit: baseUnit },
      servingSize: food.servingSize,
      servingUnit: food.servingUnit,
      portionGrams,
      portionDescription: `${portionGrams} ${baseUnit}`,
      alternatives: [],
    };
  }

  /** Search built-in foods + this profile's custom foods by name/brand. */
  async searchFoodDatabase(profileId: string, query: string): Promise<ScannedFood[]> {
    const foods = await prisma.food.findMany({
      where: {
        AND: [
          visibleFoodWhere(profileId),
          { OR: [{ name: { contains: query, mode: 'insensitive' } }, { brand: { contains: query, mode: 'insensitive' } }] },
        ],
      },
      orderBy: { name: 'asc' },
      take: 20,
    });
    return foods.map(f => this.toScannedFood(f));
  }

  /** Exact barcode lookup among foods visible to the profile. */
  async lookupBarcode(profileId: string, barcode: string): Promise<ScannedFood[]> {
    const food = await prisma.food.findFirst({ where: { barcode, ...visibleFoodWhere(profileId) } });
    return food ? [this.toScannedFood(food)] : [];
  }

  /**
   * Search the STATIC equipment reference list (hardcoded below). This is not
   * detection and not a database table — just reference data for manual lookup.
   */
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