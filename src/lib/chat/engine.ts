/**
 * FORGE assistant engine.
 *
 * Routing order: (1) logging / corrections → deterministic parsers produce a
 * confirmation proposal; (2) questions about the user's own data → answered
 * from the database; (3) knowledge/advice → the local LLM when available,
 * otherwise built-in rules. Every reply states its source so the UI can show
 * whether it came from the LLM, rules, or the database.
 */
import { prisma } from '@/lib/prisma';
import { chatCompletion, getAIStatus, LocalAIUnavailableError, type AIStatus, type ChatTurn } from '@/lib/ai/ollama';
import {
  matchExercise,
  matchFood,
  normalize,
  parseBodyWeight,
  parseCardio,
  parseCorrection,
  parseFoodItems,
  parseSleepHours,
  parseSteps,
  parseWater,
  parseWorkoutLog,
  resolveFood,
} from './parsers';
import {
  generateExerciseDemo,
  getAvailableEquipment,
  getNutritionHistory,
  getProgress,
  getTodaySummary,
  recommendExercise,
  recommendWeight,
  workoutHistory,
  type WriteTool,
} from './tools';
import { addDays, startOfLocalDay } from '@/lib/dates';

export type ReplySource = 'llm' | 'rules' | 'database';

export interface Proposal {
  tool: WriteTool;
  args: Record<string, unknown>;
  title: string;
  lines: string[];
}

export interface EngineReply {
  content: string;
  source: ReplySource;
  intent: string;
  model?: string;
  proposal?: Proposal;
  /** Shown under the reply, e.g. why the LLM wasn't used. */
  note?: string;
  links?: { label: string; href: string }[];
}

export interface EngineContext {
  history: ChatTurn[];
  /** Refs of the most recent workout logged in this conversation (for corrections). */
  lastWorkout: { setIds: string[]; exerciseName: string; weight: number; reps: number } | null;
  signal?: AbortSignal;
}

const QUESTION = /^(how|what|why|when|which|should|can|could|is|are|do|does|explain|tell me|give me|suggest|recommend)\b/;
const LOG_VERB = /\b(did|done|completed|finished|logged|log|trained|performed|hit|i ate|ate|had|eaten|drank|ran|cycled|walked|swam|rowed|slept)\b/;

const fmt = (n: number, d = 1) => (Number.isInteger(n) ? String(n) : n.toFixed(d));

export async function respond(profileId: string, rawMessage: string, ctx: EngineContext): Promise<EngineReply> {
  const message = rawMessage.trim().slice(0, 2000);
  const text = normalize(message);
  const isQuestion = QUESTION.test(text) || message.trim().endsWith('?');

  // --- Greetings & capabilities ----------------------------------------------
  if (/^(hi|hello|hey|yo|hiya|good (morning|afternoon|evening))\b/.test(text) && text.split(' ').length <= 4) {
    return {
      intent: 'greeting',
      source: 'rules',
      content: `Hi! I can log workouts, meals, water, weight, sleep, steps and cardio from plain sentences, and answer questions using your own data. Try *"I did bench press 3×8 at 60 kg"* or *"What should I train today?"*`,
    };
  }
  if (/\b(what can you (help|do)|help me with|what do you do|capabilities)\b/.test(text) || text === 'help') {
    return { intent: 'capabilities', source: 'rules', content: CAPABILITIES };
  }

  // --- Corrections of the last logged workout --------------------------------
  const correction = parseCorrection(message);
  if (correction && ctx.lastWorkout) {
    const lw = ctx.lastWorkout;
    const args: Record<string, unknown> = { setIds: lw.setIds };
    const lines: string[] = [`Exercise: ${lw.exerciseName} (${lw.setIds.length} set${lw.setIds.length === 1 ? '' : 's'})`];
    if (correction.weight !== undefined) {
      args.weight = correction.weight;
      lines.push(`Weight: ${lw.weight} kg → **${correction.weight} kg**`);
    }
    if (correction.reps !== undefined) {
      args.reps = correction.reps;
      lines.push(`Reps: ${lw.reps} → **${correction.reps}**`);
    }
    return {
      intent: 'workout_correction',
      source: 'rules',
      content: `Got it — I'll correct the ${lw.exerciseName} you just logged.`,
      proposal: { tool: 'update_set', args, title: 'Update logged sets', lines },
    };
  }

  // --- Body weight -------------------------------------------------------------
  const bodyWeight = parseBodyWeight(message);
  if (bodyWeight !== null) {
    return {
      intent: 'log_weight',
      source: 'rules',
      content: `Log your body weight as **${bodyWeight} kg** for today?`,
      proposal: { tool: 'log_weight', args: { kg: bodyWeight }, title: 'Log body weight', lines: [`Weight: ${bodyWeight} kg`, 'Date: today'] },
    };
  }

  // --- Water -------------------------------------------------------------------
  const water = parseWater(message);
  if (water !== null && !isQuestion) {
    if (water <= 0 || water > 10) return { intent: 'log_water', source: 'rules', content: `${fmt(water)} L doesn't look right — how much water did you drink?` };
    return {
      intent: 'log_water',
      source: 'rules',
      content: `Add **${Math.round(water * 1000)} ml** of water to today?`,
      proposal: { tool: 'log_water', args: { liters: water }, title: 'Log water', lines: [`Amount: ${Math.round(water * 1000)} ml`, 'Date: today'] },
    };
  }

  // --- Sleep -------------------------------------------------------------------
  const sleep = parseSleepHours(message);
  if (sleep !== null && !isQuestion) {
    return {
      intent: 'log_sleep',
      source: 'rules',
      content: `Log **${sleep} h** of sleep for last night?`,
      proposal: { tool: 'log_sleep', args: { hours: sleep }, title: 'Log sleep', lines: [`Duration: ${sleep} h`, 'Night ending: today'] },
    };
  }

  // --- Steps -------------------------------------------------------------------
  const steps = parseSteps(message);
  if (steps !== null && !isQuestion) {
    return {
      intent: 'log_steps',
      source: 'rules',
      content: `Set today's step count to **${steps.toLocaleString()}**?`,
      proposal: { tool: 'log_steps', args: { steps }, title: 'Log steps', lines: [`Steps: ${steps.toLocaleString()}`, 'Date: today'] },
    };
  }

  // --- Strength workout log ----------------------------------------------------
  const looksLikeSets = /\d+\s*(sets?|reps?)\b|\d+\s*[x×]\s*\d+/.test(text);
  if (!isQuestion && (looksLikeSets || /\b(did|completed|finished|trained|logged)\b/.test(text))) {
    const exercises = await prisma.exercise.findMany({
      where: { OR: [{ profileId: null }, { profileId }] },
      select: { id: true, name: true, category: true, equipment: true },
    });
    const match = matchExercise(message, exercises.filter((e) => e.category !== 'cardio'));
    if (match) {
      const parsed = parseWorkoutLog(message);
      const perDumbbell = parsed.perDumbbell || match.exercise.equipment === 'dumbbell';
      const missing: string[] = [];
      if (parsed.sets.length === 0) missing.push('how many sets and reps');
      else {
        if (parsed.sets.some((s) => s.reps === null)) missing.push('the reps');
        if (parsed.sets.some((s) => s.weight === null) && !parsed.bodyweight && match.exercise.equipment !== 'bodyweight') missing.push('the weight');
      }
      if (missing.length > 0) {
        return {
          intent: 'log_workout',
          source: 'rules',
          content: `I recognised **${match.exercise.name}**, but I need ${missing.join(' and ')} to log it — e.g. *"3 sets of 10 at 20 kg"*.`,
        };
      }
      const sets = parsed.sets.map((s) => ({ weight: s.weight ?? 0, reps: s.reps as number }));
      const lines = [
        `Exercise: ${match.exercise.name}${match.exercise.equipment ? ` (${match.exercise.equipment})` : ''}`,
        ...sets.map((s, i) => `Set ${i + 1}: ${fmt(s.weight)} kg${perDumbbell ? ' per dumbbell' : ''} × ${s.reps}`),
        'Date: today',
      ];
      if (parsed.convertedFromLbs) lines.push('Converted from lb to kg');
      const caveat = match.equipmentMismatch
        ? ` Note: your library has no ${match.exercise.name.toLowerCase()} variant for the equipment you mentioned — check this is the right exercise.`
        : '';
      return {
        intent: 'log_workout',
        source: 'rules',
        content: `I identified **${match.exercise.name}** — ${sets.length} set${sets.length === 1 ? '' : 's'}. Confirm to save it to your history.${caveat}`,
        proposal: {
          tool: 'log_workout',
          args: { exerciseId: match.exercise.id, exerciseName: match.exercise.name, sets, perDumbbell },
          title: 'Log workout',
          lines,
        },
      };
    }
    if (looksLikeSets) {
      return {
        intent: 'log_workout',
        source: 'rules',
        content: "I couldn't match that to an exercise in your library. Which exercise was it? (You can add custom exercises on the Exercises page.)",
      };
    }
  }

  // --- Cardio ------------------------------------------------------------------
  const cardio = parseCardio(message);
  if (cardio && !isQuestion && LOG_VERB.test(text)) {
    if (cardio.durationMin === null) {
      return { intent: 'log_cardio', source: 'rules', content: `How long was the ${cardio.type} session (in minutes)?` };
    }
    const lines = [`Type: ${cardio.type}`, `Duration: ${fmt(cardio.durationMin)} min`];
    if (cardio.distanceKm) lines.push(`Distance: ${fmt(cardio.distanceKm)} km`, `Pace: ${fmt(cardio.durationMin / cardio.distanceKm)} min/km`);
    return {
      intent: 'log_cardio',
      source: 'rules',
      content: `Log this ${cardio.type} session?`,
      proposal: { tool: 'log_cardio', args: { ...cardio }, title: 'Log cardio', lines },
    };
  }

  // --- Food --------------------------------------------------------------------
  if (!isQuestion && /\b(ate|eaten|had|eat|breakfast|lunch|dinner|snack)\b/.test(text)) {
    const items = parseFoodItems(message);
    if (items.length > 0) {
      const foods = await prisma.food.findMany({
        where: { OR: [{ profileId: null }, { profileId }] },
        select: { id: true, name: true, calories: true, protein: true, carbs: true, fat: true, fiber: true, servingSize: true, servingUnit: true },
      });
      const resolved = [];
      const unknown: string[] = [];
      for (const item of items) {
        const food = matchFood(item.query, foods);
        if (food) resolved.push(resolveFood(item, food));
        else unknown.push(item.query);
      }
      if (resolved.length === 0) {
        return {
          intent: 'log_food',
          source: 'rules',
          content: `I couldn't find ${unknown.map((u) => `"${u}"`).join(', ')} in your food database. Add it on the Nutrition page (custom food), then try again.`,
        };
      }
      const mealType = /\bbreakfast\b/.test(text) ? 'breakfast' : /\blunch\b/.test(text) ? 'lunch' : /\bdinner\b/.test(text) ? 'dinner' : 'snack';
      const totals = resolved.reduce((a, r) => ({ kcal: a.kcal + r.calories, p: a.p + r.protein, c: a.c + r.carbs, f: a.f + r.fat }), { kcal: 0, p: 0, c: 0, f: 0 });
      const lines = [
        ...resolved.map((r) => `${r.name}: ${r.grams} ${r.unit === 'ml' ? 'ml' : 'g'} — ${r.calories} kcal, ${r.protein} g P${r.assumption ? ` (${r.assumption})` : ''}`),
        `Total: ${totals.kcal} kcal · ${fmt(totals.p)} g protein · ${fmt(totals.c)} g carbs · ${fmt(totals.f)} g fat`,
        `Meal: ${mealType}`,
      ];
      return {
        intent: 'log_food',
        source: 'rules',
        content: `I found ${resolved.length} item${resolved.length === 1 ? '' : 's'}.${unknown.length ? ` Not found: ${unknown.map((u) => `"${u}"`).join(', ')}.` : ''} Confirm to add them to today's ${mealType}.`,
        proposal: {
          tool: 'log_food',
          args: { mealType, items: resolved.map((r) => ({ foodId: r.foodId, grams: r.grams, unit: r.unit === 'ml' ? 'ml' : 'g' })) },
          title: 'Log food',
          lines,
        },
      };
    }
  }

  // --- Questions about the user's own data (database) --------------------------
  if (/\b(today|so far)\b/.test(text) && /\b(summary|status|how am i|how.?s my|what did i|overview|eaten|progress)\b/.test(text)) {
    const s = await getTodaySummary(profileId);
    const lines = [
      `**Today (${s.date})**`,
      `- Food: ${s.nutrition.calories} kcal${s.nutrition.targetCalories ? ` of ${s.nutrition.targetCalories}` : ''} · ${s.nutrition.protein} g protein${s.nutrition.targetProtein ? ` of ${s.nutrition.targetProtein} g` : ''} (${s.nutrition.meals} meal${s.nutrition.meals === 1 ? '' : 's'})`,
      `- Water: ${s.waterLiters} L${s.waterGoal ? ` of ${s.waterGoal} L` : ''}`,
      `- Steps: ${s.steps === null ? 'not logged' : s.steps.toLocaleString()}${s.stepGoal ? ` (goal ${s.stepGoal.toLocaleString()})` : ''}`,
      `- Sleep: ${s.sleepHours === null ? 'not logged' : `${s.sleepHours} h`}`,
      `- Workouts: ${s.workouts.length ? s.workouts.map((w) => `${w.name} (${w.volumeKg.toLocaleString()} kg)`).join(', ') : 'none yet'}`,
      `- Cardio: ${s.cardio.length ? s.cardio.map((c) => `${c.type} ${c.minutes} min`).join(', ') : 'none yet'}`,
    ];
    return { intent: 'get_today_summary', source: 'database', content: lines.join('\n') };
  }

  if (/\b(analy[sz]e|analysis|how am i (doing|progressing)|my progress|progress report|weekly report|report)\b/.test(text)) {
    const p = await getProgress(profileId);
    const pct = (a: number, b: number) => (b > 0 ? `${a >= b ? '+' : ''}${Math.round(((a - b) / b) * 100)}%` : 'n/a');
    const lines = [
      `**Last 28 days vs the 28 before**`,
      `- Sessions: ${p.sessions.recent} (previous ${p.sessions.previous})`,
      `- Training volume: ${p.volumeKg.recent.toLocaleString()} kg (${pct(p.volumeKg.recent, p.volumeKg.previous)})`,
    ];
    if (p.lifts.length) {
      lines.push('', '**Estimated 1RM changes**');
      p.lifts.slice(0, 5).forEach((l) => lines.push(`- ${l.name}: ${l.previousE1rm} → ${l.recentE1rm} kg (${l.changePct >= 0 ? '+' : ''}${l.changePct}%)`));
    } else {
      lines.push('- Not enough repeated lifts across both periods to compare strength.');
    }
    if (p.bodyWeight) {
      lines.push('', `**Body weight:** ${p.bodyWeight.latestKg} kg on ${p.bodyWeight.latestDate}${p.bodyWeight.monthAgoKg ? ` (≈${p.bodyWeight.monthAgoKg} kg a month earlier)` : ''}`);
    }
    if (p.sessions.recent === 0 && p.sessions.previous === 0) lines.push('', 'No completed workouts in the last 8 weeks yet.');
    return { intent: 'get_progress', source: 'database', content: lines.join('\n'), links: [{ label: 'Open analytics', href: '/analytics' }] };
  }

  // Advice questions that merely mention the user's data ("based on my recent
  // workouts, what should I improve?") go to the coaching path below, which
  // gives the LLM that same data as context. Only plain requests list history.
  const wantsAdvice = /\b(should|improve|focus|advice|recommend|suggest|better|weak|why)\b/.test(text);
  if (!wantsAdvice && /\b(workout history|recent workouts?|last workouts?|what did i (train|do|lift))\b/.test(text)) {
    const h = await workoutHistory(profileId, startOfLocalDay(addDays(new Date(), -30)), 8);
    if (h.length === 0) return { intent: 'get_workout_history', source: 'database', content: 'No completed workouts in the last 30 days.' };
    return {
      intent: 'get_workout_history',
      source: 'database',
      content: ['**Recent workouts**', ...h.map((w) => `- ${w.date.slice(0, 10)} — ${w.name}: ${w.exercises.length} exercises, ${w.volumeKg.toLocaleString()} kg`)].join('\n'),
      links: [{ label: 'Workout history', href: '/workouts' }],
    };
  }

  if (/\b(nutrition history|calories this week|eaten this week|my (calories|macros) (this|last) week)\b/.test(text)) {
    const days = await getNutritionHistory(profileId, 7);
    return {
      intent: 'get_nutrition_history',
      source: 'database',
      content: ['**Last 7 days**', ...days.map((d) => `- ${d.date}: ${d.calories} kcal · ${d.protein} g protein`)].join('\n'),
    };
  }

  if (/\bwhat (should|can) i (train|do|work ?out|hit)\b|\bwhat to train\b|\bworkout today\b/.test(text)) {
    const r = await recommendExercise(profileId);
    const last = Object.entries(r.lastTrained).map(([c, d]) => `${c}: ${d ?? 'not in last 14 days'}`).join(' · ');
    return {
      intent: 'recommend_exercise',
      source: 'database',
      content: [
        `Based on your last 14 days, **${r.category}** is the least recently trained group.`,
        '',
        ...r.exercises.map((e) => `- ${e.name}${e.equipment ? ` (${e.equipment})` : ''} — 3 × 8–12`),
        '',
        `_Last trained — ${last}_`,
      ].join('\n'),
    };
  }

  const categoryMatch = /\b(chest|back|legs?|shoulders?|arms?)\b/.exec(text);
  if (/\b(suggest|give me|recommend|plan|create|make|build)\b/.test(text) && /\b(workout|routine|session|plan|program)\b/.test(text)) {
    const cat = categoryMatch ? categoryMatch[1].replace(/s$/, '').replace(/^leg$/, 'legs').replace(/^shoulder$/, 'shoulders').replace(/^arm$/, 'arms') : undefined;
    const r = await recommendExercise(profileId, cat);
    if (r.exercises.length === 0) return { intent: 'create_workout_plan', source: 'database', content: `Your library has no ${r.category} exercises yet.` };
    const plan = r.exercises.slice(0, 5).map((e, i) => ({ exerciseId: e.id, name: e.name, sets: i < 2 ? 4 : 3, reps: i < 2 ? '6-10' : '10-12', restTime: i < 2 ? 120 : 75 }));
    const name = `${r.category[0].toUpperCase()}${r.category.slice(1)} Day (assistant)`;
    return {
      intent: 'create_workout_plan',
      source: 'rules',
      content: [`Here's a **${r.category}** session from your exercise library:`, '', ...plan.map((p) => `- ${p.name}: ${p.sets} × ${p.reps}, rest ${p.restTime}s`), '', 'Save it as a routine?'].join('\n'),
      proposal: {
        tool: 'create_workout_plan',
        args: { name, exercises: plan.map(({ exerciseId, sets, reps, restTime }) => ({ exerciseId, sets, reps, restTime })) },
        title: 'Save routine',
        lines: [`Name: ${name}`, ...plan.map((p) => `${p.name}: ${p.sets} × ${p.reps}`)],
      },
    };
  }

  if (/\b(what|how much) weight\b|\brecommend(ed)? weight\b|\bhow heavy\b/.test(text)) {
    const exercises = await prisma.exercise.findMany({ where: { OR: [{ profileId: null }, { profileId }] }, select: { id: true, name: true, category: true, equipment: true } });
    const m = matchExercise(message, exercises);
    if (!m) return { intent: 'recommend_weight', source: 'rules', content: 'Which exercise do you want a weight recommendation for?' };
    const r = await recommendWeight(profileId, m.exercise.id);
    if (!r.last || !r.suggestion) return { intent: 'recommend_weight', source: 'database', content: `You haven't logged ${r.exercise} yet, so I can't base a recommendation on your history.` };
    return {
      intent: 'recommend_weight',
      source: 'database',
      content: `**${r.exercise}** — last session ${r.last.date}: ${r.last.sets.map((s) => `${s.weight}×${s.reps}`).join(', ')}.\nNext time: **${r.suggestion.weight} kg**. ${r.suggestion.reason}`,
    };
  }

  if (/\bequipment\b/.test(text)) {
    const e = await getAvailableEquipment(profileId);
    return { intent: 'get_available_equipment', source: 'database', content: `Equipment in your library: ${e.inLibrary.join(', ')}.\nUsed in your workouts: ${e.usedInYourWorkouts.join(', ') || 'none yet'}.\n_${e.note}_` };
  }

  if (/\b(video|demo|demonstration|animation|show me how)\b/.test(text)) {
    const exercises = await prisma.exercise.findMany({ where: { OR: [{ profileId: null }, { profileId }] }, select: { id: true, name: true, category: true, equipment: true } });
    const m = matchExercise(message, exercises);
    const demo = generateExerciseDemo(m?.exercise.name ?? message);
    return demo.available
      ? { intent: 'generate_exercise_demo', source: 'rules', content: `There's a 3D demonstration for **${demo.name}**. You can play it, change speed and camera, and export it as a video.`, links: [{ label: `Open ${demo.name} demo`, href: demo.url }] }
      : { intent: 'generate_exercise_demo', source: 'rules', content: `I don't have a 3D demonstration for that exercise yet. The Video Studio lists all available lifts.`, links: [{ label: 'Open Video Studio', href: demo.url }] };
  }

  if (/\bcalorie|\bkcal\b|\bmaintenance\b|\btdee\b/.test(text) && /\b(how many|should|need|eat|target|maintenance|tdee)\b/.test(text)) {
    return calorieAnswer(profileId);
  }

  // --- Knowledge & open conversation: local LLM, else rules -------------------
  const status = await getAIStatus();
  const llmReady = status.enabled && status.reachable && !!status.activeModel;
  if (llmReady) {
    try {
      return await llmAnswer(profileId, message, ctx, status);
    } catch (err) {
      if (ctx.signal?.aborted) throw err;
      const reason = err instanceof Error ? err.message : String(err);
      const fallback = rulesKnowledge(text);
      return { ...(fallback ?? unknownReply()), note: `Local AI failed (${reason}); answered with built-in rules.` };
    }
  }
  const fallback = rulesKnowledge(text);
  const why = !status.enabled ? 'Local AI is turned off in Settings.' : status.error ?? 'No local model available.';
  return { ...(fallback ?? unknownReply()), note: `Local AI unavailable — ${why}` };
}

const CAPABILITIES = [
  "Here's what I can do:",
  '',
  '**Log (asks you to confirm first)**',
  '- Workouts — *"Bench press 3×8 at 60 kg"*, *"dumbbell press 3 sets of 10 with 20 kg dumbbells"*',
  '- Corrections — *"the weight was actually 22.5 kg"*',
  '- Food — *"I ate 2 bananas and 250 ml milk"*',
  '- Water, body weight, sleep, steps, cardio — *"drank 500 ml water"*, *"my weight is 74 kg"*, *"ran 5 km in 28 min"*',
  '',
  '**Answer from your data**',
  "- Today's summary, progress analysis, workout and nutrition history",
  '- What to train today, weight recommendations, calorie targets',
  '- Suggest a workout and save it as a routine, link to 3D exercise demos',
  '',
  'Open-ended questions use the local AI model when one is running (see Settings → Local AI).',
].join('\n');

function unknownReply(): EngineReply {
  return {
    intent: 'unknown',
    source: 'rules',
    content:
      "I can't answer open-ended questions without a local AI model, but I can log your training and food, and answer questions about your own data. Ask *\"what can you help me with?\"* for examples.",
  };
}

function rulesKnowledge(text: string): EngineReply | null {
  if (/progressive overload/.test(text) || (/\boverload\b/.test(text) && /\b(what|explain)\b/.test(text))) {
    return {
      intent: 'knowledge',
      source: 'rules',
      content: [
        '**Progressive overload** means gradually increasing the demand on a muscle so it keeps adapting.',
        '',
        '- **Add reps** within your target range first (e.g. 3×8 → 3×10).',
        '- **Then add load** — about 2.5 kg for barbell lifts, 1–2 kg for dumbbells — and drop back to the bottom of the range.',
        '- **Other levers:** an extra set, shorter rest, slower eccentrics, or more range of motion.',
        '- Keep 1–3 reps in reserve on most sets; if reps drop two sessions in a row, hold or deload.',
        '',
        'Ask *"what weight should I use for bench press?"* and I\'ll apply this to your last session.',
      ].join('\n'),
    };
  }
  if (/\b(rest|recover|recovery|sore|deload)\b/.test(text)) {
    return {
      intent: 'knowledge',
      source: 'rules',
      content:
        '**Recovery basics:** train each muscle about 2× per week with ~48 h between hard sessions, sleep 7–9 h, and eat enough protein (≈1.6–2.2 g/kg). Mild soreness is fine; sharp or joint pain is a reason to stop. Consider a lighter deload week every 6–8 weeks or when performance stalls.',
    };
  }
  if (/\bprotein\b/.test(text) && /\b(how much|need|should)\b/.test(text)) {
    return { intent: 'knowledge', source: 'rules', content: 'Most lifters do well on **1.6–2.2 g of protein per kg of body weight** per day, spread across 3–5 meals.' };
  }
  return null;
}

async function calorieAnswer(profileId: string): Promise<EngineReply> {
  const p = await prisma.profile.findUnique({ where: { id: profileId } });
  const missing = [!p?.weight && 'weight', !p?.height && 'height', !p?.age && 'age'].filter(Boolean) as string[];
  if (!p || missing.length) {
    return { intent: 'calories', source: 'rules', content: `To estimate your calories I need your ${missing.join(', ')} — add them in Settings → Profile.` };
  }
  const base = 10 * p.weight! + 6.25 * p.height! - 5 * p.age!;
  const bmrMale = base + 5;
  const bmrFemale = base - 161;
  const g = (p.gender ?? '').toLowerCase();
  const bmr = g.startsWith('m') ? bmrMale : g.startsWith('f') ? bmrFemale : null;
  const mult: Record<string, number> = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, very_active: 1.725, extra_active: 1.9 };
  const m = mult[p.activityLevel ?? 'moderate'] ?? 1.55;
  const adj = p.fitnessGoal === 'fat_loss' ? -500 : p.fitnessGoal === 'muscle_gain' ? 250 : 0;
  const goalText = p.fitnessGoal === 'fat_loss' ? 'a ~500 kcal deficit for fat loss' : p.fitnessGoal === 'muscle_gain' ? 'a ~250 kcal surplus for muscle gain' : 'maintenance';
  const lines = ['**Estimated daily calories** (Mifflin-St Jeor × activity)', ''];
  if (bmr !== null) {
    const tdee = Math.round(bmr * m);
    lines.push(`- BMR: ${Math.round(bmr)} kcal`, `- Maintenance (${p.activityLevel ?? 'moderate'} × ${m}): **${tdee} kcal**`, `- For ${goalText}: **${tdee + adj} kcal**`);
  } else {
    lines.push(
      `- Maintenance: **${Math.round(bmrFemale * m)}–${Math.round(bmrMale * m)} kcal** (add your sex in Settings for a single number)`,
      `- For ${goalText}: ${Math.round(bmrFemale * m) + adj}–${Math.round(bmrMale * m) + adj} kcal`,
    );
  }
  lines.push(`- Protein: ${Math.round(p.weight! * 1.6)}–${Math.round(p.weight! * 2.2)} g/day`);
  if (p.targetCalories) lines.push('', `Your current target in FORGE is ${p.targetCalories} kcal.`);
  lines.push('', '_Estimates use your profile (weight, height, age, activity, goal). Adjust after 2–3 weeks based on your weight trend._');
  return { intent: 'calories', source: 'rules', content: lines.join('\n') };
}

async function llmAnswer(profileId: string, message: string, ctx: EngineContext, status: AIStatus): Promise<EngineReply> {
  const [profile, today, history, progress] = await Promise.all([
    prisma.profile.findUnique({ where: { id: profileId } }),
    getTodaySummary(profileId),
    workoutHistory(profileId, startOfLocalDay(addDays(new Date(), -21)), 6),
    getProgress(profileId),
  ]);
  const context = {
    profile: profile && {
      name: profile.name,
      age: profile.age,
      gender: profile.gender,
      heightCm: profile.height,
      weightKg: profile.weight,
      goal: profile.fitnessGoal,
      level: profile.fitnessLevel,
      activity: profile.activityLevel,
      targets: { calories: profile.targetCalories, proteinG: profile.targetProtein, waterL: profile.targetWater, steps: profile.targetSteps, sleepH: profile.targetSleep },
    },
    today,
    // Precomputed facts so the model doesn't have to infer trends itself.
    trends: {
      sessionsLast28Days: progress.sessions.recent,
      sessionsPrevious28Days: progress.sessions.previous,
      volumeKgLast28Days: progress.volumeKg.recent,
      volumeKgPrevious28Days: progress.volumeKg.previous,
      estimated1RmChanges: progress.lifts.length ? progress.lifts.slice(0, 6) : 'not enough repeated lifts to compare',
      bodyWeight: progress.bodyWeight ?? 'not logged',
    },
    recentWorkouts: history.map((h) => ({ date: h.date.slice(0, 10), name: h.name, volumeKg: h.volumeKg, exercises: h.exercises.map((e) => `${e.name} ${e.sets.map((s) => `${s.weight}x${s.reps}`).join(',')}`) })),
  };
  const system = [
    "You are FORGE, a concise, practical strength & nutrition coach inside the user's fitness app.",
    'Answer in under 180 words using short paragraphs or bullet points (Markdown).',
    "Use ONLY the user data in the JSON below when referring to their data. If something isn't there, say it isn't logged — never invent numbers.",
    "Only describe a trend (e.g. 'increasing', 'improving', 'more volume') if it appears in `trends`; if `trends` says there is not enough data, say so instead of guessing.",
    "You cannot save or change data. If the user wants to log something, tell them to phrase it as a log (e.g. 'I did bench press 3x8 at 60 kg') and the app will ask them to confirm.",
    'Do not give medical diagnoses; suggest a professional for pain or medical issues.',
    `USER DATA: ${JSON.stringify(context)}`,
  ].join('\n');
  const turns: ChatTurn[] = [{ role: 'system', content: system }, ...ctx.history.slice(-8), { role: 'user', content: message }];
  const result = await chatCompletion(turns, { signal: ctx.signal, status });
  return {
    intent: 'llm',
    source: 'llm',
    model: result.model,
    content: result.text,
    // Small local models can misread details; say so rather than imply certainty.
    note: 'AI-generated by a local model — double-check any figures against your logs.',
  };
}

export { LocalAIUnavailableError };
