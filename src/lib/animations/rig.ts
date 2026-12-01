/**
 * FORGE mannequin rig — pure three.js (no React), shared by the 3D viewer and
 * the automated pose checks (scripts/check-exercise-poses.ts).
 */
import * as THREE from 'three';
import { STANDING_PELVIS_HEIGHT, type MotionSpec, type ResolvedPose, type Segment } from './exerciseMotion';

export const DEG = Math.PI / 180;
export const BASE_COLOR = new THREE.Color('#c7cad1');
const JOINT_COLOR = new THREE.Color('#a9adb6');

// ---------------------------------------------------------------------------
// Rig
// ---------------------------------------------------------------------------

export interface SideRig {
  shoulder: THREE.Group;
  elbow: THREE.Group;
  grip: THREE.Object3D;
  hip: THREE.Group;
  knee: THREE.Group;
  ankle: THREE.Group;
  sole: THREE.Object3D;
}

export interface Rig {
  root: THREE.Group;
  torso: THREE.Group;
  neck: THREE.Group;
  L: SideRig;
  R: SideRig;
  segmentMaterials: Map<Segment, THREE.MeshStandardMaterial>;
  dispose: () => void;
}

export function buildRig(): Rig {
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

export function applyPose(rig: Rig, p: ResolvedPose, spec: MotionSpec) {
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


export type CameraPreset = 'side' | 'front' | 'angle' | 'rear';
export const CAMERA_PRESETS: { id: CameraPreset; label: string }[] = [
  { id: 'side', label: 'Side' },
  { id: 'front', label: 'Front' },
  { id: 'angle', label: '45°' },
  { id: 'rear', label: 'Rear' },
];

export function presetPosition(preset: CameraPreset, spec: MotionSpec): [number, number, number] {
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
