# FORGE — Test Report (2026-11-30)

## Automated checks
| Check | Command | Result |
|---|---|---|
| Type check | `node node_modules/typescript/bin/tsc --noEmit -p .` | **PASS — 0 errors** |
| Production build | `next build` | **PASS** (exit 0; all pages + API routes compiled; no spurious API errors after `unstable_rethrow` fix) |
| Lint | `eslint src` | **38 errors, 57 warnings** (was 118). All `no-explicit-any`, entity and empty-interface errors fixed. Remaining: 30 `set-state-in-effect`, 3 `immutability`, 3 `purity`, 2 `refs` (React Compiler advisories on fetch-on-mount effects). No rules disabled. |
| Unit tests | — | No test runner in the project. Parser checks: `scripts/check-chat-parsers.ts` (all expected outputs matched) |
| Browser E2E (Playwright) | — | Not installed; not added (no new dependencies). Browser checks were done manually in the built-in browser. |

## Route sweep (running dev server)
All 21 page routes → 200; `/` → 307 `/dashboard`; unknown → 404. Key APIs (`profiles/current`, `ai/status`, `chat`, `analytics/dashboard`, `nutrition/daily`, `workout-sessions`, `exercises`, `integrations/apple-health/token`) → 200. `/sw.js` → 200 `application/javascript`.

## Functional tests (API, re-fetched from the real DB; test data deleted afterwards)
| Area | Tested | By | Result |
|---|---|---|---|
| Workouts | create from routine/template/empty, add/reorder/swap/remove exercise, add/edit/delete set, validation (negative/NaN → 400), cross-session set edit → 404, pause/resume, finish (volume, PRs), edit completed, discard, repeat | workout agent (curl + browser) | PASS |
| Routines | create, edit with reorder/remove/add, foreign id → 400 | workout agent | PASS (edit UI not clicked) |
| Exercises | built-in edit/delete → 403, custom CRUD, favorites | workout agent | PASS |
| Nutrition | meal create, add/edit/remove food, macro recalculation, daily = sum, weekly key = local today, duplicate, ownership | nutrition agent | PASS |
| Water | add/add/undo on local today, goal persists | lifestyle agent | PASS |
| Sleep/steps/habits/check-ins/creatine | create/edit/validation/ownership | lifestyle agent | PASS |
| Cardio | create/edit/delete, pace 6:00/km for 5 km/30 min, MET calories with profile weight | lifestyle agent | PASS |
| Weight/measurements | create/edit/delete, newest-first history | lifestyle agent | PASS |
| Photos | PNG upload → served `image/png` byte-identical; HTML-as-PNG → 415; delete removes file | lifestyle agent | PASS (camera not tested) |
| Profiles | create → switch → current → edit (null clears) → invalid → 400 → delete → active reverts | dashboard agent | PASS |
| Profile isolation | ownership checks on all `[id]` routes; chat/tools filter by active profile | agents + lead (code) | PASS (no cross-profile data test with two populated profiles) |
| Settings | profile + targets persist on re-GET; theme save keeps accent | dashboard agent | PASS |
| Backup | dry-run restore same profile (0 created/766 skipped) and fresh profile (766 created, rolled back) | dashboard agent | PASS — see bug B-044 |
| Analytics | 9 metrics × 1y return `yyyy-mm-dd` keys, no duplicate days | dashboard agent | PASS |
| Chat | 12 required conversations incl. log → correct → confirm/cancel/409 | lead | PASS (see `FORGE_CHAT_AUDIT.md`) |
| Local AI | status reports "connection refused"; test button disabled | lead | PASS for unavailable state; **LLM inference not tested** (Ollama not installed) |
| Apple Health | 401 no token, 400 bad value, 200 save on local day, status, revoke → 401; Shortcut-style payload (string numbers, comma decimal) sent to the LAN address → saved | lead | PASS — but Windows Firewall (Public profile) would block a real iPhone; see B-057 |
| 3D render | squat, bench, dumbbell bench, curl rendered (screenshots); all 15 lifts pass `scripts/check-exercise-poses.ts` (94 biomechanics + framing checks) | lead | PASS |
| Video export | 2-rep squat → Blob `video/webm;codecs=vp9`, decoded at 654×490, 8.00 s, moving figure in all sampled frames | lead | PASS (after fixing slow-motion bug B-045) |
| PWA offline | production server on :3005; SW active and controlling; visited pages cached; server stopped → cached `/workouts` rendered, uncached `/settings` showed offline page | lead | PASS (after fixing cache bug B-046) |

## Persistence: create → refresh → restart → edit → delete
- Create/edit/delete with re-fetch: verified per area above.
- Server restart: the dev server restarted twice during the session (dependency reinstall, `next.config.ts` change); data created before was intact afterwards (e.g. profiles, sessions counts unchanged: sessions 11, routines 14).

## Visual QA
Automated layout audit (`scripts/layout-audit.js`, run per route in a same-origin iframe so media queries use the iframe width): page overflow, elements past the viewport, overlapping text, clipped text.

| Width | Routes | Result |
|---|---|---|
| 390 px | 18 (all app screens) | 4 defects found → fixed → re-run clean |
| 768 px | 18 | 2 defects found → fixed → re-run clean |
| 1280 px | 18 | 1 defect found (same habit card) → fixed → re-run clean |

One reported overlap on Calculators was a false positive (table inside a collapsed `<details>`).
Screenshots were additionally taken of: shell (desktop + mobile "More" sheet), Chat (desktop + 390), Video Studio (desktop + narrow), 3D viewer poses. The automated audit does not judge aesthetics; widths 320/375/430/1024/1440/1920 were not run.


## Production readiness (2026-12-01)
Tested on a standalone production build (`NODE_ENV=production`, separate data dir, a **copy** of the real database, throwaway test password).

| Check | Result |
|---|---|
| Signed out: page → login redirect; APIs, photo files, `/uploads`, Apple Health token mgmt → 401/redirect | PASS |
| Public: `/login`, `/api/health`, manifest, service worker, icons | PASS |
| Correct password → httpOnly session; signed-in pages and APIs 200 | PASS |
| Forged/tampered cookie → 401; sign-out → 401 again | PASS |
| Cross-site POST (foreign Origin) → 403 | PASS |
| 5 failures per address → 429; global 50 failures (forged addresses) → 429; existing session unaffected | PASS |
| Security headers (CSP, frame, nosniff, referrer, permissions), no `X-Powered-By` | PASS |
| CSP does not break 3D viewer, video export (blob:), chat, settings, photos | PASS (browser, no CSP violations) |
| Database boot: copy of real DB baselined after exact schema match; second boot no-op; empty server creates DB | PASS |
| Backup script on live DB → readable copy with all data | PASS |
| `scripts/check-auth.ts` | 17/17 |
| `npm audit` | 0 vulnerabilities |
| Responsive audit 320/375/430/1024/1366/1440/1920 × 19 routes | clean after fixes (1 confirmed false positive) |
| Docker image build / compose run | **NOT RUN — Docker is not installed on this PC** |
