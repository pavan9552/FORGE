import { prisma } from '@/lib/prisma';
import { analyzeProgression, getAllExerciseProgressions } from './progression';
import { generateCoachInsights, getWeeklySummary } from './coach';
import { getExerciseAnimation, getAllExerciseAnimations } from '@/lib/animations/exerciseAnimations';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  type?: 'text' | 'confirmation' | 'exercise' | 'nutrition' | 'workout_summary' | 'progress_insight' | 'correction_confirm';
  metadata?: Record<string, unknown>;
}

export interface ParsedWorkout {
  exerciseId: string;
  exerciseName: string;
  confidence: number;
  sets: Array<{
    weight: number;
    reps: number;
    rir?: number;
    rpe?: number;
    isWarmup?: boolean;
  }>;
  date: Date;
  notes?: string;
}

export interface ParsedFullWorkout {
  workoutType?: string; // e.g., 'push', 'pull', 'legs', 'full_body'
  exercises: Array<{
    exerciseId: string;
    exerciseName: string;
    confidence: number;
    sets: Array<{
      weight: number;
      reps: number;
      rir?: number;
      rpe?: number;
      isWarmup?: boolean;
    }>;
    notes?: string;
    isIncomplete?: boolean; // missing weight or reps
    missingFields?: string[];
  }>;
  date: Date;
  duration?: number; // minutes
  rpe?: number; // session RPE
  notes?: string;
}

export interface ParsedNutrition {
  foods: Array<{
    foodId: string;
    name: string;
    quantity: number;
    unit: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
  }>;
  mealType: 'breakfast' | 'pre_workout' | 'post_workout' | 'lunch' | 'snack' | 'dinner';
  date: Date;
}

export interface ChatContext {
  profileId: string;
  profile: {
    name?: string | null;
    targetCalories?: number | null;
    targetProtein?: number | null;
    targetCarbs?: number | null;
    targetFat?: number | null;
    targetFiber?: number | null;
    weight?: number | null;
    height?: number | null;
    age?: number | null;
    gender?: string | null;
    activityLevel?: string | null;
    goal?: string | null;
  };
  recentWorkouts: Array<{
    id: string;
    name: string;
    date: Date;
    exercises: Array<{
      exerciseId: string;
      exerciseName: string;
      sets: Array<{
        weight: number;
        reps: number;
        rir?: number;
        rpe?: number;
      }>;
    }>;
  }>;
  recentNutrition: Array<{
    date: Date;
    totals: {
      calories: number;
      protein: number;
      carbs: number;
      fat: number;
      fiber: number;
    };
  }>;
  recentMeasurements: Array<{
    date: Date;
    weight: number;
    bodyFat: number;
  }>;
  exercises: Array<{
    id: string;
    name: string;
    category: string;
    muscleGroup: string[];
    equipment: string;
    synonyms: string[];
  }>;
  foods: Array<{
    id: string;
    name: string;
    category: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
    servingSize: number;
    servingUnit: string;
    synonyms: string[];
  }>;
}

const EXERCISE_SYNONYMS: Record<string, string[]> = {
  'bench press': ['bench', 'chest press', 'barbell bench', 'db bench', 'dumbbell bench', 'push', 'pressing'],
  'incline dumbbell press': ['incline press', 'incline db press', 'incline dumbbell', 'upper chest press', 'incline chest'],
  'push-ups': ['pushups', 'push ups', 'press ups', 'floor press'],
  'dips': ['chest dips', 'tricep dips', 'parallel bar dips'],
  'cable flyes': ['cable fly', 'flyes', 'fly', 'cable crossover', 'pec deck'],
  'pull-ups': ['pullups', 'pull ups', 'chin ups', 'chinups', 'chinning'],
  'lat pulldown': ['lat pulldowns', 'lat pull', 'pulldown', 'cable lat pulldown'],
  'barbell row': ['barbell rows', 'rows', 'bent over row', 'bb row', 'barbell bent over row'],
  'deadlift': ['deadlifts', 'dl', 'conventional deadlift', 'dead lift'],
  'romanian deadlift': ['rdl', 'romanian deadlifts', 'romanian', 'stiff leg deadlift'],
  'face pulls': ['face pull', 'cable face pull', 'rope face pull'],
  'back squat': ['squat', 'back squats', 'barbell squat', 'bb squat', 'high bar squat', 'low bar squat'],
  'front squat': ['front squats', 'fs'],
  'leg press': ['leg presses', 'lp', 'machine leg press'],
  'bulgarian split squat': ['bulgarian', 'split squat', 'rear foot elevated split squat', 'rfess'],
  'walking lunges': ['lunges', 'walking lunge', 'dumbbell lunges'],
  'hip thrusts': ['hip thrust', 'glute bridge', 'hip thrusts', 'thrusts'],
  'leg curls': ['leg curl', 'hamstring curl', 'lying leg curl', 'seated leg curl'],
  'overhead press': ['ohp', 'overhead', 'military press', 'shoulder press', 'strict press', 'barbell overhead press'],
  'arnold press': ['arnold presses', 'arnold'],
  'lateral raises': ['lat raises', 'side raises', 'side lateral raises', 'dumbbell lateral raises'],
  'rear delt flyes': ['rear delt fly', 'reverse fly', 'reverse flyes', 'rear delt'],
  'upright rows': ['upright row', 'upright'],
  'barbell curl': ['barbell curls', 'bb curl', 'bicep curl', 'bicep curls', 'curls'],
  'hammer curls': ['hammer curl', 'hammer', 'neutral grip curl'],
  'incline dumbbell curl': ['incline curl', 'incline db curl'],
  'skull crushers': ['skull crusher', 'lying tricep extension', 'french press'],
  'overhead tricep extension': ['overhead tricep', 'overhead extension', 'tricep extension'],
  'tricep pushdowns': ['pushdowns', 'tricep pushdown', 'cable pushdown', 'rope pushdown'],
  'plank': ['planks', 'front plank', 'ab plank'],
  'hanging leg raises': ['hanging leg raise', 'leg raises', 'toes to bar', 'knee raises'],
  'cable crunches': ['cable crunch', 'kneeling cable crunch', 'weighted crunch'],
  'ab wheel rollout': ['ab wheel', 'rollout', 'wheel rollout'],
  'russian twists': ['russian twist', 'twists'],
  'running': ['run', 'jog', 'treadmill run', 'outdoor run'],
  'cycling': ['cycle', 'bike', 'stationary bike', 'spin', 'spinning'],
  'rowing': ['row', 'rower', 'erg', 'concept2'],
  'swimming': ['swim', 'laps'],
  'hiit': ['high intensity interval training', 'intervals', 'sprints'],
  'walking': ['walk', 'steps'],
};

const EQUIPMENT_KEYWORDS: Record<string, string[]> = {
  'barbell': ['barbell', 'bar', 'bb', 'olympic bar'],
  'dumbbell': ['dumbbell', 'dumbbells', 'db', 'dbs', 'dbell', 'dbells'],
  'cable': ['cable', 'cables', 'machine', 'pulley', 'pulley machine'],
  'machine': ['machine', 'machines', 'selectorized', 'plate loaded'],
  'bodyweight': ['bodyweight', 'body weight', 'bw', 'no equipment', 'floor'],
  'kettlebell': ['kettlebell', 'kb', 'kettle bell'],
  'band': ['band', 'bands', 'resistance band', 'elastic band'],
  'smith': ['smith machine', 'smith'],
};

const MOVEMENT_PATTERNS: Record<string, string[]> = {
  'push': ['push', 'press', 'pushing', 'pressing', 'extend', 'extension'],
  'pull': ['pull', 'pulling', 'row', 'rowing', 'chin', 'pullup', 'pulldown'],
  'hinge': ['hinge', 'hinging', 'deadlift', 'rdl', 'romanian', 'stiff leg', 'hip hinge'],
  'squat': ['squat', 'squatting', 'lunge', 'lunges', 'split squat', 'leg press'],
  'carry': ['carry', 'carrying', 'walk', 'farmer'],
  'rotation': ['rotate', 'rotation', 'twist', 'twisting', 'russian'],
  'core': ['crunch', 'crunches', 'plank', 'leg raise', 'knee raise', 'situp', 'sit up'],
};

const MUSCLE_GROUPS: Record<string, string[]> = {
  'chest': ['chest', 'pec', 'pectoral', 'pecs'],
  'back': ['back', 'lat', 'lats', 'rhomboid', 'trap', 'traps', 'rear delt', 'rear delts'],
  'shoulders': ['shoulder', 'shoulders', 'delt', 'delts', 'front delt', 'side delt', 'rear delt', 'anterior delt', 'lateral delt', 'posterior delt'],
  'triceps': ['tricep', 'triceps', 'tri', 'back of arm'],
  'biceps': ['bicep', 'biceps', 'bi', 'front of arm'],
  'forearms': ['forearm', 'forearms', 'grip', 'wrist'],
  'quads': ['quad', 'quads', 'quadricep', 'quadriceps', 'thigh', 'front of leg'],
  'glutes': ['glute', 'glutes', 'butt', 'hip'],
  'hamstrings': ['hamstring', 'hamstrings', 'ham', 'back of leg'],
  'calves': ['calf', 'calves', 'gastroc', 'soleus'],
  'abs': ['ab', 'abs', 'core', 'abdominal', 'abdominals', 'six pack', 'stomach'],
  'obliques': ['oblique', 'obliques', 'side abs', 'side core'],
  'lower_back': ['lower back', 'erector', 'spinal erector', 'back extension'],
};

function normalizeText(text: string): string {
  return text.toLowerCase()
    .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function calculateExerciseMatchScore(
  userInput: string,
  exercise: { name: string; category: string; muscleGroup: string[]; equipment: string; synonyms: string[] }
): number {
  const input = normalizeText(userInput);
  let score = 0;

  // Exact name match (highest)
  if (input.includes(normalizeText(exercise.name))) {
    score += 100;
  }

  // Synonym match
  for (const synonym of exercise.synonyms) {
    if (input.includes(normalizeText(synonym))) {
      score += 80;
    }
  }

  // Category match
  if (input.includes(normalizeText(exercise.category))) {
    score += 30;
  }

  // Equipment match
  for (const [equip, keywords] of Object.entries(EQUIPMENT_KEYWORDS)) {
    if (exercise.equipment.toLowerCase() === equip) {
      for (const keyword of keywords) {
        if (input.includes(keyword)) {
          score += 25;
        }
      }
    }
  }

  // Muscle group match
  for (const muscle of exercise.muscleGroup) {
    const muscleKey = muscle.toLowerCase().replace('_', ' ');
    if (MUSCLE_GROUPS[muscleKey]) {
      for (const keyword of MUSCLE_GROUPS[muscleKey]) {
        if (input.includes(keyword)) {
          score += 20;
        }
      }
    }
  }

  // Movement pattern match
  for (const [pattern, keywords] of Object.entries(MOVEMENT_PATTERNS)) {
    for (const keyword of keywords) {
      if (input.includes(keyword)) {
        const exerciseMuscles = exercise.muscleGroup.join(' ').toLowerCase();
        if (
          (pattern === 'push' && (exerciseMuscles.includes('chest') || exerciseMuscles.includes('shoulder') || exerciseMuscles.includes('tricep'))) ||
          (pattern === 'pull' && (exerciseMuscles.includes('back') || exerciseMuscles.includes('bicep') || exerciseMuscles.includes('rear_delt'))) ||
          (pattern === 'hinge' && (exerciseMuscles.includes('hamstring') || exerciseMuscles.includes('glute') || exerciseMuscles.includes('lower_back'))) ||
          (pattern === 'squat' && (exerciseMuscles.includes('quad') || exerciseMuscles.includes('glute') || exerciseMuscles.includes('hamstring'))) ||
          (pattern === 'core' && (exerciseMuscles.includes('ab') || exerciseMuscles.includes('core') || exerciseMuscles.includes('oblique')))
        ) {
          score += 15;
        }
      }
    }
  }

  return score;
}

export async function identifyExercise(userInput: string, exercises: Array<{ id: string; name: string; category: string; muscleGroup: string[]; equipment: string; synonyms: string[] }>): Promise<{ exerciseId: string; exerciseName: string; confidence: number } | null> {
  const input = normalizeText(userInput);
  let bestMatch: { exerciseId: string; exerciseName: string; confidence: number } | null = null;
  let bestScore = 0;

  for (const exercise of exercises) {
    const score = calculateExerciseMatchScore(userInput, exercise);
    const confidence = Math.min(score / 100, 1);

    if (score > bestScore) {
      bestScore = score;
      bestMatch = {
        exerciseId: exercise.id,
        exerciseName: exercise.name,
        confidence,
      };
    }
  }

  // Only return if confidence is reasonable
  if (bestMatch && bestMatch.confidence >= 0.3) {
    return bestMatch;
  }

  return null;
}

function parseWeightReps(input: string): Array<{ weight: number; reps: number; rir?: number; rpe?: number }> {
  const sets: Array<{ weight: number; reps: number; rir?: number; rpe?: number }> = [];

  // Track weights that have been matched by multi-rep patterns to avoid duplicate single-set matches
  const matchedWeights = new Set<number>();

  // Match: "100kg for 5" or "100kg x 5" - weight followed by "for" or "x" and single rep number
  const weightForRepsPattern = /(\d+(?:\.\d+)?)\s*(?:kg|kgs|kilos?|lbs?|pounds?)?\s*(?:for|x|×)\s*(\d+)/gi;
  let match;
  while ((match = weightForRepsPattern.exec(input)) !== null) {
    const weight = parseFloat(match[1]);
    const reps = parseInt(match[2], 10);
    if (!matchedWeights.has(weight)) {
      sets.push({ weight, reps });
    }
    matchedWeights.add(weight);
  }

  // Match: "100kg for 5, 5, 5" or "100kg 5, 5, 5" - weight followed by multiple reps
  const weightForMultiRepsPattern = /(\d+(?:\.\d+)?)\s*(?:kg|kgs|kilos?|lbs?|pounds?)?\s*(?:for|x|×)?\s*(\d+(?:,\s*\d+)+)\s*reps?/gi;
  while ((match = weightForMultiRepsPattern.exec(input)) !== null) {
    const weight = parseFloat(match[1]);
    const repsStr = match[2];
    const reps = repsStr.split(',').map(r => parseInt(r.trim(), 10));
    if (!matchedWeights.has(weight)) {
      for (const rep of reps) {
        sets.push({ weight, reps: rep });
      }
    }
    matchedWeights.add(weight);
  }

  // Match: "100kg for 5, 5, 5" or "100kg 5, 5, 5" - weight followed by multiple reps (without "reps" keyword)
  const weightForMultiRepsNoKeywordPattern = /(\d+(?:\.\d+)?)\s*(?:kg|kgs|kilos?|lbs?|pounds?)?\s*(?:for|x|×)?\s*(\d+(?:,\s*\d+)+)(?!\s*(?:at|@|x|×))/gi;
  while ((match = weightForMultiRepsNoKeywordPattern.exec(input)) !== null) {
    const weight = parseFloat(match[1]);
    const repsStr = match[2];
    const reps = repsStr.split(',').map(r => parseInt(r.trim(), 10));
    if (!matchedWeights.has(weight)) {
      for (const rep of reps) {
        sets.push({ weight, reps: rep });
      }
    }
    matchedWeights.add(weight);
  }

  // Match: weight followed by reps (comma-separated: "60kg x 10, 9, 8")
  // Only match if there's a comma in the reps part
  const weightRepPattern = /(\d+(?:\.\d+)?)\s*(?:kg|kgs|kilos?|lbs?|pounds?)?\s*[x×]\s*(\d+(?:,\s*\d+)+)/gi;
  while ((match = weightRepPattern.exec(input)) !== null) {
    const weight = parseFloat(match[1]);
    const repsStr = match[2];
    const reps = repsStr.split(',').map(r => parseInt(r.trim(), 10));
    for (const rep of reps) {
      sets.push({ weight, reps: rep });
    }
    matchedWeights.add(weight);
  }

  // Match: weight followed by space-separated reps ("60kg x 10 9 8") - no commas, multiple reps
  const weightRepSpacePattern = /(\d+(?:\.\d+)?)\s*(?:kg|kgs|kilos?|lbs?|pounds?)?\s*[x×]\s*(\d+(?:\s+\d+)+)/gi;
  while ((match = weightRepSpacePattern.exec(input)) !== null) {
    const weight = parseFloat(match[1]);
    const repsStr = match[2];
    const reps = repsStr.split(/\s+/).map(r => parseInt(r.trim(), 10));
    for (const rep of reps) {
      sets.push({ weight, reps: rep });
    }
    matchedWeights.add(weight);
  }

  // Match: "3 sets of 10 at 60kg" or "3x10 at 60kg" - RUN FIRST to capture weight
  const setsPattern = /(\d+)\s*(?:sets?|x)\s*(?:of\s*)?(\d+)\s*(?:at|@)\s*(\d+(?:\.\d+)?)\s*(?:kg|kgs|kilos?|lbs?|pounds?)?/gi;
  while ((match = setsPattern.exec(input)) !== null) {
    const setCount = parseInt(match[1], 10);
    const reps = parseInt(match[2], 10);
    const weight = parseFloat(match[3]);
    for (let i = 0; i < setCount; i++) {
      sets.push({ weight, reps });
    }
    matchedWeights.add(weight);
  }

  // Match: "3 sets of 10, 9, 8 at 60kg" or "3x10, 9, 8 at 60kg" (with commas)
  const setsMultiRepPattern = /(\d+)\s*(?:sets?|x)\s*(?:of\s*)?(\d+(?:,\s*\d+)*)\s*(?:at|@)\s*(\d+(?:\.\d+)?)\s*(?:kg|kgs|kilos?|lbs?|pounds?)?/gi;
  while ((match = setsMultiRepPattern.exec(input)) !== null) {
    const setCount = parseInt(match[1], 10);
    const repsStr = match[2];
    const weight = parseFloat(match[3]);
    const repsArray = repsStr.split(',').map(r => parseInt(r.trim(), 10));
    for (let i = 0; i < setCount && i < repsArray.length; i++) {
      sets.push({ weight, reps: repsArray[i] });
    }
    // If more reps than sets, add remaining reps
    for (let i = setCount; i < repsArray.length; i++) {
      sets.push({ weight, reps: repsArray[i] });
    }
    matchedWeights.add(weight);
  }

  // Match: "3 sets of 10 9 8 at 60kg" or "3x10 9 8 at 60kg" (without commas, space-separated)
  const setsMultiRepSpacePattern = /(\d+)\s*(?:sets?|x)\s*(?:of\s*)?(\d+(?:\s+\d+)*)\s*(?:at|@)\s*(\d+(?:\.\d+)?)\s*(?:kg|kgs|kilos?|lbs?|pounds?)?/gi;
  while ((match = setsMultiRepSpacePattern.exec(input)) !== null) {
    const setCount = parseInt(match[1], 10);
    const repsStr = match[2];
    const weight = parseFloat(match[3]);
    const repsArray = repsStr.split(/\s+/).map(r => parseInt(r.trim(), 10));
    for (let i = 0; i < setCount && i < repsArray.length; i++) {
      sets.push({ weight, reps: repsArray[i] });
    }
    // If more reps than sets, add remaining reps
    for (let i = setCount; i < repsArray.length; i++) {
      sets.push({ weight, reps: repsArray[i] });
    }
    matchedWeights.add(weight);
  }

  // Match: single set "60kg x 10" or "60kg x10" - simple case without comma or multiple space-separated
  // Only match if this weight hasn't been matched by a multi-rep pattern
  const weightRepSimplePattern = /(\d+(?:\.\d+)?)\s*(?:kg|kgs|kilos?|lbs?|pounds?)?\s*[x×]\s*(\d+)/gi;
  while ((match = weightRepSimplePattern.exec(input)) !== null) {
    const weight = parseFloat(match[1]);
    if (!matchedWeights.has(weight)) {
      const reps = parseInt(match[2], 10);
      sets.push({ weight, reps });
    }
  }

  // Match: "12, 11, 9 reps at 20kg" or "12, 11, 9 reps 20kg"
  const repsWeightPattern = /(\d+(?:,\s*\d+)*)\s*reps?\s*(?:at|@)?\s*(\d+(?:\.\d+)?)\s*(?:kg|kgs|kilos?|lbs?|pounds?)?/gi;
  while ((match = repsWeightPattern.exec(input)) !== null) {
    const repsStr = match[1];
    const weight = parseFloat(match[2]);
    const repsArray = repsStr.split(',').map(r => parseInt(r.trim(), 10));
    for (const rep of repsArray) {
      sets.push({ weight, reps: rep });
    }
    matchedWeights.add(weight);
  }

  // Match: "3 sets of 8" or "3x8" (no weight specified - bodyweight) - RUN LAST
  const setsOnlyPattern = /(\d+)\s*(?:sets?|x)\s*(?:of\s*)?(\d+)(?!\s*(?:at|@))/gi;
  while ((match = setsOnlyPattern.exec(input)) !== null) {
    const setCount = parseInt(match[1], 10);
    const reps = parseInt(match[2], 10);
    // Only add if this pattern hasn't been captured by weight patterns (check context)
    // Use weight 0 to indicate bodyweight
    for (let i = 0; i < setCount; i++) {
      sets.push({ weight: 0, reps });
    }
  }

  // Match RIR/RPE - handle "rir 1", "rir=1", "rir:1", "rpe 9", "rpe=9", "rpe:9"
  const rirPattern = /rir\s*[=:]?\s*(\d+(?:\.\d+)?)/gi;
  const rpePattern = /rpe\s*[=:]?\s*(\d+(?:\.\d+)?)/gi;

  const rirMatches: number[] = [];
  let rirMatch;
  while ((rirMatch = rirPattern.exec(input)) !== null) {
    rirMatches.push(parseFloat(rirMatch[1]));
  }

  const rpeMatches: number[] = [];
  let rpeMatch;
  while ((rpeMatch = rpePattern.exec(input)) !== null) {
    rpeMatches.push(parseFloat(rpeMatch[1]));
  }

  for (let i = 0; i < sets.length; i++) {
    if (rirMatches[i] !== undefined) {
      sets[i].rir = rirMatches[i];
    } else if (rirMatches.length === 1 && sets.length > 1) {
      // Apply single RIR value to all sets
      sets[i].rir = rirMatches[0];
    }
    if (rpeMatches[i] !== undefined) {
      sets[i].rpe = rpeMatches[i];
    } else if (rpeMatches.length === 1 && sets.length > 1) {
      // Apply single RPE value to all sets
      sets[i].rpe = rpeMatches[0];
    }
  }

  return sets;
}

export async function parseWorkoutMessage(userInput: string, exercises: Array<{ id: string; name: string; category: string; muscleGroup: string[]; equipment: string; synonyms: string[] }>): Promise<ParsedWorkout | null> {
  const exerciseMatch = await identifyExercise(userInput, exercises);
  if (!exerciseMatch || exerciseMatch.confidence < 0.4) {
    return null;
  }

  const sets = parseWeightReps(userInput);
  if (sets.length === 0) {
    return null;
  }

  return {
    exerciseId: exerciseMatch.exerciseId,
    exerciseName: exerciseMatch.exerciseName,
    confidence: exerciseMatch.confidence,
    sets,
    date: new Date(),
  };
}

// Parse a full workout with multiple exercises from a natural language message
export async function parseFullWorkoutMessage(userInput: string, exercises: Array<{ id: string; name: string; category: string; muscleGroup: string[]; equipment: string; synonyms: string[] }>): Promise<ParsedFullWorkout | null> {
  const input = userInput; // Don't normalize - parseWeightReps needs original format

  // Detect workout type
  let workoutType: string | undefined;
  const typePatterns = {
    'push': ['push day', 'push workout', 'chest shoulder tricep', 'chest shoulders triceps'],
    'pull': ['pull day', 'pull workout', 'back bicep', 'back biceps'],
    'legs': ['leg day', 'leg workout', 'legs workout', 'lower body'],
    'full_body': ['full body', 'fullbody', 'total body'],
    'upper': ['upper body', 'upperbody', 'upper workout'],
    'lower': ['lower body', 'lowerbody', 'lower workout'],
  };

  const normalizedInput = normalizeText(input);

  for (const [type, patterns] of Object.entries(typePatterns)) {
    for (const pattern of patterns) {
      if (normalizedInput.includes(pattern)) {
        workoutType = type;
        break;
      }
    }
    if (workoutType) break;
  }

  // Split message into exercise segments
  // Look for patterns like "bench press 60kg x 10" followed by another exercise
  const exerciseSegments = splitIntoExerciseSegments(normalizedInput, exercises);

  const parsedExercises: ParsedFullWorkout['exercises'] = [];

  for (const segment of exerciseSegments) {
    const exerciseMatch = await identifyExercise(segment, exercises);
    if (!exerciseMatch || exerciseMatch.confidence < 0.3) continue;

    // Parse weight/reps using original input to preserve "for" keyword
    // Extract the data portion from the segment
    const dataMatch = segment.match(new RegExp(exerciseMatch.exerciseName + '\\s+(.+)', 'i'));
    const dataString = dataMatch ? dataMatch[1] : segment;
    const sets = parseWeightReps(dataString);

    // Check for incomplete data
    const missingFields: string[] = [];
    const isIncomplete = sets.some(s => s.weight === 0 || s.reps === 0) || sets.length === 0;
    if (sets.some(s => s.weight === 0)) missingFields.push('weight');
    if (sets.some(s => s.reps === 0)) missingFields.push('reps');
    if (sets.length === 0) missingFields.push('sets');

    // Check if this exercise already exists (avoid duplicates from overlapping segments)
    const existingIndex = parsedExercises.findIndex(e => e.exerciseId === exerciseMatch.exerciseId);
    if (existingIndex >= 0) {
      // Merge sets if the new one has more complete data
      const existing = parsedExercises[existingIndex];
      if (!isIncomplete && existing.isIncomplete) {
        parsedExercises[existingIndex] = {
          ...exerciseMatch,
          confidence: exerciseMatch.confidence,
          sets: sets.length > 0 ? sets : [{ weight: 0, reps: 0 }],
          isIncomplete,
          missingFields: missingFields.length > 0 ? missingFields : undefined,
        };
      } else if (!isIncomplete && !existing.isIncomplete) {
        // Both complete - keep the one with more sets or higher confidence
        if (sets.length > existing.sets.length || exerciseMatch.confidence > existing.confidence) {
          parsedExercises[existingIndex] = {
            ...exerciseMatch,
            confidence: exerciseMatch.confidence,
            sets: sets.length > 0 ? sets : [{ weight: 0, reps: 0 }],
            isIncomplete,
            missingFields: missingFields.length > 0 ? missingFields : undefined,
          };
        }
      }
    } else {
      parsedExercises.push({
        exerciseId: exerciseMatch.exerciseId,
        exerciseName: exerciseMatch.exerciseName,
        confidence: exerciseMatch.confidence,
        sets: sets.length > 0 ? sets : [{ weight: 0, reps: 0 }], // placeholder for incomplete
        isIncomplete,
        missingFields: missingFields.length > 0 ? missingFields : undefined,
      });
    }
  }

  // Also try to parse duration and session RPE
  const durationMatch = input.match(/(\d+)\s*(?:min|mins|minutes)/);
  const sessionRpeMatch = input.match(/(?:session\s+)?rpe\s*[=:]?\s*(\d+(?:\.\d+)?)/i);

  if (parsedExercises.length === 0) return null;

  return {
    workoutType,
    exercises: parsedExercises,
    date: new Date(),
    duration: durationMatch ? parseInt(durationMatch[1], 10) : undefined,
    rpe: sessionRpeMatch ? parseFloat(sessionRpeMatch[1]) : undefined,
  };
}

// Split a message into individual exercise segments
function splitIntoExerciseSegments(input: string, exercises: Array<{ id: string; name: string; category: string; muscleGroup: string[]; equipment: string; synonyms: string[] }>): string[] {
  const segments: string[] = [];

  // First, try to split by exercise names with their data
  // Pattern: exercise name followed by numbers/weights (supports "x", "×", "for")
  const exerciseDataPattern = /([a-z\s]+(?:press|squat|deadlift|row|pull|push|curl|raise|extension|fly|dip|plank|lunge|thrust|crunch|twist|run|walk|cycle|row|swim|hiit))\s+(\d+(?:\.\d+)?\s*(?:kg|kgs|lbs|pounds?)?\s*(?:[x×]|for)\s*\d+(?:[,\s]+\d+)*)/gi;

  // Also try to match patterns without "x" or "for" - just weight followed by reps
  const exerciseDataPattern2 = /([a-z\s]+(?:press|squat|deadlift|row|pull|push|curl|raise|extension|fly|dip|plank|lunge|thrust|crunch|twist|run|walk|cycle|row|swim|hiit))\s+(\d+(?:\.\d+)?\s*(?:kg|kgs|lbs|pounds?)?\s+(?:for\s+)?\d+(?:[,\s]+\d+)*)/gi;

  let lastIndex = 0;
  let match;

  while ((match = exerciseDataPattern.exec(input)) !== null) {
    const fullMatch = match[0];
    const exerciseName = match[1].trim();
    const data = match[2].trim();

    // Include text before this match if it's substantial
    const beforeText = input.slice(lastIndex, match.index).trim();
    if (beforeText.length > 10 && !segments.some(s => s.includes(beforeText))) {
      segments.push(beforeText);
    }

    segments.push(`${exerciseName} ${data}`);
    lastIndex = match.index + fullMatch.length;
  }

  // Also try the second pattern
  if (segments.length === 0) {
    lastIndex = 0;
    while ((match = exerciseDataPattern2.exec(input)) !== null) {
      const fullMatch = match[0];
      const exerciseName = match[1].trim();
      const data = match[2].trim();

      const beforeText = input.slice(lastIndex, match.index).trim();
      if (beforeText.length > 10 && !segments.some(s => s.includes(beforeText))) {
        segments.push(beforeText);
      }

      segments.push(`${exerciseName} ${data}`);
      lastIndex = match.index + fullMatch.length;
    }

    const remaining = input.slice(lastIndex).trim();
    if (remaining.length > 5) {
      segments.push(remaining);
    }
  } else {
    // Add remaining text
    const remaining = input.slice(lastIndex).trim();
    if (remaining.length > 5) {
      segments.push(remaining);
    }
  }

  // If no segments found via pattern, try splitting by common separators
  if (segments.length === 0) {
    // Split by ". " or " and " or " then " between exercises
    const parts = input.split(/(?:\.\s+|\s+and\s+|\s+then\s+|\s*;\s*)/);
    for (const part of parts) {
      const trimmed = part.trim();
      if (trimmed.length > 5) {
        segments.push(trimmed);
      }
    }
  }

  // If still only one segment, try to detect multiple exercises within it
  if (segments.length === 1) {
    const single = segments[0];
    // Look for multiple exercise names
    const foundExercises: string[] = [];
    for (const ex of exercises) {
      const exName = normalizeText(ex.name);
      if (single.includes(exName)) {
        foundExercises.push(exName);
      }
      for (const syn of ex.synonyms) {
        if (single.includes(normalizeText(syn))) {
          foundExercises.push(exName);
          break;
        }
      }
    }

    if (foundExercises.length > 1) {
      // Try to split by the exercise names
      segments.length = 0;
      const sortedExercises = foundExercises.sort((a, b) => single.indexOf(a) - single.indexOf(b));
      for (let i = 0; i < sortedExercises.length; i++) {
        const start = single.indexOf(sortedExercises[i]);
        const end = i < sortedExercises.length - 1 ? single.indexOf(sortedExercises[i + 1]) : single.length;
        const segment = single.slice(start, end).trim();
        if (segment.length > 3) segments.push(segment);
      }
    }
  }

  return segments.length > 0 ? segments : [input];
}

function parseQuantityFood(input: string, foods: Array<{ id: string; name: string; category: string; calories: number; protein: number; carbs: number; fat: number; fiber: number; servingSize: number; servingUnit: string; synonyms: string[] }>): Array<{ foodId: string; name: string; quantity: number; unit: string; calories: number; protein: number; carbs: number; fat: number; fiber: number }> {
  const results: Array<{ foodId: string; name: string; quantity: number; unit: string; calories: number; protein: number; carbs: number; fat: number; fiber: number }> = [];

  // First, split input by common separators to handle multiple foods BEFORE normalizing
  // This preserves separators like commas that normalizeText would remove
  const rawFoodSegments = input.split(/\s*(?:and|,|;)\s*/);

  for (const segment of rawFoodSegments) {
    const normalizedSegment = normalizeText(segment);

    // Remove meal type indicators from each segment to avoid interfering with food parsing
    const trimmedSegment = normalizedSegment
      .replace(/\s+(?:for|at|as)\s+(?:breakfast|lunch|dinner|snack|pre.workout|post.workout|pre.workout|post.workout)\b/gi, ' ')
      .replace(/\s+(?:breakfast|lunch|dinner|snack|pre.workout|post.workout)\s*$/gi, ' ')
      .trim();

    if (!trimmedSegment) continue;

    // Pattern: "2 bananas", "200 grams of curd", "300g chicken", "1 cup rice", "200g chicken breast"
    // Match quantity + unit + food name, stopping at common stop words
    // Food name should NOT include stop words like "for", "and", "the", "a", "an", "my", "to", "at", "in", "on", "with"
    const quantityPattern = /(\d+(?:\.\d+)?)\s*(?:pieces?|pcs?|pc|cups?|tablespoons?|tbsp|teaspoons?|tsp|grams?|g|kg|kilos?|lbs?|pounds?|oz|ounces?|ml|milliliters?|liters?|l)\s*(?:of\s+)?([a-zA-Z]+(?:\s+[a-zA-Z]+)*?)(?:\s+(?:for|and|,|;|at|in|on|the|a|an|my|to|with)|$)/gi;

    let match;
    while ((match = quantityPattern.exec(trimmedSegment)) !== null) {
      const quantity = parseFloat(match[1]);
      const unitMatch = match[0].match(/(grams?|g|kg|kilos?|lbs?|pounds?|oz|ounces?|ml|milliliters?|liters?|l|cups?|tablespoons?|tbsp|teaspoons?|tsp|pieces?|pcs?|pc)/i);
      const unit = unitMatch ? unitMatch[0] : 'g';
      let foodName = match[2].trim().toLowerCase();

      // Clean up food name - remove trailing stop words
      foodName = foodName.replace(/\s+(?:and|for|with|at|in|on|the|a|an|my|to)$/, '');

      // Find matching food
      for (const food of foods) {
        const foodNormalized = normalizeText(food.name);
        const foodSynonyms = food.synonyms.map(s => normalizeText(s));
        if (foodNormalized.includes(foodName) || foodName.includes(foodNormalized) || foodSynonyms.some(s => s.includes(foodName) || foodName.includes(s))) {
          const ratio = quantity / food.servingSize;
          results.push({
            foodId: food.id,
            name: food.name,
            quantity,
            unit: unit.replace(/s$/, ''),
            calories: Math.round(food.calories * ratio),
            protein: Math.round(food.protein * ratio * 10) / 10,
            carbs: Math.round(food.carbs * ratio * 10) / 10,
            fat: Math.round(food.fat * ratio * 10) / 10,
            fiber: Math.round((food.fiber || 0) * ratio * 10) / 10,
          });
          break;
        }
      }
    }

    // Also check for simple patterns like "banana" (assume 1 serving) in this segment
    for (const food of foods) {
      const foodNormalized = normalizeText(food.name);
      if (trimmedSegment.includes(foodNormalized) && !results.some(r => r.foodId === food.id)) {
        results.push({
          foodId: food.id,
          name: food.name,
          quantity: food.servingSize,
          unit: food.servingUnit,
          calories: food.calories,
          protein: food.protein,
          carbs: food.carbs,
          fat: food.fat,
          fiber: food.fiber || 0,
        });
      }
    }
  }

  return results;
}

export async function parseNutritionMessage(userInput: string, foods: Array<{ id: string; name: string; category: string; calories: number; protein: number; carbs: number; fat: number; fiber: number; servingSize: number; servingUnit: string; synonyms: string[] }>): Promise<ParsedNutrition | null> {
  const parsedFoods = parseQuantityFood(userInput, foods);
  if (parsedFoods.length === 0) {
    return null;
  }

  // Determine meal type from context
  const input = normalizeText(userInput);
  let mealType: ParsedNutrition['mealType'] = 'snack';
  if (input.includes('breakfast') || input.includes('morning')) mealType = 'breakfast';
  else if (input.includes('pre workout') || input.includes('pre-workout') || input.includes('before workout')) mealType = 'pre_workout';
  else if (input.includes('post workout') || input.includes('post-workout') || input.includes('after workout')) mealType = 'post_workout';
  else if (input.includes('lunch') || input.includes('midday')) mealType = 'lunch';
  else if (input.includes('dinner') || input.includes('evening') || input.includes('supper')) mealType = 'dinner';
  else if (input.includes('snack')) mealType = 'snack';

  return {
    foods: parsedFoods,
    mealType,
    date: new Date(),
  };
}

// Parse workout correction messages
interface WorkoutCorrection {
  exerciseName: string;
  field: 'weight' | 'reps' | 'set';
  oldValue: number;
  newValue: number;
  setIndex?: number;
  description: string;
  [key: string]: unknown;
}

function parseWorkoutCorrection(userInput: string, context: ChatContext): WorkoutCorrection | null {
  const input = userInput.toLowerCase();

  // Pattern: "I meant X, not Y" or "I meant X kg, not Y"
  const notPattern = /(?:meant|changed? to)\s+(\d+(?:\.\d+)?)\s*(?:kg|kgs|lbs|pounds?)?\s*,?\s*not\s+(\d+(?:\.\d+)?)\s*(?:kg|kgs|lbs|pounds?)?/;
  const match = input.match(notPattern);
  if (match) {
    const [_, newValueStr, oldValueStr] = match;
    const newValue = parseFloat(newValueStr);
    const oldValue = parseFloat(oldValueStr);

    // Try to identify the exercise from context
    const exerciseMatch = identifyExerciseFromContext(input, context.exercises);
    if (exerciseMatch) {
      return {
        exerciseName: exerciseMatch.exerciseName,
        field: 'weight',
        oldValue,
        newValue,
        description: `Weight ${oldValue}kg → ${newValue}kg`,
      };
    }
  }

  // Pattern: "Change set 2 to 11 reps" or "Set 2 was 10 reps, make it 11"
  const setChangePattern = /(?:change\s+)?set\s+(\d+)\s+(?:to|took|was)\s+(\d+)\s*(?:reps?)?/;
  const setMatch = input.match(setChangePattern);
  if (setMatch) {
    const setIndex = parseInt(setMatch[1], 10) - 1;
    const newReps = parseInt(setMatch[2], 10);

    const exerciseMatch = identifyExerciseFromContext(input, context.exercises);
    if (exerciseMatch) {
      return {
        exerciseName: exerciseMatch.exerciseName,
        field: 'reps',
        oldValue: 0,
        newValue: newReps,
        setIndex,
        description: `Set ${setIndex + 1} reps → ${newReps}`,
      };
    }
  }

  return null;
}

function identifyExerciseFromContext(input: string, exercises: Array<{ id: string; name: string; category: string; muscleGroup: string[]; equipment: string; synonyms: string[] }>): { exerciseId: string; exerciseName: string; confidence: number } | null {
  // Simple matching based on known exercises in context
  for (const ex of exercises) {
    if (input.includes(ex.name.toLowerCase())) {
      return { exerciseId: ex.id, exerciseName: ex.name, confidence: 1 };
    }
    for (const syn of ex.synonyms) {
      if (input.includes(syn.toLowerCase())) {
        return { exerciseId: ex.id, exerciseName: ex.name, confidence: 0.8 };
      }
    }
  }
  return null;
}

function detectIntent(userInput: string): string {
  const input = normalizeText(userInput);

  // Video generation requests
  if (/(generate|create|make|show|record|video|animation|demonstrate|demo).*?(exercise|workout|movement|lift|press|squat|deadlift|row|pull|push|curl|raise|extension)/.test(input) ||
      /(video|animation|demo).*?(for|of|show).*?(exercise|workout|movement)/.test(input) ||
      /show me (how to|the) .* (exercise|movement|lift)/.test(input)) {
    return 'generate_video';
  }

  // Workout correction requests (e.g., "I meant 22.5kg, not 20kg")
  const correctionPatterns = [
    /(meant|changed? to|update|modify|edit|correct)\s+(weight|reps?|set)/i,
    /(change|edit|modify)\s+(the\s+)?(weight|reps?|set)/i,
  ];
  if (correctionPatterns.some(p => p.test(input)) ||
      /not\s+\d+(?:\.\d+)?\s*(?:kg|kgs|lbs|pounds?)\b/i.test(input)) {
    return 'workout_correction';
  }

  // Workout logging
  if (/(today|just|did|completed|finished).*?(workout|exercise|set|rep|weight|lift|press|squat|deadlift|row|pull|push|curl)/.test(input) ||
      /(?:^|\s)(did|completed|finished|logged)\s+(?:my\s+)?(?:workout|exercise)/.test(input) ||
      /\d+\s*(?:kg|kgs|lbs|pounds?)\s*(?:[x×]|for)\s*\d+/.test(input) ||
      /\d+\s*(?:sets?|reps?)/.test(input)) {
    return 'log_workout';
  }

  // Water logging - check before nutrition to avoid conflicts
  if (/(drank|drink|water|hydrat)/.test(input) && /\d+/.test(input)) {
    return 'log_water';
  }

  // Nutrition logging
  if (/(ate|eat|eating|had|consumed|food|meal|breakfast|lunch|dinner|snack|calories|protein|carbs|fat|nutrition)/.test(input) &&
      !/(how|what|show|tell|explain|recommend|suggest)/.test(input)) {
    return 'log_nutrition';
  }

  // Also catch quantity + food patterns without verbs (e.g., "150g rice", "200g chicken")
  if (/\d+\s*(?:g|kg|ml|l|oz|cups?|pieces?|pcs?)\s+[a-z]+/.test(input) &&
      !/(how|what|show|tell|explain|recommend|suggest)/.test(input)) {
    return 'log_nutrition';
  }

  // Sleep logging
  if (/(slept|sleep|bed|woke|wake)/.test(input) && /\d+/.test(input)) {
    return 'log_sleep';
  }

  // Steps logging
  if (/(walked|steps|step count)/.test(input) && /\d+/.test(input)) {
    return 'log_steps';
  }

  // Weight logging
  if (/(weigh|weight|scale)/.test(input) && /\d+/.test(input)) {
    return 'log_weight';
  }

  // Questions about exercises
  if (/(how (to|do i)|explain|what is|describe|tell me about|form|technique|muscle)/.test(input)) {
    return 'exercise_info';
  }

  // Progressive overload questions - but not general nutrition/sleep questions
  if (/(progress|progressive|overload|increase|recommend|next|should i)/.test(input) &&
      !/(eat|food|meal|protein|carb|calorie|nutrition|sleep|water|hydrat)/.test(input)) {
    return 'progression_advice';
  }

  // Recovery questions
  if (/(recover|rest|sore|fatigue|tired|deload)/.test(input)) {
    return 'recovery_advice';
  }

  // General fitness questions
  if (/(goal|target|plan|routine|schedule|program)/.test(input)) {
    return 'fitness_advice';
  }

  return 'general_chat';
}

export async function generateResponse(
  userInput: string,
  context: ChatContext
): Promise<{
  message: string;
  type: ChatMessage['type'];
  metadata?: Record<string, unknown>;
  confirmationCard?: {
    title: string;
    data: Record<string, unknown>;
    actions: Array<{ label: string; action: string; data?: Record<string, unknown> }>;
  };
}> {
  const intent = detectIntent(userInput);

  switch (intent) {
    case 'log_workout': {
      // First try to parse as full workout (multi-exercise)
      const fullParsed = await parseFullWorkoutMessage(userInput, context.exercises);

      // If full workout parsing found multiple exercises or is more complete, use it
      if (fullParsed && fullParsed.exercises.length > 1) {
        const hasIncomplete = fullParsed.exercises.some(e => e.isIncomplete);
        const exerciseCount = fullParsed.exercises.length;

        // Build summary for confirmation card
        const exerciseSummaries = fullParsed.exercises.map((ex, i) => {
          const setsStr = ex.sets.map((s, si) => {
            if (s.weight === 0 && s.reps === 0) return `Set ${si + 1}: [missing weight/reps]`;
            if (s.weight === 0) return `Set ${si + 1}: [missing weight] × ${s.reps} reps`;
            if (s.reps === 0) return `Set ${si + 1}: ${s.weight}kg × [missing reps]`;
            return `Set ${si + 1}: ${s.weight}kg × ${s.reps} reps${s.rir !== undefined ? ` (RIR ${s.rir})` : ''}${s.rpe !== undefined ? ` (RPE ${s.rpe})` : ''}`;
          }).join(', ');
          return `**${ex.exerciseName}** (${Math.round(ex.confidence * 100)}%): ${setsStr}${ex.isIncomplete ? ' ⚠️ incomplete' : ''}`;
        }).join('\n');

        return {
          message: `I identified **${exerciseCount} exercise${exerciseCount > 1 ? 's' : ''}**${fullParsed.workoutType ? ` (${fullParsed.workoutType} workout)` : ''}${hasIncomplete ? '. Some exercises have missing data.' : '.'}`,
          type: 'confirmation',
          metadata: { parsedFullWorkout: fullParsed },
          confirmationCard: {
            title: 'Log Complete Workout',
            data: {
              workoutType: fullParsed.workoutType || 'Custom',
              exercises: exerciseSummaries,
              duration: fullParsed.duration ? `${fullParsed.duration} min` : 'Not specified',
              sessionRPE: fullParsed.rpe ? `${fullParsed.rpe}/10` : 'Not specified',
              date: fullParsed.date.toLocaleDateString(),
            },
            actions: [
              { label: hasIncomplete ? 'Log Anyway (fill later)' : 'Confirm & Log All', action: 'confirm_full_workout', data: { parsedFullWorkout: fullParsed } },
              { label: 'Edit Exercises', action: 'edit_full_workout', data: { parsedFullWorkout: fullParsed } },
              { label: 'Cancel', action: 'cancel', data: {} },
            ],
          },
        };
      }

      // Fall back to single exercise parsing
      const parsed = await parseWorkoutMessage(userInput, context.exercises);
      if (parsed && parsed.confidence >= 0.6) {
        return {
          message: `I identified **${parsed.exerciseName}** with ${Math.round(parsed.confidence * 100)}% confidence.`,
          type: 'confirmation',
          metadata: { parsedWorkout: parsed },
          confirmationCard: {
            title: 'Log Workout Set',
            data: {
              exercise: parsed.exerciseName,
              sets: parsed.sets.map((s, i) => `Set ${i + 1}: ${s.weight}kg × ${s.reps} reps${s.rir !== undefined ? ` (RIR ${s.rir})` : ''}${s.rpe !== undefined ? ` (RPE ${s.rpe})` : ''}`).join('\n'),
              date: parsed.date.toLocaleDateString(),
            },
            actions: [
              { label: 'Confirm & Log', action: 'confirm_workout', data: { parsedWorkout: parsed } },
              { label: 'Edit Details', action: 'edit_workout', data: { parsedWorkout: parsed } },
              { label: 'Cancel', action: 'cancel', data: {} },
            ],
          },
        };
      } else if (parsed) {
        return {
          message: `I think you might mean **${parsed.exerciseName}** (${Math.round(parsed.confidence * 100)}% confidence), but I'm not certain. Could you clarify the exercise name or describe the movement?`,
          type: 'text',
          metadata: { parsedWorkout: parsed, needsClarification: true },
        };
      }
      return {
        message: "I couldn't identify the exercise from your description. Could you tell me the exercise name or describe the movement (e.g., 'I pushed dumbbells up while lying on a bench')?",
        type: 'text',
      };
    }

    case 'log_nutrition': {
      const parsed = await parseNutritionMessage(userInput, context.foods);
      if (parsed && parsed.foods.length > 0) {
        const totalCalories = parsed.foods.reduce((sum, f) => sum + f.calories, 0);
        const totalProtein = parsed.foods.reduce((sum, f) => sum + f.protein, 0);
        const totalCarbs = parsed.foods.reduce((sum, f) => sum + f.carbs, 0);
        const totalFat = parsed.foods.reduce((sum, f) => sum + f.fat, 0);

        return {
          message: `I found **${parsed.foods.length} food item${parsed.foods.length > 1 ? 's' : ''}** for your ${parsed.mealType.replace('_', ' ')}.`,
          type: 'confirmation',
          metadata: { parsedNutrition: parsed },
          confirmationCard: {
            title: 'Log Nutrition',
            data: {
              mealType: parsed.mealType.replace('_', ' '),
              foods: parsed.foods.map(f => `${f.quantity}${f.unit} ${f.name} - ${f.calories} cal, ${f.protein}g P / ${f.carbs}g C / ${f.fat}g F`).join('\n'),
              totals: `Total: ${totalCalories} cal | ${totalProtein.toFixed(1)}g P | ${totalCarbs.toFixed(1)}g C | ${totalFat.toFixed(1)}g F`,
            },
            actions: [
              { label: 'Confirm & Log', action: 'confirm_nutrition', data: { parsedNutrition: parsed } },
              { label: 'Edit Quantities', action: 'edit_nutrition', data: { parsedNutrition: parsed } },
              { label: 'Cancel', action: 'cancel', data: {} },
            ],
          },
        };
      }
      return {
        message: "I couldn't identify the foods from your message. Could you specify quantities (e.g., '200g chicken breast', '2 bananas', '1 cup rice')?",
        type: 'text',
      };
    }

    case 'log_water': {
      const amountMatch = userInput.match(/(\d+(?:\.\d+)?)\s*(?:ml|l|liters?|glasses?|cups?)/i);
      if (amountMatch) {
        const amount = parseFloat(amountMatch[1]);
        const unit = amountMatch[0].match(/(ml|l|liters?|glasses?|cups?)/i)?.[0] || 'ml';
        const liters = unit.toLowerCase().startsWith('l') ? amount : unit.toLowerCase().includes('glass') || unit.toLowerCase().includes('cup') ? amount * 0.25 : amount / 1000;
        return {
          message: `Log **${liters.toFixed(2)}L** of water?`,
          type: 'confirmation',
          metadata: { waterAmount: liters },
          confirmationCard: {
            title: 'Log Water',
            data: { amount: `${liters.toFixed(2)}L` },
            actions: [
              { label: 'Confirm', action: 'confirm_water', data: { amount: liters } },
              { label: 'Cancel', action: 'cancel', data: {} },
            ],
          },
        };
      }
      return { message: "How much water did you drink? (e.g., '500ml', '2 glasses', '1.5L')", type: 'text' };
    }

    case 'log_sleep': {
      return {
        message: "I can help log your sleep. Please tell me what time you went to bed and woke up (e.g., 'slept 11pm to 7am' or '8 hours sleep').",
        type: 'text',
      };
    }

    case 'log_steps': {
      const stepsMatch = userInput.match(/(\d+(?:,\d{3})*(?:\.\d+)?)\s*(?:steps?)/i);
      if (stepsMatch) {
        const steps = parseInt(stepsMatch[1].replace(/,/g, ''), 10);
        return {
          message: `Log **${steps.toLocaleString()}** steps?`,
          type: 'confirmation',
          metadata: { steps },
          confirmationCard: {
            title: 'Log Steps',
            data: { steps: steps.toLocaleString() },
            actions: [
              { label: 'Confirm', action: 'confirm_steps', data: { steps } },
              { label: 'Cancel', action: 'cancel', data: {} },
            ],
          },
        };
      }
      return { message: "How many steps? (e.g., '10000 steps')", type: 'text' };
    }

    case 'log_weight': {
      const weightMatch = userInput.match(/(\d+(?:\.\d+)?)\s*(?:kg|kgs|kilos?|lbs?|pounds?)/i);
      if (weightMatch) {
        const weight = parseFloat(weightMatch[1]);
        const unit = weightMatch[0].match(/(kg|kgs|kilos?|lbs?|pounds?)/i)?.[0] || 'kg';
        const weightKg = unit.toLowerCase().startsWith('l') ? weight * 0.453592 : weight;
        return {
          message: `Log body weight as **${weightKg.toFixed(1)}kg**?`,
          type: 'confirmation',
          metadata: { weight: weightKg },
          confirmationCard: {
            title: 'Log Weight',
            data: { weight: `${weightKg.toFixed(1)}kg` },
            actions: [
              { label: 'Confirm', action: 'confirm_weight', data: { weight: weightKg } },
              { label: 'Cancel', action: 'cancel', data: {} },
            ],
          },
        };
      }
      return { message: "What's your weight? (e.g., '82.5kg' or '182lbs')", type: 'text' };
    }

    case 'exercise_info': {
      const exerciseMatch = await identifyExercise(userInput, context.exercises);
      if (exerciseMatch && exerciseMatch.confidence >= 0.5) {
        const exercise = context.exercises.find(e => e.id === exerciseMatch.exerciseId);
        if (exercise) {
          return {
            message: `**${exercise.name}**\n\n**Category:** ${exercise.category}\n**Equipment:** ${exercise.equipment}\n**Primary Muscles:** ${exercise.muscleGroup.join(', ')}\n\n**Instructions:** Available in the exercise detail page. Would you like me to help you log sets for this exercise?`,
            type: 'exercise',
            metadata: { exerciseId: exercise.id, exerciseName: exercise.name },
          };
        }
      }
      return {
        message: "Which exercise would you like information about? You can describe it (e.g., 'how to do a bench press' or 'explain the deadlift').",
        type: 'text',
      };
    }

    case 'progression_advice': {
      try {
        const progressions = await getAllExerciseProgressions(context.profileId, { lookbackSessions: 10 });
        const actionable = progressions.filter(p => p.recommendation.action !== 'maintain' && p.recommendation.confidence > 0.6);

        if (actionable.length > 0) {
          const lines = actionable.slice(0, 5).map(p => {
            let actionText = '';
            if (p.recommendation.action === 'increase_weight') {
              actionText = `Increase to ${p.recommendation.recommendedWeight}kg`;
            } else if (p.recommendation.action === 'increase_reps') {
              actionText = `Target ${p.recommendation.recommendedReps} reps`;
            } else {
              actionText = p.recommendation.action;
            }
            return `• **${p.exerciseName}**: ${p.recommendation.reason} → **${actionText}** (${Math.round(p.recommendation.confidence * 100)}% confidence)`;
          });
          return {
            message: `Based on your recent workouts, here are your top progression opportunities:\n\n${lines.join('\n')}`,
            type: 'progress_insight',
            metadata: { progressions: actionable.slice(0, 5) },
          };
        }
        return {
          message: "Your exercises are progressing well! Keep consistent with your current weights and rep ranges. Want me to check a specific exercise?",
          type: 'text',
        };
      } catch {
        return {
          message: "I need more workout data to give progression recommendations. Complete a few more sessions first!",
          type: 'text',
        };
      }
    }

    case 'recovery_advice': {
      const insights = await generateCoachInsights(context.profileId, { days: 7, includeProgressions: false });
      const recoveryInsights = insights.insights.filter(i => i.type === 'recovery' || i.type === 'sleep');

      if (recoveryInsights.length > 0) {
        return {
          message: `**Recovery Status**\n\n${recoveryInsights.map(i => `• **${i.title}**: ${i.message}`).join('\n\n')}`,
          type: 'progress_insight',
          metadata: { insights: recoveryInsights },
        };
      }
      return {
        message: "Your recovery looks good! Make sure you're getting 7-9 hours sleep, staying hydrated, and managing stress. How are you feeling today?",
        type: 'text',
      };
    }

    case 'fitness_advice': {
      const summary = await getWeeklySummary(context.profileId);
      return {
        message: `**Your Weekly Summary**\n\n• Workouts: ${summary.workouts.completed}/${summary.workouts.total} (${summary.workouts.totalVolume.toLocaleString()}kg volume)\n• Avg Calories: ${summary.nutrition.avgCalories.toFixed(0)} (target: ${context.profile.targetCalories || 2500})\n• Avg Protein: ${summary.nutrition.avgProtein.toFixed(0)}g (target: ${context.profile.targetProtein || 180})\n• Avg Steps: ${summary.steps.avgSteps.toLocaleString()}\n• Avg Sleep: ${summary.sleep.avgDuration}h (quality: ${summary.sleep.avgQuality}/10)\n• Water: ${summary.water.avgLiters.toFixed(1)}L avg\n• Habits: ${summary.habits.completionRate.toFixed(0)}% completion\n\nWhat would you like to focus on?`,
        type: 'workout_summary',
        metadata: { summary },
      };
    }

    case 'generate_video': {
      const exerciseMatch = await identifyExercise(userInput, context.exercises);
      if (exerciseMatch && exerciseMatch.confidence >= 0.4) {
        const animation = getExerciseAnimation(exerciseMatch.exerciseName);
        if (animation) {
          return {
            message: `I can generate a 3D animated video for **${animation.name}**! The video will show proper form with a procedural skeletal model, muscle highlighting, and multiple camera angles.`,
            type: 'confirmation',
            metadata: { exerciseId: exerciseMatch.exerciseId, exerciseName: animation.name, animationId: animation.id },
            confirmationCard: {
              title: 'Generate Exercise Video',
              data: {
                exercise: animation.name,
                duration: `${animation.duration}s per rep`,
                primaryMuscles: animation.primaryMuscles.join(', '),
                equipment: animation.equipment || 'Bodyweight',
              },
              actions: [
                { label: 'Generate Video', action: 'confirm_generate_video', data: { exerciseId: exerciseMatch.exerciseId, exerciseName: animation.name, animationId: animation.id } },
                { label: 'Cancel', action: 'cancel', data: {} },
              ],
            },
          };
        } else {
          return {
            message: `I found **${exerciseMatch.exerciseName}** but it doesn't have a 3D animation yet. Currently supported exercises: ${Object.values(getAllExerciseAnimations()).map(a => a.name).join(', ')}`,
            type: 'text',
          };
        }
      }
      return {
        message: "Which exercise would you like me to generate a video for? You can say things like 'generate a video for bench press' or 'show me how to do squats'.",
        type: 'text',
      };
    }

    case 'workout_correction': {
      // Parse correction messages like "I meant 95kg, not 100kg" or "Change set 2 to 11 reps"
      const correction = parseWorkoutCorrection(userInput, context);
      if (correction) {
        return {
          message: `Update **${correction.exerciseName}** - ${correction.description}`,
          type: 'correction_confirm',
          metadata: { correction },
          confirmationCard: {
            title: 'Confirm Correction',
            data: {
              exercise: correction.exerciseName,
              field: correction.field,
              oldValue: correction.oldValue,
              newValue: correction.newValue,
              setIndex: correction.setIndex,
            },
            actions: [
              { label: 'Apply Change', action: 'apply_correction', data: correction },
              { label: 'Cancel', action: 'cancel', data: {} },
            ],
          },
        };
      }
      return {
        message: "I'm not sure what correction you'd like to make. Try saying something like: 'I meant 95kg, not 100kg' or 'Change set 2 to 11 reps'.",
        type: 'text',
      };
    }

    default: {
      const responses = [
        "I'm here to help with your fitness journey! You can ask me to log workouts, track nutrition, check progress, get exercise guidance, or generate exercise videos.",
        "Try saying things like:\n• 'I did bench press 60kg for 3 sets of 10'\n• 'I ate 200g chicken and 150g rice for lunch'\n• 'How do I do a proper deadlift?'\n• 'What should I progress on this week?'\n• 'Generate a video for squats'\n• 'Log 500ml water'",
        "I can help you log workouts, nutrition, water, sleep, steps, and weight — all using natural language. What would you like to do?",
      ];
      return {
        message: responses[Math.floor(Math.random() * responses.length)],
        type: 'text',
      };
    }
  }
}

export async function executeConfirmation(
  action: string,
  data: Record<string, unknown>,
  profileId: string
): Promise<{ success: boolean; message: string; type?: string; metadata?: Record<string, unknown> }> {
  try {
    switch (action) {
      case 'confirm_workout': {
        const parsed = data.parsedWorkout as ParsedWorkout;
        // Create or get active workout session
        let session = await prisma.workoutSession.findFirst({
          where: { profileId, status: 'active' },
          orderBy: { startTime: 'desc' },
        });

        if (!session) {
          session = await prisma.workoutSession.create({
            data: {
              profileId,
              name: `Workout ${new Date().toLocaleDateString()}`,
              status: 'active',
              startTime: new Date(),
            },
          });
        }

        // Find next available order
        const existingExercises = await prisma.workoutSessionExercise.findMany({
          where: { sessionId: session.id },
          select: { order: true },
        });
        const nextOrder = existingExercises.length > 0 ? Math.max(...existingExercises.map(e => e.order)) + 1 : 1;

        // Add exercise to session
        const sessionExercise = await prisma.workoutSessionExercise.create({
          data: {
            sessionId: session.id,
            exerciseId: parsed.exerciseId,
            order: nextOrder,
            notes: parsed.notes,
          },
        });

        // Add sets
        for (let i = 0; i < parsed.sets.length; i++) {
          const set = parsed.sets[i];
          await prisma.workoutSet.create({
            data: {
              sessionExerciseId: sessionExercise.id,
              setNumber: i + 1,
              weight: set.weight,
              reps: set.reps,
              rir: set.rir,
              rpe: set.rpe,
              completed: true,
              isWarmup: set.isWarmup || false,
              completedAt: new Date(),
            },
          });
        }

        // Complete session if this was the last exercise
        await prisma.workoutSession.update({
          where: { id: session.id },
          data: { status: 'completed', endTime: new Date() },
        });

        return { success: true, message: `✅ Logged **${parsed.exerciseName}** — ${parsed.sets.length} set${parsed.sets.length > 1 ? 's' : ''} saved!` };
      }

      case 'confirm_full_workout': {
        const parsed = data.parsedFullWorkout as ParsedFullWorkout;
        // Create or get active workout session
        let session = await prisma.workoutSession.findFirst({
          where: { profileId, status: 'active' },
          orderBy: { startTime: 'desc' },
        });

        if (!session) {
          session = await prisma.workoutSession.create({
            data: {
              profileId,
              name: parsed.workoutType ? `${parsed.workoutType.charAt(0).toUpperCase() + parsed.workoutType.slice(1)} Workout ${new Date().toLocaleDateString()}` : `Workout ${new Date().toLocaleDateString()}`,
              status: 'active',
              startTime: new Date(),
              notes: parsed.notes,
              rpe: parsed.rpe,
            },
          });
        } else {
          // Update session with workout type and RPE if provided
          await prisma.workoutSession.update({
            where: { id: session.id },
            data: {
              name: parsed.workoutType ? `${parsed.workoutType.charAt(0).toUpperCase() + parsed.workoutType.slice(1)} Workout ${new Date().toLocaleDateString()}` : session.name,
              notes: parsed.notes,
              rpe: parsed.rpe ?? session.rpe,
            },
          });
        }

        let exerciseCount = 0;
        let totalSets = 0;

        // Add each exercise to session
        for (let exIndex = 0; exIndex < parsed.exercises.length; exIndex++) {
          const ex = parsed.exercises[exIndex];

          // Find next available order
          const existingExercises = await prisma.workoutSessionExercise.findMany({
            where: { sessionId: session.id },
            select: { order: true },
          });
          const nextOrder = existingExercises.length > 0 ? Math.max(...existingExercises.map(e => e.order)) + 1 : 1;

          // Add exercise to session
          const sessionExercise = await prisma.workoutSessionExercise.create({
            data: {
              sessionId: session.id,
              exerciseId: ex.exerciseId,
              order: nextOrder,
              notes: ex.notes,
            },
          });

          exerciseCount++;

          // Add sets - skip incomplete ones (weight=0 or reps=0)
          for (let i = 0; i < ex.sets.length; i++) {
            const set = ex.sets[i];
            // Only log complete sets (has both weight and reps)
            if (set.weight > 0 && set.reps > 0) {
              await prisma.workoutSet.create({
                data: {
                  sessionExerciseId: sessionExercise.id,
                  setNumber: i + 1,
                  weight: set.weight,
                  reps: set.reps,
                  rir: set.rir,
                  rpe: set.rpe,
                  completed: true,
                  isWarmup: set.isWarmup || false,
                  completedAt: new Date(),
                },
              });
              totalSets++;
            }
          }
        }

        // Complete session
        await prisma.workoutSession.update({
          where: { id: session.id },
          data: { status: 'completed', endTime: new Date() },
        });

        const incompleteExercises = parsed.exercises.filter(e => e.isIncomplete);
        let message = `✅ Logged **${exerciseCount} exercise${exerciseCount > 1 ? 's' : ''}** (${totalSets} set${totalSets > 1 ? 's' : ''}) to ${parsed.workoutType || 'custom'} workout!`;
        if (incompleteExercises.length > 0) {
          message += ` ${incompleteExercises.length} exercise${incompleteExercises.length > 1 ? 's' : ''} had missing data and were skipped. You can add them later from the workout page.`;
        }
        return { success: true, message };
      }

      case 'confirm_nutrition': {
        const parsed = data.parsedNutrition as ParsedNutrition;

        // Create or get meal for this date and type
        const parsedDate = new Date(parsed.date);
        const dateStr = parsedDate.toISOString().split('T')[0];
        const startOfDay = new Date(dateStr);
        const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);
        let meal = await prisma.meal.findFirst({
          where: {
            profileId,
            date: { gte: startOfDay, lt: endOfDay },
            type: parsed.mealType,
          },
        });

        if (!meal) {
          meal = await prisma.meal.create({
            data: {
              profileId,
              type: parsed.mealType,
              date: parsedDate,
              name: `${parsed.mealType.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())} - ${new Date().toLocaleDateString()}`,
              calories: 0,
              protein: 0,
              carbs: 0,
              fat: 0,
            },
          });
        }

        // Add foods to meal
        for (const food of parsed.foods) {
          await prisma.mealFood.create({
            data: {
              mealId: meal.id,
              foodId: food.foodId,
              name: food.name,
              amount: food.quantity,
              unit: food.unit,
              calories: food.calories,
              protein: food.protein,
              carbs: food.carbs,
              fat: food.fat,
              fiber: food.fiber,
            },
          });
        }

        // Update meal totals
        const totalCalories = parsed.foods.reduce((sum, f) => sum + f.calories, 0);
        const totalProtein = parsed.foods.reduce((sum, f) => sum + f.protein, 0);
        const totalCarbs = parsed.foods.reduce((sum, f) => sum + f.carbs, 0);
        const totalFat = parsed.foods.reduce((sum, f) => sum + f.fat, 0);
        const totalFiber = parsed.foods.reduce((sum, f) => sum + (f.fiber || 0), 0);

        await prisma.meal.update({
          where: { id: meal.id },
          data: {
            calories: { increment: totalCalories },
            protein: { increment: totalProtein },
            carbs: { increment: totalCarbs },
            fat: { increment: totalFat },
            fiber: { increment: totalFiber },
          },
        });

        return { success: true, message: `✅ Logged **${parsed.foods.length} food item${parsed.foods.length > 1 ? 's' : ''}** to ${parsed.mealType.replace('_', ' ')}!` };
      }

      case 'confirm_water': {
        await prisma.waterEntry.create({
          data: {
            profileId,
            date: new Date(),
            amount: data.amount as number,
            goal: 3.5,
          },
        });
        return { success: true, message: `✅ Logged **${(data.amount as number).toFixed(2)}L** of water!` };
      }

      case 'confirm_steps': {
        await prisma.stepsEntry.create({
          data: {
            profileId,
            date: new Date(),
            steps: data.steps as number,
            goal: 10000,
          },
        });
        return { success: true, message: `✅ Logged **${(data.steps as number).toLocaleString()}** steps!` };
      }

      case 'confirm_weight': {
        await prisma.measurement.create({
          data: {
            profileId,
            date: new Date(),
            weight: data.weight as number,
            bodyFat: null,
          },
        });
        return { success: true, message: `✅ Logged weight as **${(data.weight as number).toFixed(1)}kg**!` };
      }

      case 'confirm_generate_video': {
        const { exerciseName, animationId } = data as { exerciseName: string; animationId: string };
        // Video generation is handled client-side via the Exercise3DViewer component
        // This confirmation just acknowledges the request
        return { success: true, message: `🎬 Ready to generate video for **${exerciseName}**! Open the Exercise Video Generator page to create and record your 3D animation.` };
      }

      case 'edit_full_workout': {
        // Return the parsed full workout data for editing
        const parsed = data.parsedFullWorkout as ParsedFullWorkout;
        return {
          success: true,
          message: 'edit_full_workout',
          type: 'edit_full_workout',
          metadata: { parsedFullWorkout: parsed },
        };
      }

      case 'apply_correction': {
        // Apply a workout correction
        const correction = data.correction as WorkoutCorrection;

        // Find the most recent workout session for this exercise
        const recentSession = await prisma.workoutSession.findFirst({
          where: { profileId, status: 'completed' },
          orderBy: { endTime: 'desc' },
          include: {
            exercises: {
              include: { sets: true },
              orderBy: { order: 'asc' },
            },
          },
        });

        if (!recentSession) {
          return { success: false, message: 'No recent workout to correct.' };
        }

        // Find the exercise in the session
        const sessionExercise = recentSession.exercises.find(e =>
          e.exerciseId === `exercise-${correction.exerciseName.toLowerCase().replace(/\s+/g, '-')}` ||
          e.exerciseId.includes(correction.exerciseName.toLowerCase().replace(/\s+/g, '-'))
        );

        if (!sessionExercise) {
          return { success: false, message: `Exercise ${correction.exerciseName} not found in recent workout.` };
        }

        // Apply the correction
        if (correction.setIndex !== undefined && correction.field === 'reps') {
          const set = sessionExercise.sets[correction.setIndex];
          if (set) {
            await prisma.workoutSet.update({
              where: { id: set.id },
              data: { reps: correction.newValue },
            });
            return { success: true, message: `✅ Updated **Set ${correction.setIndex + 1} reps** to ${correction.newValue} for ${correction.exerciseName}.` };
          }
        }

        // For weight correction, update the most recent incomplete set or create a new one
        const incompleteSet = sessionExercise.sets.find(s => s.completed && s.weight > 0 && s.reps > 0);
        if (!incompleteSet) {
          return { success: false, message: 'No sets to correct in the recent workout.' };
        }

        await prisma.workoutSet.update({
          where: { id: incompleteSet.id },
          data: { weight: correction.newValue },
        });

        return { success: true, message: `✅ Updated **weight** to ${correction.newValue}kg for ${correction.exerciseName}.` };
      }

      default:
        return { success: false, message: 'Unknown action' };
    }
  } catch (error) {
    console.error('Confirmation error:', error);
    return { success: false, message: `Failed to save: ${error instanceof Error ? error.message : 'Unknown error'}` };
  }
}

export async function getChatContext(profileId: string): Promise<ChatContext> {
  const [profile, settings, exercises, foods, recentWorkouts, recentNutrition, recentMeasurements] = await Promise.all([
    prisma.profile.findUnique({ where: { id: profileId } }),
    prisma.settings.findUnique({ where: { profileId } }),
    prisma.exercise.findMany({ where: { OR: [{ profileId: null }, { profileId }] } }),
    prisma.food.findMany({ where: { OR: [{ profileId }, { isVerified: true }] } }),
    prisma.workoutSession.findMany({
      where: { profileId, status: 'completed' },
      include: { exercises: { include: { sets: true, exercise: true } } },
      orderBy: { date: 'desc' },
      take: 10,
    }),
    prisma.meal.findMany({
      where: { profileId },
      include: { foods: true },
      orderBy: { date: 'desc' },
      take: 14,
    }),
    prisma.measurement.findMany({
      where: { profileId },
      orderBy: { date: 'desc' },
      take: 30,
    }),
  ]);

  return {
    profileId,
    profile: {
      name: profile?.name ?? null,
      targetCalories: settings?.targetCalories ?? null,
      targetProtein: settings?.targetProtein ?? null,
      targetCarbs: settings?.targetCarbs ?? null,
      targetFat: settings?.targetFat ?? null,
      targetFiber: settings?.targetFiber ?? null,
      weight: profile?.weight ?? null,
      height: profile?.height ?? null,
      age: profile?.birthDate ? Math.floor((Date.now() - profile.birthDate.getTime()) / (365.25 * 24 * 60 * 60 * 1000)) : null,
      gender: profile?.gender ?? null,
      activityLevel: profile?.activityLevel ?? null,
      goal: profile?.fitnessGoal ?? null,
    },
    recentWorkouts: recentWorkouts.map(w => ({
      id: w.id,
      name: w.name,
      date: w.date,
      exercises: w.exercises.map(e => ({
        exerciseId: e.exerciseId,
        exerciseName: e.exercise.name,
        sets: e.sets.map(s => ({ weight: s.weight, reps: s.reps, rir: s.rir ?? undefined, rpe: s.rpe ?? undefined })),
      })),
    })),
    recentNutrition: recentNutrition.map(m => ({
      date: m.date,
      totals: m.foods.reduce((acc, f) => ({
        calories: acc.calories + f.calories,
        protein: acc.protein + f.protein,
        carbs: acc.carbs + f.carbs,
        fat: acc.fat + f.fat,
        fiber: acc.fiber + (f.fiber || 0),
      }), { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }),
    })),
    recentMeasurements: recentMeasurements.map(m => ({
      date: m.date,
      weight: m.weight ?? 0,
      bodyFat: m.bodyFat ?? 0,
    })),
    exercises: exercises.map(e => ({
      id: e.id,
      name: e.name,
      category: e.category,
      muscleGroup: typeof e.muscleGroup === 'string' ? JSON.parse(e.muscleGroup) : e.muscleGroup,
      equipment: e.equipment ?? 'bodyweight',
      synonyms: EXERCISE_SYNONYMS[normalizeText(e.name)] || [],
    })),
    foods: foods.map(f => ({
      id: f.id,
      name: f.name,
      category: f.categoryId ?? '',
      calories: f.calories,
      protein: f.protein,
      carbs: f.carbs,
      fat: f.fat,
      fiber: f.fiber ?? 0,
      servingSize: f.servingSize ?? 100,
      servingUnit: f.servingUnit ?? 'g',
      synonyms: [],
    })),
  };
}