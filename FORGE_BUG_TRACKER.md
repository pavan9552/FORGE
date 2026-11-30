# FORGE Bug Tracker

Statuses: OPEN · IN PROGRESS · FIXED (code changed, not independently re-tested) · VERIFIED (re-tested against the running app / real DB) · BLOCKED.
"Agent" = verified by a fixer sub-agent with curl/browser and re-fetch; "Lead" = verified directly in this session.

| ID | Priority | Page/Feature | Problem | Root Cause | Fix | Verification | Status |
|---|---|---|---|---|---|---|---|
| B-001 | P0 | Whole app | `npm run dev` fails | Linux-built `node_modules` (no `.cmd` shims, Linux native binaries) | Windows `npm install` + `prisma generate` | Lead: server starts | VERIFIED |
| B-002 | P0 | Every route | HTTP 500 everywhere | lightningcss native binary missing; stale `.next` cache | Reinstall; clear `.next` | Lead: 21 routes 200, 404 works | VERIFIED |
| B-003 | P1 | Exercises API | Built-in exercises could be edited/deleted (cascade deletes every profile's sessions) | Inverted ownership check | Only own custom exercises; else 403 | Agent: PUT/DELETE built-in → 403 | VERIFIED |
| B-004 | P1 | Start workout from routine | Always failed silently | Page read `data.session`, API returns session | Use response directly; redirect to `/session/[id]` | Agent (browser) | VERIFIED |
| B-005 | P1 | Workout session | Add/remove set, complete exercise, notes never saved (500) | Missing action cases in PATCH route | Added actions + ownership checks | Agent: curl re-fetch | VERIFIED |
| B-006 | P1 | Workout session | "Add exercise" impossible | Hard-coded picker with ids '1'–'10' (FK failure) | Real library search | Agent (browser) | VERIFIED |
| B-007 | P1 | Workout session | Reorder → unique-constraint 500 | Mixed 0/1-based orders + `@@unique(sessionId,order)` | Transactional reorder via temp negative orders | Agent: full reverse reorder | VERIFIED |
| B-008 | P1 | Workout session | Swap icon deleted the exercise without confirm | Wrong handler | Real swap + separate confirmed remove | Agent (browser) | VERIFIED |
| B-009 | P1 | PRs | Personal records never detected | `checkAndUpdatePR` never called | Called on completion vs history | Agent: 6 PRs on first, baseline respected | VERIFIED |
| B-010 | P1 | Cancel workout | Sessions stayed "active" forever | End only navigated away | Finish vs Discard; in-progress list | Agent | VERIFIED |
| B-011 | P1 | Nutrition | Daily macros always 0 | API returned `totals` as array | Single summed object | Agent + Lead (chat summary showed 363 kcal) | VERIFIED |
| B-012 | P1 | Nutrition | "Add meal" 500 | Date sent as "Nov 30, 2026" | Local `yyyy-mm-dd` + `parseDateKey` | Agent | VERIFIED |
| B-013 | P1 | Nutrition | Added foods lost on reload; amount change didn't recalc | Local-only state; no server recompute | Per-item persistence + server macro calc | Agent: 30 g→50 g almonds 174→290 kcal | VERIFIED |
| B-014 | P1 | Dates (all) | Entries landed on yesterday in IST; water overwrote instead of adding | `toISOString().slice(0,10)` as day key; server `new Date('yyyy-mm-dd')` = UTC | Shared `src/lib/dates.ts` (local day keys) | Agent: water +0.25+0.5=0.75 on today | VERIFIED |
| B-015 | P1 | Habits | Toggle 404 while UI showed success; add/edit crashed | Wrong URL; missing `completions` | Correct route; always include completions | Agent (browser) | VERIFIED |
| B-016 | P1 | Progress | Entire page was hard-coded mock data | Never wired to API | Real measurements CRUD, charts, CSV | Agent: create/edit/delete | VERIFIED |
| B-017 | P1 | Dashboard | Steps 8450, water 2.1, HR 62, score 78, "+16%" were fake | Hard-coded fallbacks; `/api/profiles/current` 404 | Real data; fake metrics removed; endpoint added | Agent vs DB | VERIFIED |
| B-018 | P1 | Dashboard/analytics | Finished sessions never appeared | Read only legacy `Workout` table | `getWorkoutHistory` (sessions + legacy) | Agent | VERIFIED |
| B-019 | P1 | Settings | Profile inputs reverted on every keystroke | API wrote `updateData.profile` (relation) → 500 | Save to Profile, debounced, real status | Agent: re-GET | VERIFIED |
| B-020 | P1 | Backup | Every restore rejected; restore could reassign other profiles' rows | Wrong validation field; upsert by original ids | Format-correct validation; merge into active profile, dry-run | Agent: dry runs | VERIFIED |
| B-021 | P1 | Chat | Dumbbell bench press logged as barbell Bench Press at 0 kg | Weight phrase "with 20 kg dumbbells" unparsed; no equipment disambiguation; exercise missing from library | New parsers, qualifier/equipment scoring; added "Dumbbell Bench Press" to library | Lead: DB shows 3×10 @ 20 kg, session completed | VERIFIED |
| B-022 | P1 | Chat | "The weight was actually 22.5 kg" logged 22.5 kg **body weight** | Intent order; no correction context | Correction tied to last logged workout in the conversation | Lead: 3 sets updated to 22.5 kg, volume 675 | VERIFIED |
| B-023 | P1 | Chat | Chat logging hijacked the live gym session and left it `completed:false` | Appended to any active session, set `status` only | Separate completed session per log | Lead: appears in history API | VERIFIED |
| B-024 | P1 | Chat | Confirm trusted client-sent payload; double-click could double-log | Parsed data round-tripped through client | Server-stored proposals, atomic claim, execute-once | Lead: second confirm → 409 | VERIFIED |
| B-025 | P1 | Chat | No conversation persistence | `ChatMessage` never written | Conversations in `metadata.conversationId` | Lead: list/load/delete | VERIFIED |
| B-026 | P1 | Chat | "2 bananas" = 100 g | Default serving 100 g used as piece weight | Per-piece weights shown as stated assumption | Lead: 236 g / 210 kcal | VERIFIED |
| B-027 | P1 | AI | No LLM at all; status not shown | Rules engine only | Ollama client, Settings → Local AI, source badges | Lead: truthful "connection refused" (Ollama not installed) | VERIFIED (offline path only) |
| B-028 | P1 | Video | Blank canvas / crash | `bindMeshToSkeleton` mutated tree during traverse; skinned meshes without skin weights; CDN HDR environment | New rigid rig + local lighting | Lead: rendered & animated (screenshots) | VERIFIED |
| B-029 | P1 | Video | Download did nothing; fake SVG fallback for all lifts | Unfilled `recordedChunks` state; generic SVG | Deterministic N-rep MediaRecorder export; truthful WebGL-unavailable state | Export attempt blocked by hidden/closed preview pane | BLOCKED (needs visible window) |
| B-030 | P1 | Video | No navigation from Video Studio | Page outside app shell | Moved into `(dashboard)` | Lead | VERIFIED |
| B-031 | P1 | Scanner | Manual search 500; implied image recognition | JSON vs `formData()`; no model | JSON contract; truthful "no model" | Agent | VERIFIED |
| B-032 | P1 | PWA | No offline support | `next-pwa` doesn't run under Turbopack | Hand-written `public/sw.js` (prod only) | Lead: `/sw.js` served; offline behaviour **not** tested | FIXED |
| B-033 | P1 | Integrations | No Apple Health path | — | Shortcut endpoint with per-profile hashed token | Lead: 401/400/200, revoke → 401 | VERIFIED |
| B-034 | P2 | Layout | Sidebar always open over content; 11-item mobile grid | No responsive behaviour | New shell (sidebar / rail / tab bar + sheet) | Lead: 1280 & 390 px | VERIFIED |
| B-035 | P2 | Design | Inflated spacing everywhere | `--spacing-7..10` overrides | Removed | Lead (visual) | VERIFIED |
| B-036 | P2 | Design | Inter never loaded | Literal "Inter" vs hashed next/font family | `var(--font-inter)` | Lead: computed font | VERIFIED |
| B-037 | P2 | Design | Active states/badges invisible | Undefined `-bg`/`-border` tokens | Defined | Lead | VERIFIED |
| B-038 | P2 | Coach | Embedded "chat" was keyword matching presented as analysis; broken class string; "Coming Soon" cards | — | Link to real assistant; fixed class; removed placeholders | Lead: tsc | FIXED |
| B-039 | P2 | Shell | `usePathname` outside Suspense (cacheComponents) | Regression from shell rewrite | Suspense with size-matched fallbacks | Lead | FIXED |
| B-040 | P2 | API utils | Async errors escaped handler; prerender bail-out logged as API error | Missing `await`; caught Next signals | `await` + `unstable_rethrow` | Lead: build | FIXED |
| B-041 | P2 | Calculators | Wrong quick-reference sums; can't type 150 | Hard-coded values; clamp on keystroke | Computed; validate on blur | Agent | VERIFIED |
| B-042 | P3 | Lint | 118 ESLint errors (73 `no-explicit-any`, 29 `set-state-in-effect`, …) | Pre-existing code style | Not addressed (rules not disabled) | `eslint src` | OPEN |
| B-043 | P2 | Visual QA | 17 screens not visually re-inspected after redesign; 320–1920 matrix not run | Preview pane hidden/closed | — | — | OPEN |
| B-044 | P2 | Data | Test session "Push/Pull/Legs - Legs A" (`cmx31aplg0041fuunzty92cxt`) re-created by a backup-restore test | Restore test resurrected a deleted test row; cleanup blocked by permissions | Confirmed removed (row no longer exists; 2026-11-30) | Lead: DB lookup returns null | VERIFIED |
