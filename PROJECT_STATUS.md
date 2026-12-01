# FORGE — Project Status (2026-11-30)

Earlier versions of this file listed phases as "✅ complete". On inspection the app did not start on this machine and many of those features were mock data or broken, so this file now records only what was verified. Previous content is in git history.

Details: `FORGE_FULL_AUDIT.md` · `FORGE_BUG_TRACKER.md` · `FORGE_TEST_REPORT.md` · `FORGE_CHAT_AUDIT.md` · `FORGE_VIDEO_AUDIT.md`

## Running it
1. `npm install` (on the machine you run it on — native binaries are OS-specific).
2. `npx prisma generate`.
3. Dev: `node node_modules/next/dist/bin/next dev -p 3002` (or `npm run dev`). Production: `npm run build && npm start` (service worker registers only in production). Stop the dev server before `next build`, or restart it afterwards — building while `next dev` runs puts the dev server into a reload loop.
3. Optional local AI: install Ollama, `ollama pull llama3.2:3b`, then Settings → Local AI → Refresh / Test connection.

Do **not** run `prisma migrate dev` against `prisma/prisma/dev.db`: it was created with `db push`, the migration history is unapplied, and Prisma would offer to reset it.

## Status by area
| Area | Status |
|---|---|
| App starts, all routes load | ✅ Verified |
| Type check / production build | ✅ 0 errors / passes |
| Lint | ⚠️ 118 → 38 errors; 0 `any` left. The 38 are React Compiler advisories (`set-state-in-effect` etc.) on fetch-on-mount effects |
| Workouts (sessions, sets, routines, PRs, history) | ✅ Verified via API + browser |
| Exercise library | ✅ Verified via API |
| Nutrition, scanner (manual/barcode; no image recognition model) | ✅ Verified via API |
| Water, sleep, steps, habits, check-ins, cardio, measurements, photos | ✅ Verified via API |
| Dashboard / analytics on real data | ✅ Verified via API; ⚠️ post-redesign visuals not inspected |
| Settings, profiles, backup | ✅ Verified via API |
| Chat assistant (deterministic engine, persistence, confirmations) | ✅ Verified end-to-end |
| Local LLM (Ollama) | ✅ Installed (Ollama 0.40.19 + llama3.2:3b) and verified with real chat answers |
| 3D exercise demos | ✅ All 15 lifts pass 94 automated form + framing checks |
| Video export | ✅ Verified: real 8 s VP9 WebM generated, decoded and played |
| Apple Health (via Shortcut) | ✅ Endpoint verified over the network; ⚠️ Windows Firewall (Public network) blocks a real iPhone — your decision |
| PWA offline | ✅ Verified on a production server (cached pages load offline; others show an offline page) |
| Security (login, headers, CSRF, uploads) | ✅ Owner login + hardened headers; verified on a production build |
| Deployment | ✅ Docker + HTTPS (Caddy) + backups — see DEPLOYMENT.md; ⚠️ image not built here (no Docker on this PC) |
| Responsive design | ✅ Automated layout audit clean on all 18 screens at 390/768/1280 px |

## Decisions needed from you
1. Your personal data is committed to git (`prisma/dev.db`, `prisma/prisma/dev.db`). Untrack and ignore it?
2. Duplicate seed rows (measurements ×2; ~12 seed meals on 2026-11-25). Leave them, or remove the duplicates?
3. Optional schema additions listed in `FORGE_FULL_AUDIT.md` §5.
