/**
 * Deterministic natural-language parsers for the FORGE assistant.
 *
 * These are pure functions (no database, no network) so they can be unit
 * tested. They extract structured data from messages such as
 * "3 sets of 10 reps with 20 kg dumbbells" or "2 bananas and 250 ml milk".
 * They never invent values: anything they cannot find is left undefined so the
 * caller can ask the user for it.
 */

export const LB_TO_KG = 0.45359237;

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/(\d),(\d{3})\b/g, '$1$2') // thousands separators: 8,500 -> 8500
    .replace(/\.(?!\d)/g, ' ') // sentence periods (keep decimal points)
    .replace(/[^a-z0-9.\s×x/-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const WORD_NUMBERS: Record<string, number> = {
  a: 1, an: 1, one: 1, single: 1, two: 2, couple: 2, three: 3, four: 4, five: 5, six: 6,
  seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, half: 0.5,
};

function num(s: string | undefined): number | undefined {
  if (s == null) return undefined;
  const n = Number(s);
  if (Number.isFinite(n)) return n;
  return WORD_NUMBERS[s.toLowerCase()];
}

const round1 = (n: number) => Math.round(n * 10) / 10;

// ---------------------------------------------------------------------------
// Workouts
// ---------------------------------------------------------------------------

export interface ParsedSet {
  weight: number | null; // kg (per dumbbell when perDumbbell)
  reps: number | null;
}

export interface ParsedWorkoutLog {
  sets: ParsedSet[];
  perDumbbell: boolean;
  /** Original unit if the user wrote pounds (weights are converted to kg). */
  convertedFromLbs: boolean;
  bodyweight: boolean;
}

const WEIGHT_RE = /(\d+(?:\.\d+)?)\s*(kg|kgs|kilos?|kilograms?|lbs?|pounds?)\b/;

/** Parse sets / reps / weight from a workout description. */
export function parseWorkoutLog(message: string): ParsedWorkoutLog {
  const text = normalize(message);
  const convertedFromLbs = /\d\s*(lbs?|pounds?)\b/.test(text);
  const toKg = (value: number, unit: string) => (/^(lb|lbs|pound|pounds)$/.test(unit) ? round1(value * LB_TO_KG) : value);
  const perDumbbell =
    /\bdumbbells?\b|\bdbs?\b/.test(text) && (/\beach\b|per (hand|side|dumbbell)|\d\s*(kg|kgs|lbs?)\s*dumbbells?/.test(text) || /\bdumbbell/.test(text));
  const bodyweight = /\bbody ?weight\b|\bbw\b/.test(text);

  // 1) Explicit per-set list: "60x10, 70x8, 80x6" or "60kg x 10, 70kg x 8"
  const listRe = /(\d+(?:\.\d+)?)\s*(kg|kgs|lbs?)?\s*[x×]\s*(\d+)(?!\s*(?:sets?|x|×))/g;
  const pairs: { w: number; r: number; unit?: string }[] = [];
  let m: RegExpExecArray | null;
  const setsTimesReps = /(\d+)\s*(?:sets?\s*)?[x×]\s*(\d+)\s*(?:reps?)?/;
  const sxr = setsTimesReps.exec(text);
  while ((m = listRe.exec(text)) !== null) {
    pairs.push({ w: Number(m[1]), r: Number(m[3]), unit: m[2] });
  }

  const setsOfReps =
    /(\d+|one|two|three|four|five|six)\s*sets?\s*(?:of|x|×|with|for)?\s*(\d+)\s*(?:reps?|repetitions)?/.exec(text) ||
    /(\d+)\s*reps?\s*(?:for|x|×)\s*(\d+|one|two|three|four|five|six)\s*sets?/.exec(text);
  const weightMatch = WEIGHT_RE.exec(text);
  const weight = weightMatch ? toKg(Number(weightMatch[1]), weightMatch[2]) : null;

  // "3 sets of 10 reps (with 20 kg)" — the most common phrasing.
  if (setsOfReps) {
    const isRepsFirst = /reps?\s*(?:for|x|×)/.test(setsOfReps[0]);
    const setCount = num(isRepsFirst ? setsOfReps[2] : setsOfReps[1]) ?? 0;
    const reps = num(isRepsFirst ? setsOfReps[1] : setsOfReps[2]) ?? null;
    if (setCount > 0 && setCount <= 20) {
      return {
        sets: Array.from({ length: setCount }, () => ({ weight, reps })),
        perDumbbell,
        convertedFromLbs,
        bodyweight,
      };
    }
  }

  // "60kg 3x8" — weight + sets×reps
  if (sxr && weightMatch && !/(kg|kgs|lbs?)\s*[x×]/.test(text)) {
    const setCount = Number(sxr[1]);
    const reps = Number(sxr[2]);
    if (setCount > 0 && setCount <= 20 && reps > 0 && reps <= 100) {
      return { sets: Array.from({ length: setCount }, () => ({ weight, reps })), perDumbbell, convertedFromLbs, bodyweight };
    }
  }

  // Per-set list (weight x reps)
  if (pairs.length > 0) {
    return {
      sets: pairs.map((p) => ({ weight: p.unit ? toKg(p.w, p.unit) : p.w, reps: p.r })),
      perDumbbell,
      convertedFromLbs,
      bodyweight,
    };
  }

  // "100kg for 5"
  const forReps = /(\d+(?:\.\d+)?)\s*(kg|kgs|lbs?)\s*(?:for)\s*(\d+)/.exec(text);
  if (forReps) {
    return {
      sets: [{ weight: toKg(Number(forReps[1]), forReps[2]), reps: Number(forReps[3]) }],
      perDumbbell,
      convertedFromLbs,
      bodyweight,
    };
  }

  // "10 reps" with optional weight → one set
  const repsOnly = /(\d+)\s*reps?\b/.exec(text);
  if (repsOnly) {
    return { sets: [{ weight, reps: Number(repsOnly[1]) }], perDumbbell, convertedFromLbs, bodyweight };
  }

  return { sets: [], perDumbbell, convertedFromLbs, bodyweight };
}

export interface ExerciseCandidate {
  id: string;
  name: string;
  category: string;
  equipment: string | null;
}

const EQUIPMENT_WORDS: Record<string, string[]> = {
  dumbbell: ['dumbbell', 'dumbbells', 'db', 'dbs'],
  barbell: ['barbell', 'bar', 'bb'],
  cable: ['cable', 'cables', 'pulley'],
  machine: ['machine', 'smith'],
  bodyweight: ['bodyweight', 'body weight', 'bw'],
};

const EXERCISE_SYNONYMS: Record<string, string[]> = {
  'bench press': ['bench', 'flat bench', 'chest press'],
  'back squat': ['squat', 'squats', 'back squats'],
  deadlift: ['deadlifts', 'conventional deadlift'],
  'overhead press': ['ohp', 'military press', 'shoulder press'],
  'pull ups': ['pullups', 'pull up', 'chin ups', 'chinups'],
  'lat pulldown': ['pulldown', 'pull down', 'lat pull down'],
  'barbell row': ['bent over row', 'bent-over row', 'rows'],
  'romanian deadlift': ['rdl', 'rdls'],
  'lateral raises': ['lateral raise', 'side raise', 'side raises', 'lat raise'],
  'tricep pushdowns': ['pushdown', 'pushdowns', 'tricep pushdown', 'triceps pushdown'],
  'hammer curls': ['hammer curl'],
  'barbell curl': ['bicep curl', 'biceps curl', 'curls'],
  'leg press': ['leg presses'],
  'walking lunges': ['lunges', 'lunge'],
  'dumbbell bench press': ['db bench', 'dumbbell bench', 'db bench press', 'dumbbell press'],
  'incline dumbbell press': ['incline db press', 'incline press', 'incline bench'],
};

function tokens(s: string) {
  return normalize(s).split(' ').filter(Boolean);
}

/**
 * Find the best matching exercise. Equipment words in the message are used to
 * disambiguate (e.g. "dumbbell bench press" must not match barbell Bench Press
 * if a dumbbell variant exists, and is flagged if it doesn't).
 */
export function matchExercise(
  message: string,
  exercises: ExerciseCandidate[],
): { exercise: ExerciseCandidate; confidence: number; equipmentMismatch: boolean } | null {
  const text = ` ${normalize(message)} `;
  const mentioned = Object.entries(EQUIPMENT_WORDS)
    .filter(([, words]) => words.some((w) => text.includes(` ${w} `)))
    .map(([k]) => k);

  let best: { exercise: ExerciseCandidate; score: number } | null = null;
  for (const ex of exercises) {
    const name = normalize(ex.name);
    const variants = [name, ...(EXERCISE_SYNONYMS[name] ?? [])];
    let score = 0;
    for (const v of variants) {
      if (text.includes(` ${v} `)) score = Math.max(score, 60 + v.length);
    }
    if (score === 0) {
      // Partial: all significant tokens of the name present
      const nameTokens = tokens(ex.name).filter((t) => t.length > 2);
      const hits = nameTokens.filter((t) => text.includes(` ${t} `) || text.includes(` ${t}s `)).length;
      if (nameTokens.length > 0 && hits === nameTokens.length) score = 40 + hits * 5;
      else if (hits > 0) score = 15 * hits;
    }
    if (score === 0) continue;
    // A variant qualifier in the exercise name that the user did NOT say
    // ("incline", "seated", …) means it's probably a different exercise.
    const qualifiers = ['incline', 'decline', 'seated', 'standing', 'single', 'reverse', 'close', 'wide', 'sumo', 'front', 'romanian', 'bulgarian', 'walking', 'overhead'];
    for (const q of qualifiers) {
      if (name.includes(q) && !text.includes(` ${q} `)) score -= 35;
    }
    const eq = (ex.equipment ?? '').toLowerCase();
    if (mentioned.length > 0) {
      if (mentioned.includes(eq)) score += 30;
      else score -= 25;
    }
    if (!best || score > best.score) best = { exercise: ex, score };
  }
  if (!best || best.score < 30) return null;
  const eq = (best.exercise.equipment ?? '').toLowerCase();
  return {
    exercise: best.exercise,
    confidence: Math.min(1, best.score / 100),
    equipmentMismatch: mentioned.length > 0 && !mentioned.includes(eq),
  };
}

// ---------------------------------------------------------------------------
// Food
// ---------------------------------------------------------------------------

export interface FoodCandidate {
  id: string;
  name: string;
  calories: number; // per 100 g
  protein: number;
  carbs: number;
  fat: number;
  fiber: number | null;
  servingSize: number | null;
  servingUnit: string | null;
}

export interface ParsedFoodItem {
  query: string;
  quantity: number;
  unit: 'g' | 'ml' | 'piece' | 'cup' | 'serving';
}

/**
 * Typical edible weight of one piece for countable foods (grams). Used when
 * the user says "2 bananas" and the food database has no per-piece serving.
 * These are approximations and are shown to the user in the confirmation.
 */
export const PIECE_WEIGHTS_G: Record<string, number> = {
  banana: 118, apple: 182, orange: 131, egg: 50, 'boiled egg': 50, roti: 40, chapati: 40,
  idli: 40, dosa: 85, 'bread slice': 30, bread: 30, slice: 30, paratha: 80, samosa: 60,
  mango: 200, guava: 100, kiwi: 75, date: 8, almond: 1.2, walnut: 4, biscuit: 10,
};

const UNIT_ALIASES: Record<string, ParsedFoodItem['unit']> = {
  g: 'g', gm: 'g', gms: 'g', gram: 'g', grams: 'g', kg: 'g',
  ml: 'ml', l: 'ml', litre: 'ml', liter: 'ml', litres: 'ml', liters: 'ml',
  cup: 'cup', cups: 'cup', glass: 'ml', glasses: 'ml', bowl: 'cup', bowls: 'cup',
  piece: 'piece', pieces: 'piece', pc: 'piece', pcs: 'piece', slice: 'piece', slices: 'piece',
  serving: 'serving', servings: 'serving', scoop: 'serving', scoops: 'serving',
};

const FILLER = /\b(i|ive|i have|had|ate|eaten|eat|drank|drink|for|my|breakfast|lunch|dinner|snack|today|just|some|of|about|around|approximately|also)\b/g;

export function parseFoodItems(message: string): ParsedFoodItem[] {
  const text = normalize(message).replace(FILLER, ' ').replace(/\s+/g, ' ').trim();
  const parts = text.split(/\s*(?:,|\band\b|\bwith\b|\+|&)\s*/).map((p) => p.trim()).filter(Boolean);
  const out: ParsedFoodItem[] = [];
  for (const part of parts) {
    const m = /^(\d+(?:\.\d+)?|a|an|one|two|three|four|five|six|half|couple)?\s*(g|gm|gms|grams?|kg|ml|l|litres?|liters?|cups?|glass(?:es)?|bowls?|pieces?|pcs?|pc|slices?|servings?|scoops?)?\s*(?:of\s+)?(.+)$/.exec(part);
    if (!m || !m[3]) continue;
    let qty = num(m[1]) ?? 1;
    const rawUnit = m[2];
    let unit: ParsedFoodItem['unit'] = rawUnit ? UNIT_ALIASES[rawUnit] ?? 'g' : 'piece';
    if (rawUnit === 'kg') qty *= 1000;
    if (rawUnit && /^(l|litres?|liters?)$/.test(rawUnit)) qty *= 1000;
    if (rawUnit && /^glass/.test(rawUnit)) qty *= 250;
    const query = m[3].replace(/\b(of)\b/g, '').trim();
    if (!query || /^\d+$/.test(query)) continue;
    // "2 bananas" → piece; bare numbers ≥ 20 with no unit are almost always grams ("200 chicken").
    if (!rawUnit && m[1] && qty >= 20) unit = 'g';
    out.push({ query, quantity: qty, unit });
  }
  return out;
}

function singular(word: string) {
  if (word.endsWith('ies')) return word.slice(0, -3) + 'y';
  if (word.endsWith('oes')) return word.slice(0, -2);
  if (word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
  return word;
}

export function matchFood(query: string, foods: FoodCandidate[]): FoodCandidate | null {
  const q = singular(normalize(query));
  const qTokens = q.split(' ').map(singular);
  let best: { food: FoodCandidate; score: number } | null = null;
  for (const f of foods) {
    const name = normalize(f.name.replace(/\(.*?\)/g, ' '));
    const nTokens = name.split(' ').map(singular).filter(Boolean);
    let score = 0;
    if (nTokens.join(' ') === qTokens.join(' ')) score = 100;
    else if (qTokens.every((t) => nTokens.includes(t))) score = 70 - (nTokens.length - qTokens.length) * 5;
    else if (nTokens.every((t) => qTokens.includes(t))) score = 60;
    else {
      const hits = qTokens.filter((t) => t.length > 2 && nTokens.includes(t)).length;
      score = hits > 0 ? 20 * hits : 0;
    }
    if (score > (best?.score ?? 0)) best = { food: f, score };
  }
  return best && best.score >= 40 ? best.food : null;
}

export interface ResolvedFood {
  foodId: string;
  name: string;
  quantity: number;
  unit: string;
  grams: number;
  assumption: string | null;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

/** Convert a parsed item to grams and compute macros (Food macros are per 100 g). */
export function resolveFood(item: ParsedFoodItem, food: FoodCandidate): ResolvedFood {
  let grams: number;
  let assumption: string | null = null;
  const key = singular(normalize(item.query));
  switch (item.unit) {
    case 'g':
      grams = item.quantity;
      break;
    case 'ml':
      grams = item.quantity;
      assumption = 'ml counted as grams (density ≈ 1)';
      break;
    case 'cup':
      grams = item.quantity * 240;
      assumption = '1 cup ≈ 240 g';
      break;
    case 'serving':
      grams = item.quantity * (food.servingSize ?? 100);
      assumption = `1 serving = ${food.servingSize ?? 100} g`;
      break;
    case 'piece':
    default: {
      const perPiece =
        food.servingUnit === 'piece' && food.servingSize
          ? food.servingSize
          : PIECE_WEIGHTS_G[key] ?? PIECE_WEIGHTS_G[singular(normalize(food.name))] ?? food.servingSize ?? 100;
      grams = item.quantity * perPiece;
      assumption = `1 ${key} ≈ ${perPiece} g`;
    }
  }
  const f = grams / 100;
  return {
    foodId: food.id,
    name: food.name,
    quantity: item.quantity,
    unit: item.unit,
    grams: Math.round(grams),
    assumption,
    calories: Math.round(food.calories * f),
    protein: round1(food.protein * f),
    carbs: round1(food.carbs * f),
    fat: round1(food.fat * f),
    fiber: round1((food.fiber ?? 0) * f),
  };
}

// ---------------------------------------------------------------------------
// Water, body weight, sleep, steps, cardio, corrections
// ---------------------------------------------------------------------------

/** Liters of water mentioned, or null. */
export function parseWater(message: string): number | null {
  const text = normalize(message);
  if (!/\bwater\b|\bdrank\b|\bhydrat/.test(text)) return null;
  let m = /(\d+(?:\.\d+)?)\s*(ml|milliliters?|millilitres?)\b/.exec(text);
  if (m) return Number(m[1]) / 1000;
  m = /(\d+(?:\.\d+)?)\s*(l|liters?|litres?)\b/.exec(text);
  if (m) return Number(m[1]);
  m = /(\d+|a|an|one|two|three|four|five|six)\s*(glass(?:es)?|cups?)\b/.exec(text);
  if (m) return (num(m[1]) ?? 1) * 0.25;
  m = /(\d+|a|an|one|two|three)\s*bottles?\b/.exec(text);
  if (m) return (num(m[1]) ?? 1) * 0.5;
  if (/\ba (litre|liter)\b/.test(text)) return 1;
  return null;
}

/** Body weight in kg, or null. Only matches clear body-weight statements. */
export function parseBodyWeight(message: string): number | null {
  const text = normalize(message);
  if (!/\b(my (body ?)?weight|i weigh|i weighed|weighed in|weigh in|body ?weight is|scale (says|shows))\b/.test(text)) return null;
  const m = WEIGHT_RE.exec(text) ?? /(\d+(?:\.\d+)?)/.exec(text);
  if (!m) return null;
  const value = Number(m[1]);
  const unit = m[2] ?? 'kg';
  const kg = /^(lb|lbs|pound|pounds)$/.test(unit) ? round1(value * LB_TO_KG) : value;
  return kg >= 25 && kg <= 350 ? kg : null;
}

/** Hours slept, or null. */
export function parseSleepHours(message: string): number | null {
  const text = normalize(message);
  if (!/\b(slept|sleep|asleep)\b/.test(text)) return null;
  const hm = /(\d+(?:\.\d+)?)\s*(?:h|hrs?|hours?)\s*(?:and\s*)?(\d+)\s*(?:m|mins?|minutes?)/.exec(text);
  if (hm) return round1(Number(hm[1]) + Number(hm[2]) / 60);
  const h = /(\d+(?:\.\d+)?)\s*(?:h|hrs?|hours?)\b/.exec(text);
  if (h) {
    const v = Number(h[1]);
    return v > 0 && v <= 16 ? v : null;
  }
  return null;
}

export function parseSteps(message: string): number | null {
  const text = normalize(message);
  if (!/\bsteps?\b/.test(text)) return null;
  const k = /(\d+(?:\.\d+)?)\s*k\s*steps?/.exec(text);
  if (k) return Math.round(Number(k[1]) * 1000);
  const m = /(\d{2,6})\s*steps?/.exec(text);
  return m ? Number(m[1]) : null;
}

export interface ParsedCardio {
  type: string;
  distanceKm: number | null;
  durationMin: number | null;
}

const CARDIO_TYPES: [RegExp, string][] = [
  [/\b(ran|run|running|jog|jogged|jogging)\b/, 'running'],
  [/\b(cycled|cycling|bike|biked|biking)\b/, 'cycling'],
  [/\b(rowed|rowing|rower)\b/, 'rowing'],
  [/\b(swam|swim|swimming)\b/, 'swimming'],
  [/\b(elliptical)\b/, 'elliptical'],
  [/\b(hiit)\b/, 'hiit'],
  [/\b(walked|walk|walking)\b/, 'walking'],
];

export function parseCardio(message: string): ParsedCardio | null {
  const text = normalize(message);
  const type = CARDIO_TYPES.find(([re]) => re.test(text))?.[1];
  if (!type) return null;
  const dist = /(\d+(?:\.\d+)?)\s*(km|kms|kilometers?|kilometres?|mi|miles?)\b/.exec(text);
  let distanceKm: number | null = null;
  if (dist) distanceKm = /^mi/.test(dist[2]) ? round1(Number(dist[1]) * 1.609) : Number(dist[1]);
  const hm = /(\d+)\s*(?:h|hrs?|hours?)\s*(?:and\s*)?(\d+)\s*(?:m|mins?|minutes?)/.exec(text);
  const mins = /(\d+(?:\.\d+)?)\s*(?:m|mins?|minutes?)\b/.exec(text);
  const hours = /(\d+(?:\.\d+)?)\s*(?:h|hrs?|hours?)\b/.exec(text);
  let durationMin: number | null = null;
  if (hm) durationMin = Number(hm[1]) * 60 + Number(hm[2]);
  else if (mins) durationMin = Number(mins[1]);
  else if (hours) durationMin = Number(hours[1]) * 60;
  if (distanceKm === null && durationMin === null) return null;
  return { type, distanceKm, durationMin };
}

export interface ParsedCorrection {
  weight?: number;
  reps?: number;
}

/** "The weight was actually 22.5 kg", "I meant 12 reps", "change reps to 8". */
export function parseCorrection(message: string): ParsedCorrection | null {
  const text = normalize(message);
  if (!/\b(actually|meant|instead|correction|correct|change|update|fix|wrong|should be|not)\b/.test(text)) return null;
  if (/\bmy (body ?)?weight\b|\bi weigh/.test(text)) return null;
  const out: ParsedCorrection = {};
  const w = /(\d+(?:\.\d+)?)\s*(kg|kgs|kilos?|lbs?|pounds?)\b/.exec(text);
  if (w) out.weight = /^(lb|lbs|pound|pounds)$/.test(w[2]) ? round1(Number(w[1]) * LB_TO_KG) : Number(w[1]);
  else {
    const w2 = /weight\s+(?:was|is|to|should be)\s+(?:actually\s+)?(\d+(?:\.\d+)?)/.exec(text);
    if (w2) out.weight = Number(w2[1]);
  }
  const r = /(\d+)\s*reps?\b/.exec(text) ?? /reps?\s+(?:was|were|is|to|should be)\s+(?:actually\s+)?(\d+)/.exec(text);
  if (r) out.reps = Number(r[1]);
  return out.weight !== undefined || out.reps !== undefined ? out : null;
}
