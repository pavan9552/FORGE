# FORGE — Test Report (2026-11-30)

## Automated checks
| Check | Command | Result |
|---|---|---|
| Type check | `node node_modules/typescript/bin/tsc --noEmit -p .` | **PASS — 0 errors** |
| Production build | `next build` | **PASS** (exit 0; all pages + API routes compiled; no spurious API errors after `unstable_rethrow` fix) |
| Lint | `eslint src` | **FAIL — 118 errors, 57 warnings** (73 `no-explicit-any`, 29 `react-hooks/set-state-in-effect`, 5 `no-empty-object-type`, others). Mostly pre-existing; rules were not disabled. |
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
| Apple Health | 401 no token, 400 bad value, 200 save on local day, status, revoke → 401 | lead | PASS |
| 3D render | squat, bench, curl rendered and animated | lead (screenshots) | PASS (3 of 15 lifts inspected) |
| Video export | — | lead | **NOT VERIFIED** (preview hidden/closed) |
| PWA offline | — | — | **NOT TESTED** (SW only registers in production builds) |

## Persistence: create → refresh → restart → edit → delete
- Create/edit/delete with re-fetch: verified per area above.
- Server restart: the dev server restarted twice during the session (dependency reinstall, `next.config.ts` change); data created before was intact afterwards (e.g. profiles, sessions counts unchanged: sessions 11, routines 14).

## Visual QA
| Viewport | Screens inspected |
|---|---|
| 1280–1440 desktop | Dashboard (before redesign), shell sidebar, Chat, Video Studio (+ 3D viewer) |
| 390 mobile | Chat, tab bar, "More" sheet |
| 320 / 375 / 430 / 768 / 1024 / 1920 | **Not inspected** |

Screenshots were taken with the built-in browser. The preview became unavailable (pane hidden, then the tab was closed by the user), so the full matrix was not completed.
