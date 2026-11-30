# FORGE — Chat / AI Audit

## What the chatbot actually used (before)
A 1,787-line regex rules engine (`src/lib/services/chat.ts`). No LLM, no Ollama, no API provider. Nothing was persisted. Tests showed: wrong exercise and 0 kg weights, corrections logged as body weight, "2 bananas" = 100 g, unanswered knowledge questions, chat logs corrupting the live workout session, and client-supplied payloads executed on confirm.

## Architecture (after)
| Layer | File | Role |
|---|---|---|
| Parsers (pure, tested) | `src/lib/chat/parsers.ts` | workouts (sets×reps×weight, per-dumbbell, lb→kg), exercise matching with equipment/qualifier disambiguation, food items + per-piece weights, water, body weight, sleep, steps, cardio, corrections |
| Tools (validated, profile-scoped) | `src/lib/chat/tools.ts` | Read: `get_today_summary`, `get_workout_history`, `get_nutrition_history`, `get_progress`, `recommend_exercise`, `recommend_weight`, `get_available_equipment`, `generate_exercise_demo`. Write (confirmation required): `log_workout`, `update_set`, `delete_set`, `log_food`, `log_water`, `log_weight`, `log_cardio`, `log_sleep`, `log_steps`, `create_workout_plan`. No raw DB access. |
| Engine | `src/lib/chat/engine.ts` | Routing: logging → proposal; your-data questions → database; knowledge → local LLM if available, else built-in rules. Every reply carries `source: llm \| rules \| database` |
| Local AI | `src/lib/ai/ollama.ts`, `/api/ai/{status,config,test}` | Real Ollama status (version, models), model selection, live inference test, loopback-only URL, timeouts, abort |
| API | `src/app/api/chat/route.ts` | Conversations, server-stored proposals executed once (atomic claim), cancel, delete conversation/all, abort → "stopped" |
| UI | `src/components/chat/ChatInterface.tsx`, `src/components/settings/LocalAISettings.tsx` | Conversation list, new/delete chat, AI status pill, source badges, confirmation cards with real saved/failed/cancelled states, stop, retry, Markdown, voice input (if supported), mobile drawer |

Capabilities not implemented as separate tools: `add_exercise`/`add_set` via chat (use the workout screen), `create_report` (the "progress report"/"weekly report" phrases answer from `get_progress`).

The LLM never writes data: it gets read-only profile context (profile, targets, today, last 6 workouts) and is instructed not to invent numbers. All writes go through deterministic parsing + user confirmation.

## Local AI status on this machine
Ollama is **not installed** (`which ollama` → none; `127.0.0.1:11434` connection refused). No model was downloaded (not without your permission). The app reports this truthfully ("Rules mode — local AI offline"; Settings → Local AI shows the real error and setup steps). **LLM inference is therefore not verified.**

## Test conversations (against the running app, real DB)
| Message | Source | Result |
|---|---|---|
| Hello. | rules | Greeting + examples ✔ |
| What can you help me with? | rules | Capability list ✔ |
| Explain progressive overload. | rules | Explanation; note "Local AI unavailable — Ollama is not running…" ✔ |
| Analyze my workout progress. | database | Sessions/volume last 28 d vs previous, body weight ✔ |
| What should I train today? | database | Least-recently-trained group (legs) + exercises + last-trained dates ✔ |
| Suggest a chest workout. | rules | 5 library exercises with sets/reps + "Save routine" proposal ✔ |
| How many calories should I eat? | rules | Mifflin-St Jeor range (sex not set → range), protein range, current target ✔ |
| Today I did dumbbell bench press, 3 sets of 10 reps with 20 kg dumbbells. | rules | Proposal Dumbbell Bench Press 3×10 @ 20 kg per dumbbell → confirmed → DB: completed session, 3 sets ✔ |
| The weight was actually 22.5 kg. | rules | Proposal update 3 sets 20→22.5 kg → confirmed → DB: 22.5×10 ×3, volume 675 ✔ |
| I ate 2 bananas and 250 ml milk. | rules | 236 g banana (1 ≈ 118 g) + 250 ml milk = 363 kcal → confirmed → meal saved; daily summary showed 363 kcal ✔ |
| I drank 500 ml water. | rules | Confirmed → today 0.5 L ✔ |
| My weight is 74 kg. | rules | Confirmed → measurement + profile weight 74 ✔ (cancel path and second-confirm 409 also tested) |

All test records were then deleted by id through the app's own DELETE endpoints and the profile weight restored to 82.5 kg.

Parser unit checks: `node node_modules/ts-node/dist/bin.js --transpile-only --compiler-options '{"module":"commonjs","moduleResolution":"node"}' scripts/check-chat-parsers.ts`.
