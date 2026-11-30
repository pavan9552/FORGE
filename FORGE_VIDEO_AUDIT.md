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
| Bench press bottom position | Bar was ~25 cm above chest → elbows lowered (shoulder extension 34°, elbow 105°); **re-check not completed** |
| Remaining 12 lifts' poses | **Not visually verified** — key poses authored from biomechanics but not inspected |
| Export → Blob → MIME → download → playback | **NOT VERIFIED.** Attempts ran while the preview pane was hidden (browser stops `requestAnimationFrame`, canvas never sized → the app correctly reported "The 3D canvas is not ready yet"), then the preview tab was closed |

## Status
Renderer: fixed and visually verified for 3 lifts. Export: implemented, **not verified** — per the brief, the video feature is not marked complete until a real file has been generated, downloaded and played.

To verify: open `/exercises/video` with the window visible → pick a lift → Reps 2 → **Export video** → expect a red recording bar, then an "Exported video" card (WebM (VP9), non-zero KB, ~8 s for squat) → play inline → Download → open the `.webm` in a browser or VLC.
