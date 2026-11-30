'use client';

/**
 * FORGE 3D exercise demonstration viewer.
 *
 * Renders a procedural mannequin (rigid hierarchical rig — every body segment is
 * a mesh parented to its joint) and animates it from the key poses defined in
 * `exerciseMotion.ts`. Everything is generated locally: no network assets, no
 * HDR environment downloads, so it also works offline / as an installed PWA.
 *
 * Video export records the live WebGL canvas with MediaRecorder for an exact
 * number of repetitions and returns the real recorded Blob (WebM where
 * supported; MP4 only if the browser itself records MP4).
 */

import { Component, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { Download, Pause, Play, RotateCcw, Video, AlertTriangle, Loader2, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getExerciseAnimation, type ExerciseAnimation } from '@/lib/animations/exerciseAnimations';
import {
  getMotionSpec,
  phaseAt,
  samplePose,
  segmentsForMuscle,
  STANDING_PELVIS_HEIGHT,
  type MotionSpec,
  type ResolvedPose,
  type Segment,
} from '@/lib/animations/exerciseMotion';

const DEG = Math.PI / 180;
const BASE_COLOR = new THREE.Color('#c7cad1');
const JOINT_COLOR = new THREE.Color('#a9adb6');
const PRIMARY_COLOR = '#34c77b';
const SECONDARY_COLOR = '#f5a524';

// ---------------------------------------------------------------------------
// Rig
// ---------------------------------------------------------------------------

interface SideRig {
  shoulder: THREE.Group;
  elbow: THREE.Group;
  grip: THREE.Object3D;
  hip: THREE.Group;
  knee: THREE.Group;
  ankle: THREE.Group;
  sole: THREE.Object3D;
}

interface Rig {
  root: THREE.Group;
  torso: THREE.Group;
  neck: THREE.Group;
  L: SideRig;
  R: SideRig;
  segmentMaterials: Map<Segment, THREE.MeshStandardMaterial>;
  dispose: () => void;
}

function buildRig(): Rig {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const segmentMaterials = new Map<Segment, THREE.MeshStandardMaterial>();

  const segMat = (segment: Segment) => {
    const m = new THREE.MeshStandardMaterial({ color: BASE_COLOR.clone(), roughness: 0.55, metalness: 0.05 });
    materials.push(m);
    segmentMaterials.set(segment, m);
    return m;
  };
  const jointMat = new THREE.MeshStandardMaterial({ color: JOINT_COLOR, roughness: 0.6, metalness: 0.05 });
  materials.push(jointMat);

  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, pos: [number, number, number], scale?: [number, number, number]) => {
    geometries.push(geo);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    if (scale) m.scale.set(...scale);
    return m;
  };
  const capsule = (r: number, totalLength: number) => new THREE.CapsuleGeometry(r, Math.max(0.01, totalLength - 2 * r), 6, 14);

  const root = new THREE.Group();
  root.add(mesh(new THREE.SphereGeometry(0.13, 20, 14), segMat('pelvis'), [0, 0, 0], [1.25, 0.75, 0.85]));

  const torso = new THREE.Group();
  torso.position.set(0, 0.05, 0);
  root.add(torso);
  torso.add(mesh(capsule(0.12, 0.34), segMat('abdomen'), [0, 0.12, 0], [1.2, 1, 0.8]));
  torso.add(mesh(capsule(0.15, 0.42), segMat('chest'), [0, 0.33, 0], [1.25, 1, 0.78]));

  const neck = new THREE.Group();
  neck.position.set(0, 0.5, 0);
  torso.add(neck);
  neck.add(mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.1, 12), jointMat, [0, 0.04, 0]));
  neck.add(mesh(new THREE.SphereGeometry(0.105, 20, 16), segMat('head'), [0, 0.17, 0], [0.9, 1.05, 0.95]));

  const buildSide = (side: 'L' | 'R'): SideRig => {
    const sx = side === 'L' ? 1 : -1;
    const shoulder = new THREE.Group();
    shoulder.rotation.order = 'XZY';
    shoulder.position.set(0.2 * sx, 0.44, 0);
    torso.add(shoulder);
    shoulder.add(mesh(new THREE.SphereGeometry(0.07, 16, 12), segMat(side === 'L' ? 'deltL' : 'deltR'), [0, 0, 0]));
    shoulder.add(mesh(capsule(0.047, 0.29), segMat(side === 'L' ? 'upperArmL' : 'upperArmR'), [0, -0.145, 0]));

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.29, 0);
    shoulder.add(elbow);
    elbow.add(mesh(capsule(0.04, 0.26), segMat(side === 'L' ? 'forearmL' : 'forearmR'), [0, -0.13, 0]));
    const hand = new THREE.Group();
    hand.position.set(0, -0.26, 0);
    elbow.add(hand);
    hand.add(mesh(new THREE.SphereGeometry(0.045, 14, 10), jointMat, [0, -0.03, 0], [0.9, 1.2, 0.7]));
    const grip = new THREE.Object3D();
    grip.position.set(0, -0.045, 0);
    hand.add(grip);

    const hip = new THREE.Group();
    hip.rotation.order = 'XZY';
    hip.position.set(0.09 * sx, -0.05, 0);
    root.add(hip);
    hip.add(mesh(capsule(0.075, 0.44), segMat(side === 'L' ? 'thighL' : 'thighR'), [0, -0.22, 0]));

    const knee = new THREE.Group();
    knee.position.set(0, -0.44, 0);
    hip.add(knee);
    knee.add(mesh(capsule(0.055, 0.42), segMat(side === 'L' ? 'shinL' : 'shinR'), [0, -0.21, 0]));

    const ankle = new THREE.Group();
    ankle.position.set(0, -0.42, 0);
    knee.add(ankle);
    ankle.add(mesh(new THREE.BoxGeometry(0.09, 0.06, 0.24), jointMat, [0, -0.03, 0.06]));
    const sole = new THREE.Object3D();
    sole.position.set(0, -0.06, 0.03);
    ankle.add(sole);

    return { shoulder, elbow, grip, hip, knee, ankle, sole };
  };

  return {
    root,
    torso,
    neck,
    L: buildSide('L'),
    R: buildSide('R'),
    segmentMaterials,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();

function applyPose(rig: Rig, p: ResolvedPose, spec: MotionSpec) {
  rig.root.rotation.set(p.rootPitch * DEG, 0, 0);
  rig.torso.rotation.set(p.spine * DEG, 0, 0);
  rig.neck.rotation.set(p.neck * DEG, 0, 0);

  (['L', 'R'] as const).forEach((side) => {
    const s = side === 'L' ? p.left : p.right;
    const r = rig[side];
    const sign = side === 'L' ? 1 : -1;
    r.shoulder.rotation.set(-s.shoulderFlex * DEG, sign * s.shoulderRot * DEG, sign * s.shoulderAbd * DEG);
    r.elbow.rotation.set(-s.elbowFlex * DEG, 0, 0);
    r.hip.rotation.set(-s.hipFlex * DEG, 0, sign * s.hipAbd * DEG);
    r.knee.rotation.set(s.kneeFlex * DEG, 0, 0);
    const legPitch = p.rootPitch - s.hipFlex + s.kneeFlex;
    r.ankle.rotation.set((spec.flatFeet ? -legPitch : 0) * DEG + s.ankleFlex * DEG, 0, 0);
  });

  if (spec.anchor === 'none') {
    rig.root.position.set(0, p.rootY, p.rootZ);
    rig.root.updateMatrixWorld(true);
    return;
  }

  // Foot anchoring: translate the pelvis so the planted foot stays on the floor.
  rig.root.position.set(0, STANDING_PELVIS_HEIGHT, 0);
  rig.root.updateMatrixWorld(true);
  if (spec.anchor === 'leftFoot') {
    rig.L.sole.getWorldPosition(_v1);
  } else {
    rig.L.sole.getWorldPosition(_v1);
    rig.R.sole.getWorldPosition(_v2);
    _v1.add(_v2).multiplyScalar(0.5);
  }
  rig.root.position.y -= _v1.y;
  rig.root.position.z -= _v1.z - (spec.anchorZ ?? 0);
  rig.root.updateMatrixWorld(true);
}

// ---------------------------------------------------------------------------
// Props & scenery
// ---------------------------------------------------------------------------

interface PropRig {
  group: THREE.Group;
  update: (rig: Rig) => void;
  dispose: () => void;
}

const UP = new THREE.Vector3(0, 1, 0);
const steel = () => new THREE.MeshStandardMaterial({ color: '#8d939e', roughness: 0.35, metalness: 0.8 });
const plateMat = () => new THREE.MeshStandardMaterial({ color: '#2a2d34', roughness: 0.6, metalness: 0.2 });

function buildProp(spec: MotionSpec, rig: Rig): PropRig {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(x: T) => {
    disposables.push(x);
    return x;
  };
  const prop = spec.prop;
  const gL = new THREE.Vector3();
  const gR = new THREE.Vector3();
  const mid = new THREE.Vector3();
  const dir = new THREE.Vector3();

  const makeBar = (length: number, radius: number, plates: number | null) => {
    const bar = new THREE.Group();
    bar.add(new THREE.Mesh(track(new THREE.CylinderGeometry(radius, radius, length, 12)), track(steel())));
    if (plates) {
      const pm = track(plateMat());
      const pg = track(new THREE.CylinderGeometry(plates, plates, 0.045, 28));
      [-1, 1].forEach((s) => {
        const plate = new THREE.Mesh(pg, pm);
        plate.position.y = s * (length / 2 - 0.16);
        bar.add(plate);
      });
    }
    return bar;
  };

  if (prop.kind === 'barbell' || prop.kind === 'cableBar') {
    const isCable = prop.kind === 'cableBar';
    const length = prop.kind === 'barbell' ? prop.length ?? 1.8 : prop.length;
    const bar = makeBar(length, isCable ? 0.016 : 0.015, prop.kind === 'barbell' ? prop.plateRadius ?? 0.21 : null);
    group.add(bar);

    let cableLine: THREE.Line | null = null;
    let pulley: THREE.Vector3 | null = null;
    if (prop.kind === 'cableBar') {
      pulley = new THREE.Vector3(...prop.pulley);
      const geo = track(new THREE.BufferGeometry().setFromPoints([pulley.clone(), pulley.clone()]));
      cableLine = new THREE.Line(geo, track(new THREE.LineBasicMaterial({ color: '#d9dce3' })));
      group.add(cableLine);
      const wheel = new THREE.Mesh(track(new THREE.TorusGeometry(0.06, 0.018, 10, 24)), track(steel()));
      wheel.position.copy(pulley);
      wheel.rotation.y = Math.PI / 2;
      group.add(wheel);
    }

    return {
      group,
      update: (r) => {
        r.L.grip.getWorldPosition(gL);
        r.R.grip.getWorldPosition(gR);
        mid.copy(gL).add(gR).multiplyScalar(0.5);
        dir.copy(gL).sub(gR);
        if (dir.lengthSq() < 1e-6) dir.set(1, 0, 0);
        dir.normalize();
        bar.position.copy(mid);
        bar.quaternion.setFromUnitVectors(UP, dir);
        if (cableLine && pulley) {
          const pos = cableLine.geometry.attributes.position as THREE.BufferAttribute;
          pos.setXYZ(0, mid.x, mid.y, mid.z);
          pos.setXYZ(1, pulley.x, pulley.y, pulley.z);
          pos.needsUpdate = true;
        }
      },
      dispose: () => {
        rig.L.grip.clear();
        disposables.forEach((d) => d.dispose());
      },
    };
  }

  if (prop.kind === 'dumbbells') {
    const handleGeo = track(new THREE.CylinderGeometry(0.016, 0.016, 0.16, 10));
    const headGeo = track(new THREE.CylinderGeometry(0.055, 0.055, 0.06, 18));
    const hm = track(steel());
    const pm = track(plateMat());
    const attached: THREE.Group[] = [];
    [rig.L.grip, rig.R.grip].forEach((grip) => {
      const db = new THREE.Group();
      db.add(new THREE.Mesh(handleGeo, hm));
      [-1, 1].forEach((s) => {
        const head = new THREE.Mesh(headGeo, pm);
        head.position.y = s * 0.11;
        db.add(head);
      });
      if (prop.axis === 'x') db.rotation.z = Math.PI / 2;
      else db.rotation.x = Math.PI / 2;
      grip.add(db);
      attached.push(db);
    });
    return {
      group,
      update: () => {},
      dispose: () => {
        attached.forEach((db) => db.parent?.remove(db));
        disposables.forEach((d) => d.dispose());
      },
    };
  }

  return { group, update: () => {}, dispose: () => disposables.forEach((d) => d.dispose()) };
}

interface SceneryRig {
  group: THREE.Group;
  update: (rig: Rig) => void;
  dispose: () => void;
}

function buildScenery(spec: MotionSpec, rig: Rig): SceneryRig {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const padMat = new THREE.MeshStandardMaterial({ color: '#23262d', roughness: 0.8 });
  const frameMat = new THREE.MeshStandardMaterial({ color: '#4a4f59', roughness: 0.4, metalness: 0.6 });
  disposables.push(padMat, frameMat);
  const box = (size: [number, number, number], pos: [number, number, number], mat: THREE.Material, parent: THREE.Object3D = group) => {
    const geo = new THREE.BoxGeometry(...size);
    disposables.push(geo);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    parent.add(m);
    return m;
  };

  // Body-aligned frame at the pelvis for back pads.
  const p0 = samplePose(spec, 0);
  const bodyFrame = new THREE.Group();
  bodyFrame.position.set(0, p0.rootY, p0.rootZ);
  bodyFrame.rotation.x = p0.rootPitch * DEG;
  let update: (rig: Rig) => void = () => {};

  switch (spec.scenery) {
    case 'flatBench': {
      box([0.32, 0.08, 1.25], [0, 0.42, -0.42], padMat);
      box([0.1, 0.38, 0.1], [0, 0.19, -0.9], frameMat);
      box([0.1, 0.38, 0.1], [0, 0.19, 0.08], frameMat);
      break;
    }
    case 'inclineBench': {
      group.add(bodyFrame);
      box([0.32, 0.85, 0.07], [0, 0.42, -0.17], padMat, bodyFrame);
      box([0.34, 0.07, 0.4], [0, p0.rootY - 0.15, 0.06], padMat);
      box([0.1, p0.rootY - 0.19, 0.1], [0, (p0.rootY - 0.19) / 2, 0.02], frameMat);
      break;
    }
    case 'pulldownStation': {
      box([0.36, 0.07, 0.42], [0, p0.rootY - 0.14, 0.05], padMat);
      box([0.1, p0.rootY - 0.18, 0.1], [0, (p0.rootY - 0.18) / 2, 0.05], frameMat);
      const padGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.5, 16);
      disposables.push(padGeo);
      const thighPad = new THREE.Mesh(padGeo, padMat);
      thighPad.rotation.z = Math.PI / 2;
      thighPad.position.set(0, p0.rootY + 0.13, 0.36);
      group.add(thighPad);
      box([0.12, 2.5, 0.12], [0, 1.25, -0.5], frameMat);
      box([0.08, 0.08, 0.6], [0, 2.47, -0.22], frameMat);
      break;
    }
    case 'rowStation': {
      box([0.34, 0.06, 0.5], [0, p0.rootY - 0.13, -0.05], padMat);
      box([0.1, p0.rootY - 0.16, 0.1], [0, (p0.rootY - 0.16) / 2, -0.05], frameMat);
      box([0.12, 0.06, 1.8], [0, 0.03, 0.75], frameMat);
      applyPose(rig, p0, spec);
      rig.L.sole.getWorldPosition(_v1);
      box([0.46, 0.34, 0.04], [0, 0.22, _v1.z + 0.06], frameMat);
      box([0.14, 0.9, 0.14], [0, 0.45, 1.65], frameMat);
      break;
    }
    case 'legPress': {
      group.add(bodyFrame);
      box([0.38, 0.85, 0.07], [0, 0.4, -0.16], padMat, bodyFrame);
      box([0.38, 0.07, 0.38], [0, p0.rootY - 0.15, 0.05], padMat);
      box([0.1, p0.rootY - 0.19, 0.1], [0, (p0.rootY - 0.19) / 2, 0.02], frameMat);
      const sled = box([0.62, 0.5, 0.05], [0, 0, 0], frameMat);
      sled.rotation.x = -Math.PI / 4;
      applyPose(rig, p0, spec);
      rig.L.sole.getWorldPosition(_v1);
      rig.R.sole.getWorldPosition(_v2);
      const top = _v1.clone().add(_v2).multiplyScalar(0.5);
      [-0.36, 0.36].forEach((x) => {
        const rail = box([0.05, 0.05, 1.5], [x, top.y - 0.2, top.z - 0.2], frameMat);
        rail.rotation.x = -Math.PI / 4;
      });
      update = (r) => {
        r.L.sole.getWorldPosition(_v1);
        r.R.sole.getWorldPosition(_v2);
        sled.position.copy(_v1).add(_v2).multiplyScalar(0.5);
        sled.position.y += 0.03;
        sled.position.z += 0.03;
      };
      break;
    }
    case 'cableColumn': {
      box([0.16, 2.2, 0.16], [0, 1.1, 0.75], frameMat);
      box([0.08, 0.08, 0.3], [0, 2.1, 0.62], frameMat);
      break;
    }
    case 'none':
      break;
  }

  return { group, update, dispose: () => disposables.forEach((d) => d.dispose()) };
}

// ---------------------------------------------------------------------------
// Scene
// ---------------------------------------------------------------------------

export type CameraPreset = 'side' | 'front' | 'angle' | 'rear';
const CAMERA_PRESETS: { id: CameraPreset; label: string }[] = [
  { id: 'side', label: 'Side' },
  { id: 'front', label: 'Front' },
  { id: 'angle', label: '45°' },
  { id: 'rear', label: 'Rear' },
];

function presetPosition(preset: CameraPreset, spec: MotionSpec): [number, number, number] {
  const [fx, fy, fz] = spec.focus;
  const d = spec.distance;
  switch (preset) {
    case 'front':
      return [fx, fy + d * 0.12, fz + d];
    case 'angle':
      return [fx + d * 0.72, fy + d * 0.28, fz + d * 0.72];
    case 'rear':
      return [fx, fy + d * 0.12, fz - d];
    case 'side':
    default:
      return [fx + d, fy + d * 0.1, fz];
  }
}

interface PlaybackState {
  playing: boolean;
  speed: number;
  /** Seconds elapsed within the current repetition. */
  time: number;
  /** Completed repetitions since last reset. */
  reps: number;
  exportTarget: number | null;
  onExportComplete: (() => void) | null;
}

export interface UiTick {
  progress: number;
  reps: number;
  phase: string;
}

function ExerciseScene({
  spec,
  duration,
  ctrl,
  highlight,
  onTick,
}: {
  spec: MotionSpec;
  duration: number;
  ctrl: React.MutableRefObject<PlaybackState>;
  highlight: Map<Segment, string>;
  onTick: (tick: UiTick) => void;
}) {
  const rig = useMemo(() => buildRig(), []);
  const prop = useMemo(() => buildProp(spec, rig), [spec, rig]);
  const scenery = useMemo(() => buildScenery(spec, rig), [spec, rig]);
  const lastTick = useRef(0);

  useEffect(() => () => rig.dispose(), [rig]);
  useEffect(() => () => prop.dispose(), [prop]);
  useEffect(() => () => scenery.dispose(), [scenery]);

  // Muscle highlighting (segment-level tint).
  useEffect(() => {
    rig.segmentMaterials.forEach((mat, seg) => {
      const color = highlight.get(seg);
      if (color) {
        mat.color.set(color);
        mat.emissive.set(color);
        mat.emissiveIntensity = 0.18;
      } else {
        mat.color.copy(BASE_COLOR);
        mat.emissive.set('#000000');
        mat.emissiveIntensity = 0;
      }
    });
  }, [highlight, rig]);

  useFrame((state, delta) => {
    const c = ctrl.current;
    if (c.playing) {
      c.time += Math.min(delta, 0.1) * c.speed;
      while (c.time >= duration) {
        c.time -= duration;
        c.reps += 1;
      }
    }

    let t = c.time / duration;
    if (c.exportTarget !== null && c.reps >= c.exportTarget) {
      // Finish on the exact start pose of the next rep.
      c.time = 0;
      t = 0;
      c.playing = false;
      const done = c.onExportComplete;
      c.exportTarget = null;
      c.onExportComplete = null;
      done?.();
    }

    applyPose(rig, samplePose(spec, t), spec);
    prop.update(rig);
    scenery.update(rig);

    const now = state.clock.elapsedTime;
    if (now - lastTick.current > 0.08) {
      lastTick.current = now;
      onTick({ progress: t, reps: c.reps, phase: phaseAt(spec, t) });
    }
  });

  return (
    <>
      <primitive object={rig.root} />
      <primitive object={prop.group} />
      <primitive object={scenery.group} />
    </>
  );
}

function CameraController({ preset, spec }: { preset: CameraPreset; spec: MotionSpec }) {
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls) as unknown as { target: THREE.Vector3; update: () => void } | null;
  useEffect(() => {
    camera.position.set(...presetPosition(preset, spec));
    if (controls) {
      controls.target.set(...spec.focus);
      controls.update();
    } else {
      camera.lookAt(...spec.focus);
    }
  }, [preset, spec, camera, controls]);
  return null;
}

function Stage() {
  return (
    <>
      <color attach="background" args={['#0d0e11']} />
      <hemisphereLight args={['#ffffff', '#2a2e36', 0.75]} />
      <directionalLight position={[3, 5, 4]} intensity={1.6} />
      <directionalLight position={[-3, 3, -4]} intensity={0.7} color="#9fd8ff" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.001, 0]}>
        <circleGeometry args={[3.2, 64]} />
        <meshStandardMaterial color="#15171c" roughness={0.95} />
      </mesh>
      <gridHelper args={[6, 24, '#2a2e37', '#1c1f26']} position={[0, 0.001, 0]} />
    </>
  );
}

class CanvasErrorBoundary extends Component<{ children: ReactNode; fallback: (msg: string) => ReactNode }, { error: string | null }> {
  state = { error: null as string | null };
  static getDerivedStateFromError(err: unknown) {
    return { error: err instanceof Error ? err.message : String(err) };
  }
  render() {
    return this.state.error ? this.props.fallback(this.state.error) : this.props.children;
  }
}

// ---------------------------------------------------------------------------
// Export helpers
// ---------------------------------------------------------------------------

const MIME_CANDIDATES = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'];

function pickRecorderMime(): string | null {
  if (typeof MediaRecorder === 'undefined') return null;
  return MIME_CANDIDATES.find((m) => MediaRecorder.isTypeSupported(m)) ?? null;
}

export interface GeneratedVideo {
  blob: Blob;
  url: string;
  mimeType: string;
  extension: 'webm' | 'mp4';
  reps: number;
  speed: number;
  exerciseId: string;
  fileName: string;
}

function formatLabel(mime: string) {
  if (mime.startsWith('video/mp4')) return 'MP4';
  const codec = /codecs=([a-z0-9]+)/i.exec(mime)?.[1];
  return codec ? `WebM (${codec.toUpperCase()})` : 'WebM';
}

function GeneratedVideoCard({ video, onClose }: { video: GeneratedVideo; onClose: () => void }) {
  const [duration, setDuration] = useState<number | null>(null);
  const [playError, setPlayError] = useState<string | null>(null);
  const ref = useRef<HTMLVideoElement>(null);

  // Chrome's MediaRecorder WebM files carry no duration header; seeking to the
  // end forces the browser to compute it.
  const onLoadedMetadata = () => {
    const el = ref.current;
    if (!el) return;
    if (Number.isFinite(el.duration)) {
      setDuration(el.duration);
      return;
    }
    const fix = () => {
      el.removeEventListener('timeupdate', fix);
      if (Number.isFinite(el.duration)) setDuration(el.duration);
      el.currentTime = 0;
    };
    el.addEventListener('timeupdate', fix);
    el.currentTime = 1e101;
  };

  return (
    <div className="rounded-2xl border border-white/[0.08] bg-[#121317] p-4" data-testid="generated-video">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[15px] font-semibold text-white">Exported video</p>
          <p className="text-xs text-white/50">
            {formatLabel(video.mimeType)} · {(video.blob.size / 1024).toFixed(0)} KB · {video.reps} rep{video.reps === 1 ? '' : 's'} at {video.speed}×
            {duration !== null && ` · ${duration.toFixed(1)}s`}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <a
            href={video.url}
            download={video.fileName}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-accent-green px-3 text-sm font-medium text-black transition-opacity hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-green/60"
          >
            <Download className="h-4 w-4" /> Download .{video.extension}
          </a>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close exported video"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/60 transition-colors hover:bg-white/[0.06] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
      <video
        ref={ref}
        src={video.url}
        controls
        playsInline
        muted
        loop
        onLoadedMetadata={onLoadedMetadata}
        onError={() => setPlayError('This browser could not play the recorded file.')}
        className="aspect-video w-full rounded-xl bg-black"
      />
      {playError && <p className="mt-2 text-sm text-red-400">{playError}</p>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export interface Exercise3DViewerProps {
  /** Animation id (e.g. "squat") or an exercise name ("Back Squat"). */
  exerciseName: string;
  className?: string;
  /** Show the export controls (default true). */
  allowExport?: boolean;
  onVideoGenerated?: (video: GeneratedVideo) => void;
}

const SPEEDS = [0.25, 0.5, 1, 1.5, 2];

function detectWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export function Exercise3DViewer({ exerciseName, className, allowExport = true, onVideoGenerated }: Exercise3DViewerProps) {
  const animation = useMemo<ExerciseAnimation | null>(() => getExerciseAnimation(exerciseName), [exerciseName]);
  const spec = useMemo(() => (animation ? getMotionSpec(animation.id) : null), [animation]);

  if (!animation || !spec) {
    return (
      <div
        className={cn('flex min-h-[220px] flex-col items-center justify-center gap-2 rounded-2xl border border-white/[0.08] bg-[#121317] p-6 text-center', className)}
        data-testid="animation-unavailable"
      >
        <Video className="h-6 w-6 text-white/30" />
        <p className="text-[15px] font-medium text-white/80">3D demonstration not available</p>
        <p className="max-w-sm text-sm text-white/50">
          No animation has been built for “{exerciseName}” yet. Demonstrations exist for 15 lifts — see the Video Studio for the full list.
        </p>
      </div>
    );
  }

  return (
    <ViewerInner
      key={animation.id}
      animation={animation}
      spec={spec}
      className={className}
      allowExport={allowExport}
      onVideoGenerated={onVideoGenerated}
    />
  );
}

function ViewerInner({
  animation,
  spec,
  className,
  allowExport,
  onVideoGenerated,
}: {
  animation: ExerciseAnimation;
  spec: MotionSpec;
  className?: string;
  allowExport: boolean;
  onVideoGenerated?: (video: GeneratedVideo) => void;
}) {
  const duration = animation.duration;
  const ctrl = useRef<PlaybackState>({ playing: true, speed: 1, time: 0, reps: 0, exportTarget: null, onExportComplete: null });
  const glRef = useRef<THREE.WebGLRenderer | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);

  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [tick, setTick] = useState<UiTick>({ progress: 0, reps: 0, phase: spec.phases[0]?.name ?? '' });
  const [preset, setPreset] = useState<CameraPreset>('side');
  const [showPrimary, setShowPrimary] = useState(true);
  const [showSecondary, setShowSecondary] = useState(false);
  const [exportReps, setExportReps] = useState(3);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [video, setVideo] = useState<GeneratedVideo | null>(null);

  useEffect(() => setWebgl(detectWebGL()), []);

  useEffect(
    () => () => {
      if (recorderRef.current && recorderRef.current.state !== 'inactive') recorderRef.current.stop();
    },
    [],
  );
  useEffect(() => () => {
    if (video) URL.revokeObjectURL(video.url);
  }, [video]);

  const highlight = useMemo(() => {
    const map = new Map<Segment, string>();
    if (showSecondary) animation.secondaryMuscles.forEach((m) => segmentsForMuscle(m).forEach((s) => map.set(s, SECONDARY_COLOR)));
    if (showPrimary) animation.primaryMuscles.forEach((m) => segmentsForMuscle(m).forEach((s) => map.set(s, PRIMARY_COLOR)));
    return map;
  }, [animation, showPrimary, showSecondary]);

  const togglePlay = useCallback(() => {
    ctrl.current.playing = !ctrl.current.playing;
    setPlaying(ctrl.current.playing);
  }, []);

  const restart = useCallback(() => {
    ctrl.current.time = 0;
    ctrl.current.reps = 0;
    ctrl.current.playing = true;
    setPlaying(true);
  }, []);

  const changeSpeed = useCallback((s: number) => {
    ctrl.current.speed = s;
    setSpeed(s);
  }, []);

  const scrub = useCallback(
    (value: number) => {
      ctrl.current.playing = false;
      ctrl.current.time = value * duration;
      setPlaying(false);
    },
    [duration],
  );

  const startExport = useCallback(() => {
    setExportError(null);
    const canvas = glRef.current?.domElement;
    if (!canvas) {
      setExportError('The 3D canvas is not ready yet.');
      return;
    }
    if (typeof canvas.captureStream !== 'function') {
      setExportError('This browser does not support canvas capture (captureStream).');
      return;
    }
    const mime = pickRecorderMime();
    if (!mime) {
      setExportError('This browser cannot record video (MediaRecorder with WebM/MP4 is unavailable).');
      return;
    }

    let stream: MediaStream;
    let recorder: MediaRecorder;
    try {
      stream = canvas.captureStream(30);
      recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 4_000_000 });
    } catch (err) {
      setExportError(`Could not start recording: ${err instanceof Error ? err.message : String(err)}`);
      return;
    }

    const chunks: Blob[] = [];
    const reps = exportReps;
    const usedSpeed = ctrl.current.speed;
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    recorder.onerror = (e) => {
      const err = (e as unknown as { error?: DOMException }).error;
      setExportError(`Recording failed: ${err?.message ?? 'unknown MediaRecorder error'}`);
    };
    recorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      recorderRef.current = null;
      setExporting(false);
      const type = recorder.mimeType || mime;
      const blob = new Blob(chunks, { type });
      if (blob.size === 0) {
        setExportError('Recording produced an empty file. Keep this tab visible while exporting and try again.');
        return;
      }
      const extension = type.startsWith('video/mp4') ? 'mp4' : 'webm';
      const result: GeneratedVideo = {
        blob,
        url: URL.createObjectURL(blob),
        mimeType: type,
        extension,
        reps,
        speed: usedSpeed,
        exerciseId: animation.id,
        fileName: `forge-${animation.id}-${reps}reps.${extension}`,
      };
      setVideo(result);
      onVideoGenerated?.(result);
    };

    // Reset to the start pose and record exactly `reps` repetitions.
    const c = ctrl.current;
    c.time = 0;
    c.reps = 0;
    c.playing = true;
    c.exportTarget = reps;
    c.onExportComplete = () => {
      setPlaying(false);
      // Let one more frame render the final pose before stopping.
      requestAnimationFrame(() => {
        if (recorder.state !== 'inactive') recorder.stop();
      });
    };
    setPlaying(true);
    setVideo(null);
    setExporting(true);
    recorderRef.current = recorder;
    recorder.start(250);
  }, [animation.id, exportReps, onVideoGenerated]);

  const cancelExport = useCallback(() => {
    const c = ctrl.current;
    c.exportTarget = null;
    c.onExportComplete = null;
    const rec = recorderRef.current;
    if (rec && rec.state !== 'inactive') {
      rec.onstop = () => {
        rec.stream.getTracks().forEach((t) => t.stop());
        recorderRef.current = null;
        setExporting(false);
      };
      rec.stop();
    }
    setExportError('Export cancelled.');
  }, []);

  const exportProgress = exporting ? Math.min(1, (tick.reps + tick.progress) / exportReps) : 0;
  const totalSeconds = (exportReps * duration) / speed;

  return (
    <div className={cn('flex flex-col gap-3', className)} data-testid="exercise-3d-viewer">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0d0e11] sm:aspect-video">
        {webgl === null && (
          <div className="absolute inset-0 flex items-center justify-center text-white/40">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
        )}
        {webgl === false && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center" data-testid="webgl-unavailable">
            <AlertTriangle className="h-6 w-6 text-amber-400" />
            <p className="text-[15px] font-medium text-white">3D preview needs WebGL</p>
            <p className="max-w-sm text-sm text-white/50">
              WebGL is disabled or unsupported in this browser, so the demonstration can’t be rendered. Enable hardware acceleration or try another browser.
            </p>
          </div>
        )}
        {webgl && (
          <CanvasErrorBoundary
            fallback={(msg) => (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center" data-testid="render-error">
                <AlertTriangle className="h-6 w-6 text-red-400" />
                <p className="text-[15px] font-medium text-white">The 3D renderer failed</p>
                <p className="max-w-sm break-words text-sm text-white/50">{msg}</p>
              </div>
            )}
          >
            <Canvas
              camera={{ fov: 40, near: 0.05, far: 50, position: presetPosition('side', spec) }}
              gl={{ antialias: true, alpha: false, preserveDrawingBuffer: true }}
              dpr={[1, 2]}
              onCreated={({ gl }) => {
                glRef.current = gl;
              }}
            >
              <Stage />
              <ExerciseScene spec={spec} duration={duration} ctrl={ctrl} highlight={highlight} onTick={setTick} />
              <OrbitControls makeDefault enablePan={false} minDistance={1.2} maxDistance={7} target={spec.focus} />
              <CameraController preset={preset} spec={spec} />
            </Canvas>
          </CanvasErrorBoundary>
        )}

        {webgl && (
          <>
            <div className="pointer-events-none absolute left-3 top-3 flex flex-col gap-1">
              <span className="rounded-md bg-black/55 px-2 py-1 text-xs font-medium text-white/90 backdrop-blur-sm">{tick.phase}</span>
              <span className="rounded-md bg-black/55 px-2 py-1 text-xs tabular-nums text-white/70 backdrop-blur-sm" data-testid="rep-counter">
                Rep {tick.reps + 1}
              </span>
            </div>
            <div className="absolute right-3 top-3 flex gap-1 rounded-lg bg-black/55 p-1 backdrop-blur-sm" role="group" aria-label="Camera angle">
              {CAMERA_PRESETS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setPreset(c.id)}
                  aria-pressed={preset === c.id}
                  className={cn(
                    'h-7 rounded-md px-2 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40',
                    preset === c.id ? 'bg-white/15 text-white' : 'text-white/60 hover:text-white',
                  )}
                >
                  {c.label}
                </button>
              ))}
            </div>
            {exporting && (
              <div className="absolute inset-x-3 bottom-3 rounded-lg bg-black/65 p-2 backdrop-blur-sm" data-testid="export-progress">
                <div className="mb-1 flex justify-between text-xs text-white/80">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" /> Recording rep {Math.min(tick.reps + 1, exportReps)} of {exportReps}
                  </span>
                  <span className="tabular-nums">{Math.round(exportProgress * 100)}%</span>
                </div>
                <div className="h-1 overflow-hidden rounded-full bg-white/15">
                  <div className="h-full bg-red-500 transition-[width] duration-100" style={{ width: `${exportProgress * 100}%` }} />
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {webgl && (
        <div className="flex flex-col gap-3 rounded-2xl border border-white/[0.08] bg-[#121317] p-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={togglePlay}
              disabled={exporting}
              aria-label={playing ? 'Pause' : 'Play'}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-black transition-opacity hover:opacity-90 disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
            >
              {playing ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={restart}
              disabled={exporting}
              aria-label="Restart"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/[0.06] hover:text-white disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.001}
              value={tick.progress}
              disabled={exporting}
              onChange={(e) => scrub(Number(e.target.value))}
              aria-label="Rep timeline"
              className="h-1 min-w-0 flex-1 cursor-pointer accent-accent-green disabled:cursor-not-allowed"
            />
            <span className="w-10 shrink-0 text-right text-xs tabular-nums text-white/50">{(tick.progress * duration).toFixed(1)}s</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <div className="flex items-center gap-1" role="group" aria-label="Playback speed">
              <span className="mr-1 text-xs text-white/50">Speed</span>
              {SPEEDS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => changeSpeed(s)}
                  disabled={exporting}
                  aria-pressed={speed === s}
                  className={cn(
                    'h-7 rounded-md px-2 text-xs tabular-nums transition-colors disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30',
                    speed === s ? 'bg-white/[0.12] text-white' : 'text-white/55 hover:text-white',
                  )}
                >
                  {s}×
                </button>
              ))}
            </div>
            <div className="flex items-center gap-3 text-xs">
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-white/70">
                <input type="checkbox" checked={showPrimary} onChange={(e) => setShowPrimary(e.target.checked)} className="accent-[#34c77b]" />
                <span className="h-2 w-2 rounded-full" style={{ background: PRIMARY_COLOR }} /> Primary
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-white/70">
                <input type="checkbox" checked={showSecondary} onChange={(e) => setShowSecondary(e.target.checked)} className="accent-[#f5a524]" />
                <span className="h-2 w-2 rounded-full" style={{ background: SECONDARY_COLOR }} /> Secondary
              </label>
            </div>
          </div>

          {allowExport && (
            <div className="flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-3">
              <label className="flex items-center gap-2 text-xs text-white/60">
                Reps
                <select
                  value={exportReps}
                  onChange={(e) => setExportReps(Number(e.target.value))}
                  disabled={exporting}
                  className="h-8 rounded-md border border-white/[0.1] bg-white/[0.04] px-2 text-sm text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-green/50"
                >
                  {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                    <option key={n} value={n} className="bg-[#121317]">
                      {n}
                    </option>
                  ))}
                </select>
              </label>
              <span className="text-xs text-white/40">≈ {totalSeconds.toFixed(1)}s at {speed}×</span>
              <div className="ml-auto flex gap-2">
                {exporting ? (
                  <button
                    type="button"
                    onClick={cancelExport}
                    className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/[0.12] px-3 text-sm text-white/80 transition-colors hover:bg-white/[0.06] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
                  >
                    Cancel
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={startExport}
                    data-testid="export-video"
                    className="inline-flex h-9 items-center gap-2 rounded-lg bg-accent-green px-3 text-sm font-medium text-black transition-opacity hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-green/60"
                  >
                    <Video className="h-4 w-4" /> Export video
                  </button>
                )}
              </div>
              {exporting && <p className="w-full text-xs text-white/40">Keep this tab visible while recording — browsers pause rendering in background tabs.</p>}
              {exportError && (
                <p className="w-full text-sm text-red-400" role="alert" data-testid="export-error">
                  {exportError}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {video && <GeneratedVideoCard video={video} onClose={() => setVideo(null)} />}
    </div>
  );
}

export default Exercise3DViewer;
