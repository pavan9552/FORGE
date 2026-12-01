# FORGE — Video / 3D Audit

## What was broken
| Problem | Root cause |
|---|---|
| Crash on selecting an exercise (`Cannot read properties of undefined (reading 'traverse')`) | `bindMeshToSkeleton` removed/added children while traversing the group |
| Model could never animate | Rigid capsule geometry wrapped in `THREE.SkinnedMesh` with no `skinIndex/skinWeight` attributes |
| Blank canvas offline | `<Environment preset="studio">` downloads an HDR from a CDN; suspends the scene when unreachable |
| Motion snapped between phases | Keyframes interpolated only *within* a phase; sparse, never rendered against a defined axis convention |
| 60 fps React re-renders | Animation clock held in React state |
| Download did nothing | `handleDownload` read `recordedChunks` state that was never filled |
| Fake fallback | "WebGL fallback" drew the same generic SVG figure for every exercise |
| Dead end | `/exercises/video` lived outside the app shell (no navigation) |

## What was built
- `src/lib/animations/exerciseMotion.ts` — key poses in anatomical joint angles (hip/knee flexion, shoulder flexion/abduction/rotation, elbow, spine, whole-body pitch) with continuous ease-in-out interpolation, phase labels, foot anchoring (feet stay planted), props and scenery per lift.
- `src/components/exercise/Exercise3DViewer.tsx` — rigid hierarchical mannequin (each segment parented to its joint), procedural barbell/dumbbells/cable bar + pulley, benches/stations, local lights only (works offline), ref-based clock, play/pause/restart/scrub, speeds 0.25–2×, rep counter, phase label, 4 camera presets + orbit, primary/secondary segment highlighting, error boundary, truthful "WebGL unavailable" and "no animation for this exercise" states.
- Export: records the live canvas with `MediaRecorder` for exactly N reps (1–10), picks the first supported of `video/webm;codecs=vp9`, `vp8`, `webm`, `mp4`, names the file with the **real** extension, rejects empty Blobs, reports real errors, shows size/format/duration and an inline `<video>` player with Download.
- Video Studio moved into the app shell (`src/app/(dashboard)/exercises/video/page.tsx`).

Muscle highlighting is segment-level (e.g. "Quads" tints the thighs) and is described as such — it is not an anatomical muscle model.

## Exercises (15)
Squat, Bench Press, Dumbbell Bench Press, Incline Dumbbell Press, Overhead Press, Lateral Raise, Dumbbell Curl, Hammer Curl, Barbell Curl, Triceps Pushdown, Lat Pulldown, Seated Cable Row, Romanian Deadlift, Lunges, Leg Press. Any other exercise shows "3D demonstration not available".

## Verification
| Check | Result |
|---|---|
| WebGL available in test browser | Yes (WebKit WebGL; MediaRecorder VP9/VP8/MP4 supported) |
| Scene renders, model visible, animation runs | **Verified visually** (Barbell Curl in motion with phase/rep updating; Back Squat bottom; Bench Press bottom) |
| Bench press bottom position | Bar was ~25 cm above chest → fixed; visually re-checked (bar at chest) and passes the automated check |
| All 15 lifts' poses | **Verified by automated biomechanics check** (`scripts/check-exercise-poses.ts`, 94 checks, all pass) — runs the viewer's own rig headlessly. Screenshots: squat, bench, dumbbell bench, curl. |
| Export → Blob → MIME → download → playback | **VERIFIED (re-test, pane visible).** Back Squat, 2 reps: Blob `video/webm;codecs=vp9`, file `forge-squat-2reps.webm`; decoded independently in a fresh `<video>`: 654×490, **8.00 s** (expected 2 × 4 s), figure present in every sampled frame, pose differs between all 6 samples, playback advances; inline player loaded (readyState 4); Download link points at the same Blob. |

### Bug found by the export test (fixed)
The first successful export of 2 reps was **64 s long** instead of 8 s. Cause: the animation clock clamps each frame step to 0.1 s (to avoid jumps after tab switches) while MediaRecorder records in real time, so at a low frame rate the video came out in slow motion. During export the clock now follows real elapsed time; re-test gave exactly 8.00 s.

## Automated pose check (`scripts/check-exercise-poses.ts`)
Runs the exact rig used by the viewer (`src/lib/animations/rig.ts`) in Node, samples each lift at its key moments and asserts form facts — e.g. squat thighs ≤20° from parallel, bench bar ≤12 cm above the chest at the bottom and ≥45 cm at lockout, overhead-press bar in front of the face, RDL bar ≤20 cm from the legs, lunge rear knee ≤15 cm off the floor, feet planted, nothing below the floor — plus a framing check that projects the figure and bar through every camera preset at 16:9 and 4:3.

First run: **19 failures in 12 lifts**, now all fixed:
- Overhead press rack position had the bar passing **through the head** → new rack pose found by parameter search (bar 7 cm in front of the face).
- RDL bar hung 49 cm in front of the legs → hips further back, arms angled toward the thighs.
- Bench / dumbbell bench feet 3 cm and lunge rear toes 6 cm **below the floor**; incline-press feet 9 cm **above** it → corrected.
- Pushdown start position too low → raised.
- 12 lifts clipped by at least one camera angle → focus and distance computed from each lift's full-rep bounding box (12 % margin).

## Status
Renderer: fixed; visually verified for 3 lifts. Export: **verified** (generate → Blob → MIME → decode → playback). Not done: saving the download to disk and opening it in an external player (the in-browser decode of the identical Blob was verified instead); poses of 12 lifts not visually inspected.

To verify: open `/exercises/video` with the window visible → pick a lift → Reps 2 → **Export video** → expect a red recording bar, then an "Exported video" card (WebM (VP9), non-zero KB, ~8 s for squat) → play inline → Download → open the `.webm` in a browser or VLC.
