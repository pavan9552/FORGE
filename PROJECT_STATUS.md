# FORGE — Project Status (2026-11-30)

Earlier versions of this file listed phases as "✅ complete". On inspection the app did not start on this machine and many of those features were mock data or broken, so this file now records only what was verified. Previous content is in git history.

Details: `FORGE_FULL_AUDIT.md` · `FORGE_BUG_TRACKER.md` · `FORGE_TEST_REPORT.md` · `FORGE_CHAT_AUDIT.md` · `FORGE_VIDEO_AUDIT.md`

## Running it
1. `npm install` (on the machine you run it on — native binaries are OS-specific).
2. `npx prisma generate`.
3. Dev: `node node_modules/next/dist/bin/next dev -p 3002` (or `npm run dev`). Production: `npm run build && npm start` (service worker registers only in production).
3. Optional local AI: install Ollama, `ollama pull llama3.2:3b`, then Settings → Local AI → Refresh / Test connection.

Do **not** run `prisma migrate dev` against `prisma/prisma/dev.db`: it was created with `db push`, the migration history is unapplied, and Prisma would offer to reset it.

## Status by area
| Area | Status |
|---|---|
| App starts, all routes load | ✅ Verified |
| Type check / production build | ✅ 0 errors / passes |
| Lint | ❌ 118 errors (mostly pre-existing `any` and hook-style rules) |
| Workouts (sessions, sets, routines, PRs, history) | ✅ Verified via API + browser |
| Exercise library | ✅ Verified via API |
| Nutrition, scanner (manual/barcode; no image recognition model) | ✅ Verified via API |
| Water, sleep, steps, habits, check-ins, cardio, measurements, photos | ✅ Verified via API |
| Dashboard / analytics on real data | ✅ Verified via API; ⚠️ post-redesign visuals not inspected |
| Settings, profiles, backup | ✅ Verified via API |
| Chat assistant (deterministic engine, persistence, confirmations) | ✅ Verified end-to-end |
| Local LLM (Ollama) | ⚠️ Implemented; not verified — Ollama not installed here |
| 3D exercise demos | ✅ Rendering verified for 3 lifts; ⚠️ 12 lifts not visually inspected |
| Video export | ❌ Not verified (needs a visible browser window) |
| Apple Health (via Shortcut) | ✅ Endpoint verified; ⚠️ not tested from an iPhone |
| PWA install/offline | ⚠️ Service worker added; offline behaviour not tested |
| Responsive design | ✅ Shell + chat at 1280/390 px; ⚠️ other screens/breakpoints not inspected |

## Decisions needed from you
1. Your personal data is committed to git (`prisma/dev.db`, `prisma/prisma/dev.db`). Untrack and ignore it?
2. Duplicate seed rows (measurements ×2; ~12 seed meals on 2026-11-25). Leave them, or remove the duplicates?
3. Optional schema additions listed in `FORGE_FULL_AUDIT.md` §5.
