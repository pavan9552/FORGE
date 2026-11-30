# FORGE — Full Audit (2026-11-30)

Supersedes `FORGE_AUDIT.md` (2026-11-29), whose "working" claims were not reproducible: on this machine the app did not start at all.

## 1. Architecture (as found)

| Area | Implementation |
|---|---|
| Framework | Next.js 16.4.6 (App Router, Turbopack, `cacheComponents: true`), React 19.3 |
| Styling | Tailwind CSS 4 (`@theme` tokens in `src/app/globals.css`) |
| Database / ORM | SQLite (`prisma/prisma/dev.db`, `DATABASE_URL=file:./prisma/dev.db`) via Prisma 5.22 |
| API | Route handlers under `src/app/api/**`; active profile resolved server-side by `withProfile()` (`src/lib/api-utils.ts`) from `User.activeProfileId` |
| State | Local component state + fetch; no global store |
| Navigation | `src/components/layout/*` (rebuilt — see §4) |
| File storage | Progress photos on local disk (`public/uploads/photos`), now served through `/api/photos/file/[name]` |
| 3D / video | three 0.187 + @react-three/fiber 9 + drei; MediaRecorder export (rebuilt — see `FORGE_VIDEO_AUDIT.md`) |
| AI | Previously a regex rules engine only (no LLM). Now: deterministic engine + optional local Ollama (see `FORGE_CHAT_AUDIT.md`) |
| PWA | `public/manifest.json` + icons; `next-pwa` configured but **never produced a service worker** under Turbopack. Replaced by `public/sw.js` |

Database: schema matched the live DB exactly (`prisma migrate diff` → empty), but the migration history is **not applied** (DB was created with `db push`). Do **not** run `prisma migrate dev` against this DB — it will want to reset it.

## 2. P0 — application could not run

| Problem | Root cause | Fix |
|---|---|---|
| `npm run dev` → "'next' is not recognized" | `node_modules` had been installed on Linux: no Windows `.cmd` shims, Linux-only native binaries (`lightningcss-linux-x64-gnu`, `@next/swc-linux-x64-gnu`, `@tailwindcss/oxide-linux-x64-gnu`, `sharp-linux-x64`, Debian Prisma engine) | Clean `npm install` on Windows (lockfile was also out of sync with `package.json`; `npm install` reconciled it without changing declared versions) + `prisma generate` |
| Every route (even 404s) returned HTTP 500 | `globals.css` failed to compile: `Cannot find module '../lightningcss.win32-x64-msvc.node'`; then a stale Turbopack cache in `.next` still referenced the Linux build | Reinstall + deleted the regenerable `.next` cache |

After the fix: all 21 page routes return 200, `/` redirects to `/dashboard`, unknown routes return 404.

## 3. Route audit

Legend — Loading: HTTP status from the running dev server. UI: visually inspected in the browser this session (screenshot) or not. Functionality/Persistence: verified with API calls that re-fetch from the DB. Mobile: inspected at 390 px. Errors: server/console errors at the end of the session.

| Route | Loading | UI | Functionality | Persistence | Mobile | Errors | Status |
|---|---|---|---|---|---|---|---|
| `/` | 307 → /dashboard | n/a | redirect | n/a | n/a | none | PASS |
| `/dashboard` | 200 | inspected before redesign only | real data (agent-verified vs DB) | read-only | shell only | none | PARTIAL (post-redesign visual not inspected) |
| `/workouts` | 200 | not inspected | history, search, filters, resume/discard, repeat — API-verified | yes | not inspected | none | PARTIAL |
| `/workouts/session/new` | 200 | browser-tested by workout agent | create from routine/template/empty, redirect to `/session/[id]` | yes | not inspected | none | PARTIAL |
| `/workouts/session/[id]` | 200 | browser-tested by workout agent | add/remove/swap/reorder exercise, add/edit/delete set, rest timer, pause/resume, finish, discard, edit completed | yes (re-fetched) | not inspected | none | PASS (desktop) |
| `/workouts/routines` | 200 | not inspected | create, edit (PUT), delete — API-verified | yes | not inspected | none | PARTIAL |
| `/workouts/routine/new` | 200 | not inspected | builder saves via API (no Prisma in client bundle) | yes | not inspected | none | PARTIAL |
| `/exercises` | 200 | not inspected | search, category filter, favorites, add custom exercise | yes | not inspected | none | PARTIAL |
| `/exercises/[id]` | 200 | not inspected | real history/PRs or truthful empty state; 3D demo | yes | not inspected | none | PARTIAL |
| `/exercises/video` | 200 | inspected (desktop) | 3D render + animation verified visually; **export not verified** | n/a | not inspected | none | PARTIAL |
| `/nutrition` | 200 | spot-checked by agent | meals, foods, macros, daily/weekly totals, day navigation | yes | not inspected | none | PARTIAL |
| `/scanner` | 200 | not inspected | truthful "no recognition model"; manual + barcode search; add to meal | yes | not inspected | none | PARTIAL |
| `/progress` | 200 | not inspected | was 100% mock; now real measurements CRUD, charts, CSV | yes | not inspected | none | PARTIAL |
| `/analytics` | 200 | not inspected | real data, date ranges, per-day aggregation | read-only | not inspected | none | PARTIAL |
| `/cardio` | 200 | not inspected | timer, CRUD, pace, MET calories | yes | not inspected | none | PARTIAL |
| `/lifestyle` (Recovery) | 200 | browser-tested by agent | water add/undo/goal, sleep, steps, habits, check-ins, creatine | yes | not inspected | none | PARTIAL |
| `/photos` | 200 | not inspected | upload (validated), served via route, delete removes file | yes | not inspected | none | PARTIAL (camera not tested) |
| `/chat` | 200 | inspected desktop + mobile | send, propose/confirm/cancel, history, delete — DB-verified | yes | **inspected** | none | PASS |
| `/coach` | 200 | not inspected | insights from `/api/coach`; fake chat removed → links to Assistant | read-only | not inspected | none | PARTIAL |
| `/settings` | 200 | not inspected | profile + targets save to Profile (debounced, real status); Local AI; Integrations | yes | not inspected | none | PARTIAL |
| `/settings/profiles` | 200 | not inspected | create/edit/switch/delete, limit 10 | yes | not inspected | none | PARTIAL |
| `/tools/calculators` | 200 | not inspected | plate math + 1RM fixed | n/a | not inspected | none | PARTIAL |

Honest summary: every route loads and its core API flows were exercised against the real DB, but post-redesign **visual** QA was only completed for the shell, Chat and Video Studio. The browser preview became unavailable partway through (pane hidden, then closed), so the remaining screens and the 320–1920 px matrix are **not** visually verified.

## 4. UI / design system

Root causes of the "cheap", oversized, overlapping UI:
1. `globals.css` overrode Tailwind's spacing keys `7–10` (`p-8` = 40 px, `p-10` = 64 px) → every large padding was inflated. Removed; standard 4 px grid restored.
2. Body font was the literal family `"Inter"` while `next/font` registers a hashed family under `--font-inter` → Inter never applied. Fixed (`--font-sans: var(--font-inter)…`).
3. Accent `-bg` / `-border` tokens were referenced everywhere but never defined → active states and badges were invisible. Defined.
4. Navigation had no responsive behaviour: the 288 px sidebar rendered at every width (always "open" over content) and the mobile bar showed all 11 links in a 3-row grid (~230 px tall). Rebuilt (240 px sidebar ≥1024, 72 px icon rail 768–1023, 5-slot tab bar + "More" sheet <768, safe-area aware, single active item).
5. Shared primitives (Card/Button/Input/Stat) used `text-xl font-bold` titles, `p-6`–`p-10` padding and motion-on-mount. Tightened to the type scale (17 px card titles, 13–15 px body) and fixed control heights (32/40/44 px).

New tokens: colour (graphite surfaces, restrained green primary, blue hydration, orange recovery, red warnings only), type scale (`text-display/title/heading/subheading/body/caption/micro`), radius, elevation, motion, focus-visible ring, reduced-motion support.

Not done: a page-by-page visual pass of the 17 screens not listed as inspected above.

## 5. Other findings (not fixed — need a decision)

- **Data in git**: `prisma/dev.db` and `prisma/prisma/dev.db` are committed. Your personal fitness data is in the repository history.
- **Duplicate seed data**: every seeded measurement exists twice, and 2026-11-25 has ~12 duplicated seed meals (~5,400 kcal). Analytics now aggregates per day, but the rows are untouched.
- **Two workout systems**: legacy `Workout` rows (seed history) and the live `WorkoutSession` system. History/analytics read both; nothing writes `Workout` any more.
- **Schema suggestions** (from fixers): `WorkoutSession.pausedAt/pausedSeconds`, `PersonalRecord.sessionId`, `Profile.targetWeight`, `Food` density, per-profile barcode uniqueness, index `Meal(profileId,date)`; drop duplicated `Settings.target*`.
