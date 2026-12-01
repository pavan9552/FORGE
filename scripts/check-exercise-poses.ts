/**
 * Automated biomechanics + framing check for the 3D exercise demos.
 *
 * Runs the SAME rig code as the viewer (src/lib/animations/rig.ts) headlessly,
 * samples each lift at its key moments and asserts anatomical facts (bar on
 * chest at the bottom of a bench press, hands overhead at a press lockout,
 * feet on the floor, nothing below the floor…). It also projects the figure
 * through every camera preset to make sure nothing is cut off.
 *
 * Run: node node_modules/ts-node/dist/bin.js --transpile-only \
 *        --compiler-options '{"module":"commonjs","moduleResolution":"node"}' scripts/check-exercise-poses.ts
 */
import * as THREE from 'three';
import { EXERCISE_MOTIONS, samplePose, type MotionSpec } from '../src/lib/animations/exerciseMotion';
import { applyPose, buildRig, CAMERA_PRESETS, presetPosition, type Rig } from '../src/lib/animations/rig';

type Joints = Record<string, THREE.Vector3>;
const rig: Rig = buildRig();
const wp = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());

function joints(spec: MotionSpec, t: number): Joints {
  applyPose(rig, samplePose(spec, t), spec);
  rig.root.updateMatrixWorld(true);
  const headTop = rig.neck.localToWorld(new THREE.Vector3(0, 0.28, 0));
  const chestFront = rig.torso.localToWorld(new THREE.Vector3(0, 0.33, 0.12));
  const chestBack = rig.torso.localToWorld(new THREE.Vector3(0, 0.33, -0.12));
  const neckBase = rig.neck.localToWorld(new THREE.Vector3(0, 0, 0));
  return {
    pelvis: wp(rig.root), neckBase, headTop, chestFront, chestBack,
    shL: wp(rig.L.shoulder), shR: wp(rig.R.shoulder), elL: wp(rig.L.elbow), elR: wp(rig.R.elbow),
    hL: wp(rig.L.grip), hR: wp(rig.R.grip), hipL: wp(rig.L.hip), hipR: wp(rig.R.hip),
    kL: wp(rig.L.knee), kR: wp(rig.R.knee), aL: wp(rig.L.ankle), aR: wp(rig.R.ankle),
    sL: wp(rig.L.sole), sR: wp(rig.R.sole),
  };
}
const mid = (a: THREE.Vector3, b: THREE.Vector3) => a.clone().add(b).multiplyScalar(0.5);
const lowestY = () => new THREE.Box3().setFromObject(rig.root).min.y;

/** Torso angle from vertical in degrees (0 = upright, 90 = horizontal). */
function torsoLean(j: Joints) {
  const v = j.neckBase.clone().sub(j.pelvis).normalize();
  return (Math.acos(Math.min(1, Math.max(-1, v.y))) * 180) / Math.PI;
}
/** Angle of the thigh from horizontal (0 = parallel to floor). */
function thighFromHorizontal(hip: THREE.Vector3, knee: THREE.Vector3) {
  const v = knee.clone().sub(hip);
  return (Math.atan2(Math.abs(v.y), Math.hypot(v.x, v.z)) * 180) / Math.PI;
}

interface Check { name: string; ok: boolean; detail: string }
const results: { lift: string; checks: Check[] }[] = [];
const check = (checks: Check[], name: string, ok: boolean, detail: string) => checks.push({ name, ok, detail });
const f2 = (n: number) => n.toFixed(2);

// Lifts that stand on the floor must keep soles on it and never go below it.
function floorChecks(spec: MotionSpec, checks: Check[]) {
  let minY = Infinity;
  let worstSole = 0;
  for (let t = 0; t <= 1.0001; t += 0.05) {
    const j = joints(spec, t);
    minY = Math.min(minY, lowestY());
    if (spec.anchor === 'feet') worstSole = Math.max(worstSole, Math.abs(j.sL.y), Math.abs(j.sR.y));
    if (spec.anchor === 'leftFoot') worstSole = Math.max(worstSole, Math.abs(j.sL.y));
  }
  check(checks, 'nothing below the floor', minY > -0.03, `lowest point y=${f2(minY)} m`);
  if (spec.anchor !== 'none') check(checks, 'planted foot stays on floor', worstSole < 0.02, `max sole height ${f2(worstSole)} m`);
}

for (const spec of Object.values(EXERCISE_MOTIONS)) {
  const checks: Check[] = [];
  floorChecks(spec, checks);
  const id = spec.id;
  const top = joints(spec, 0);
  const bottom = joints(spec, 0.47);
  const hands = (j: Joints) => mid(j.hL, j.hR);

  switch (id) {
    case 'squat': {
      const ang = thighFromHorizontal(bottom.hipL, bottom.kL);
      check(checks, 'bottom: thighs ~parallel', ang < 20, `thigh ${f2(ang)}° from horizontal`);
      check(checks, 'bottom: torso leans forward 25–50°', torsoLean(bottom) > 25 && torsoLean(bottom) < 50, `lean ${f2(torsoLean(bottom))}°`);
      const bar = hands(bottom);
      check(checks, 'bar rests on upper back (near neck base)', bar.distanceTo(bottom.neckBase) < 0.3, `bar–neck ${f2(bar.distanceTo(bottom.neckBase))} m`);
      check(checks, 'top: standing tall', torsoLean(top) < 8 && top.pelvis.y > 0.9, `lean ${f2(torsoLean(top))}°, pelvis ${f2(top.pelvis.y)} m`);
      break;
    }
    case 'bench-press':
    case 'dumbbell-bench-press':
    case 'incline-dumbbell-press': {
      const chestToHands = (j: Joints) => {
        // distance of hands "above" the chest surface along the chest normal
        const normal = j.chestFront.clone().sub(j.chestBack).normalize();
        return hands(j).sub(j.chestFront).dot(normal);
      };
      const b = chestToHands(bottom);
      const tp = chestToHands(top);
      check(checks, 'bottom: weight at chest (≤12 cm above)', b < 0.12 && b > -0.08, `hands ${f2(b)} m above chest`);
      check(checks, 'top: arms extended (≥45 cm above chest)', tp > 0.45, `hands ${f2(tp)} m above chest`);
      if (id !== 'incline-dumbbell-press') check(checks, 'lying on bench (back above pad 0.46 m)', bottom.chestBack.y > 0.44, `back y=${f2(bottom.chestBack.y)} m`);
      else check(checks, 'reclined 30–45° from horizontal', torsoLean(top) > 45 && torsoLean(top) < 60, `torso ${f2(90 - torsoLean(top))}° above horizontal`);
      check(checks, 'feet on floor', Math.min(top.sL.y, top.sR.y) < 0.08 && Math.min(top.sL.y, top.sR.y) > -0.03, `sole y=${f2(Math.min(top.sL.y, top.sR.y))} m`);
      break;
    }
    case 'shoulder-press': {
      const lock = joints(spec, 0.47);
      check(checks, 'lockout: hands above head', hands(lock).y > lock.headTop.y + 0.05, `hands ${f2(hands(lock).y)} vs head ${f2(lock.headTop.y)}`);
      check(checks, 'rack: hands near shoulder height', Math.abs(hands(top).y - top.shL.y) < 0.15, `hands ${f2(hands(top).y)} vs shoulders ${f2(top.shL.y)}`);
      check(checks, 'rack: bar in front of face (not through head)', hands(top).z > top.headTop.z + 0.05, `bar z ${f2(hands(top).z)} vs head z ${f2(top.headTop.z)}`);
      break;
    }
    case 'lateral-raise': {
      const peak = joints(spec, 0.45);
      check(checks, 'peak: hands ~shoulder height', Math.abs(peak.hL.y - peak.shL.y) < 0.1, `hand ${f2(peak.hL.y)} vs shoulder ${f2(peak.shL.y)}`);
      check(checks, 'peak: arms out to the sides', Math.abs(peak.hL.x) > 0.6, `hand x=${f2(peak.hL.x)} m`);
      check(checks, 'start: arms by the sides', top.hL.y < top.pelvis.y + 0.1, `hand y=${f2(top.hL.y)}`);
      break;
    }
    case 'biceps-curl':
    case 'hammer-curl':
    case 'barbell-curl': {
      const peak = joints(spec, 0.45);
      check(checks, 'top: hands near shoulder height', peak.hL.y > peak.shL.y - 0.15, `hand ${f2(peak.hL.y)} vs shoulder ${f2(peak.shL.y)}`);
      check(checks, 'top: hands in front of body', peak.hL.z > peak.shL.z + 0.05, `hand z ${f2(peak.hL.z)} vs shoulder z ${f2(peak.shL.z)}`);
      check(checks, 'elbows stay at sides', Math.abs(peak.elL.z - peak.shL.z) < 0.12, `elbow drift ${f2(peak.elL.z - peak.shL.z)} m`);
      check(checks, 'bottom: arms extended', top.hL.y < top.pelvis.y + 0.05, `hand y=${f2(top.hL.y)}`);
      break;
    }
    case 'triceps-pushdown': {
      const lock = joints(spec, 0.45);
      check(checks, 'start: hands at chest height', top.hL.y > top.pelvis.y + 0.25, `hand ${f2(top.hL.y)}, pelvis ${f2(top.pelvis.y)}`);
      check(checks, 'lockout: arms straight down by thighs', lock.hL.y < lock.pelvis.y + 0.05, `hand ${f2(lock.hL.y)}`);
      check(checks, 'elbows stay at sides', Math.abs(lock.elL.z - lock.shL.z) < 0.15, `elbow drift ${f2(lock.elL.z - lock.shL.z)} m`);
      break;
    }
    case 'lat-pulldown': {
      const pulled = joints(spec, 0.45);
      check(checks, 'start: arms overhead', hands(top).y > top.headTop.y, `hands ${f2(hands(top).y)} vs head ${f2(top.headTop.y)}`);
      check(checks, 'pulled: bar between chin and upper chest', hands(pulled).y < pulled.headTop.y - 0.1 && hands(pulled).y > pulled.chestFront.y - 0.1, `bar ${f2(hands(pulled).y)}, head ${f2(pulled.headTop.y)}, chest ${f2(pulled.chestFront.y)}`);
      check(checks, 'seated (thighs ~horizontal)', thighFromHorizontal(top.hipL, top.kL) < 15, `thigh ${f2(thighFromHorizontal(top.hipL, top.kL))}°`);
      break;
    }
    case 'seated-cable-row': {
      const pulled = joints(spec, 0.45);
      check(checks, 'start: arms reach forward', hands(top).z > top.shL.z + 0.45, `hands ${f2(hands(top).z - top.shL.z)} m in front of shoulders`);
      check(checks, 'pulled: handle at torso', Math.abs(hands(pulled).z - pulled.chestFront.z) < 0.2, `handle–chest ${f2(hands(pulled).z - pulled.chestFront.z)} m`);
      check(checks, 'pulled: torso upright', torsoLean(pulled) < 15, `lean ${f2(torsoLean(pulled))}°`);
      break;
    }
    case 'romanian-deadlift': {
      check(checks, 'bottom: hip hinge 55–85°', torsoLean(bottom) > 55 && torsoLean(bottom) < 85, `torso ${f2(torsoLean(bottom))}° from vertical`);
      check(checks, 'bottom: bar near knees/shins', hands(bottom).y < bottom.kL.y + 0.15 && hands(bottom).y > 0.15, `bar ${f2(hands(bottom).y)}, knee ${f2(bottom.kL.y)}`);
      check(checks, 'bottom: bar close to legs (≤20 cm)', Math.abs(hands(bottom).z - bottom.kL.z) < 0.2, `bar–knee ${f2(hands(bottom).z - bottom.kL.z)} m`);
      check(checks, 'bottom: knees only soft (shins near vertical)', Math.abs(bottom.kL.z - bottom.aL.z) < 0.15, `knee ahead of ankle ${f2(bottom.kL.z - bottom.aL.z)} m`);
      break;
    }
    case 'lunges': {
      check(checks, 'bottom: front thigh ~parallel', thighFromHorizontal(bottom.hipL, bottom.kL) < 20, `thigh ${f2(thighFromHorizontal(bottom.hipL, bottom.kL))}°`);
      check(checks, 'bottom: rear knee near floor (≤15 cm)', bottom.kR.y < 0.15 && bottom.kR.y > 0, `rear knee y=${f2(bottom.kR.y)}`);
      check(checks, 'rear foot on toes, not below floor', bottom.sR.y > -0.03, `rear sole y=${f2(bottom.sR.y)}`);
      check(checks, 'torso upright', torsoLean(bottom) < 15, `lean ${f2(torsoLean(bottom))}°`);
      break;
    }
    case 'leg-press': {
      const ext = top.sL.distanceTo(top.hipL);
      const flex = bottom.sL.distanceTo(bottom.hipL);
      check(checks, 'press: legs near straight', ext > 0.8, `hip–foot ${f2(ext)} m`);
      check(checks, 'bottom: knees deeply bent', flex < 0.65, `hip–foot ${f2(flex)} m`);
      check(checks, 'feet travel along ~45° sled line', Math.abs(Math.atan2(top.sL.y - bottom.sL.y, top.sL.z - bottom.sL.z) * 180 / Math.PI - 45) < 15, `sled angle ${f2(Math.atan2(top.sL.y - bottom.sL.y, top.sL.z - bottom.sL.z) * 180 / Math.PI)}°`);
      break;
    }
  }

  // Framing: whole figure (+ bar ends) inside every camera preset, desktop 16:9 and mobile 4:3.
  const worst: string[] = [];
  for (const aspect of [16 / 9, 4 / 3]) {
    for (const preset of CAMERA_PRESETS) {
      const cam = new THREE.PerspectiveCamera(40, aspect, 0.05, 50);
      cam.position.set(...presetPosition(preset.id, spec));
      cam.lookAt(new THREE.Vector3(...spec.focus));
      cam.updateMatrixWorld(true);
      let maxNdc = 0;
      for (let t = 0; t <= 1.0001; t += 0.1) {
        const j = joints(spec, t);
        const box = new THREE.Box3().setFromObject(rig.root);
        const pts = [box.min, box.max, new THREE.Vector3(box.min.x, box.max.y, box.min.z), new THREE.Vector3(box.max.x, box.min.y, box.max.z), j.headTop, j.sL, j.sR];
        if (spec.prop.kind === 'barbell') {
          const len = spec.prop.length ?? 1.8;
          const m = mid(j.hL, j.hR);
          const d = j.hL.clone().sub(j.hR).normalize().multiplyScalar(len / 2);
          pts.push(m.clone().add(d), m.clone().sub(d));
        }
        for (const p of pts) {
          const n = p.clone().project(cam);
          maxNdc = Math.max(maxNdc, Math.abs(n.x), Math.abs(n.y));
        }
      }
      if (maxNdc > 0.98) worst.push(`${preset.id}@${aspect === 16 / 9 ? '16:9' : '4:3'} ${f2(maxNdc)}`);
    }
  }
  check(checks, 'fully in frame for all camera presets', worst.length === 0, worst.length ? `clipped: ${worst.join(', ')}` : 'ok');
  results.push({ lift: id, checks });
}

let failed = 0;
for (const r of results) {
  const bad = r.checks.filter((c) => !c.ok);
  failed += bad.length;
  console.log(`${bad.length ? '✗' : '✓'} ${r.lift} (${r.checks.length - bad.length}/${r.checks.length})`);
  for (const c of r.checks) if (!c.ok || process.argv.includes('--verbose')) console.log(`    ${c.ok ? 'ok ' : 'FAIL'} ${c.name}: ${c.detail}`);
}
console.log(failed ? `\n${failed} check(s) failed` : '\nAll pose checks passed');
process.exitCode = failed ? 1 : 0;
