/**
 * Exercise motion definitions for the FORGE 3D demonstration engine.
 *
 * Each exercise is described as a small set of KEY POSES expressed in anatomical
 * joint angles (degrees). The renderer interpolates between them continuously
 * (with ease-in-out) across one repetition, so the motion never snaps.
 *
 * Coordinate conventions (see Exercise3DViewer rig):
 *  - The figure faces +Z, +Y is up, the figure's LEFT side is +X.
 *  - rootPitch: whole-body pitch about X. Negative = lean back / lie down
 *    (-90 = supine on a bench, head toward -Z).
 *  - spine: torso flexion relative to the pelvis (+ = lean forward).
 *  - shoulderFlex: + raises the arm forward. shoulderAbd: + raises it sideways.
 *  - shoulderRot: + external rotation (makes elbow bends point the forearm up
 *    when the arm is abducted, e.g. overhead press "rack" position).
 *  - elbowFlex / kneeFlex: + bends the joint.
 *  - hipFlex: + brings the thigh forward. hipAbd: + spreads the legs.
 *  - ankleFlex: extra ankle angle (+ = point toes down), applied on top of the
 *    automatic flat-foot correction when `flatFeet` is enabled.
 */

export interface SideAngles {
  shoulderFlex?: number;
  shoulderAbd?: number;
  shoulderRot?: number;
  elbowFlex?: number;
  hipFlex?: number;
  hipAbd?: number;
  kneeFlex?: number;
  ankleFlex?: number;
}

export interface Pose {
  rootPitch?: number;
  /** Pelvis height (m). Ignored when the motion is foot-anchored. */
  rootY?: number;
  /** Pelvis forward offset (m). Ignored when the motion is foot-anchored. */
  rootZ?: number;
  spine?: number;
  neck?: number;
  both?: SideAngles;
  left?: SideAngles;
  right?: SideAngles;
}

export interface KeyPose {
  /** Normalized time within one repetition, 0..1. */
  t: number;
  pose: Pose;
}

export interface MotionPhase {
  name: string;
  start: number;
  end: number;
}

export type PropSpec =
  | { kind: 'none' }
  | { kind: 'barbell'; length?: number; plateRadius?: number }
  | { kind: 'dumbbells'; axis: 'x' | 'z' }
  | { kind: 'cableBar'; length: number; pulley: [number, number, number] };

export type Scenery =
  | 'none'
  | 'flatBench'
  | 'inclineBench'
  | 'pulldownStation'
  | 'rowStation'
  | 'legPress'
  | 'cableColumn';

export interface MotionSpec {
  id: string;
  keys: KeyPose[];
  phases: MotionPhase[];
  /** Keep the feet planted on the floor by translating the pelvis each frame. */
  anchor: 'feet' | 'leftFoot' | 'none';
  /** World Z where the anchored foot (or the feet midpoint) should stay. */
  anchorZ?: number;
  /** Automatically keep the feet parallel to the floor. */
  flatFeet: boolean;
  prop: PropSpec;
  scenery: Scenery;
  /** Camera look-at point and orbit distance. */
  focus: [number, number, number];
  distance: number;
}

const STANDING_ARMS_BARBELL_BACK: SideAngles = {
  shoulderAbd: 72,
  shoulderRot: 90,
  shoulderFlex: -8,
  elbowFlex: 118,
};

const standing = (extra: Pose = {}): Pose => ({ rootPitch: 0, spine: 0, ...extra });

export const EXERCISE_MOTIONS: Record<string, MotionSpec> = {
  squat: {
    id: 'squat',
    anchor: 'feet',
    flatFeet: true,
    prop: { kind: 'barbell' },
    scenery: 'none',
    focus: [0, 0.89, -0.14],
    distance: 3.35,
    phases: [
      { name: 'Descent', start: 0, end: 0.42 },
      { name: 'Bottom', start: 0.42, end: 0.52 },
      { name: 'Ascent', start: 0.52, end: 0.92 },
      { name: 'Lockout', start: 0.92, end: 1 },
    ],
    keys: [
      { t: 0, pose: standing({ both: { ...STANDING_ARMS_BARBELL_BACK, hipAbd: 6 } }) },
      { t: 0.42, pose: { spine: 38, both: { ...STANDING_ARMS_BARBELL_BACK, hipFlex: 98, hipAbd: 14, kneeFlex: 112 } } },
      { t: 0.52, pose: { spine: 38, both: { ...STANDING_ARMS_BARBELL_BACK, hipFlex: 98, hipAbd: 14, kneeFlex: 112 } } },
      { t: 0.92, pose: standing({ both: { ...STANDING_ARMS_BARBELL_BACK, hipAbd: 6 } }) },
      { t: 1, pose: standing({ both: { ...STANDING_ARMS_BARBELL_BACK, hipAbd: 6 } }) },
    ],
  },

  'bench-press': {
    id: 'bench-press',
    anchor: 'none',
    flatFeet: true,
    prop: { kind: 'barbell' },
    scenery: 'flatBench',
    focus: [0, 0.6, -0.07],
    distance: 3.12,
    phases: [
      { name: 'Lowering', start: 0, end: 0.45 },
      { name: 'Touch chest', start: 0.45, end: 0.55 },
      { name: 'Press', start: 0.55, end: 0.92 },
      { name: 'Lockout', start: 0.92, end: 1 },
    ],
    keys: [
      { t: 0, pose: { rootPitch: -90, rootY: 0.56, both: { shoulderFlex: 90, shoulderAbd: 12, elbowFlex: 0, hipFlex: -10, hipAbd: 14, kneeFlex: 75 } } },
      { t: 0.45, pose: { rootPitch: -90, rootY: 0.56, both: { shoulderFlex: -34, shoulderAbd: 64, elbowFlex: 105, hipFlex: -10, hipAbd: 14, kneeFlex: 75 } } },
      { t: 0.55, pose: { rootPitch: -90, rootY: 0.56, both: { shoulderFlex: -34, shoulderAbd: 64, elbowFlex: 105, hipFlex: -10, hipAbd: 14, kneeFlex: 75 } } },
      { t: 0.92, pose: { rootPitch: -90, rootY: 0.56, both: { shoulderFlex: 90, shoulderAbd: 12, elbowFlex: 0, hipFlex: -10, hipAbd: 14, kneeFlex: 75 } } },
      { t: 1, pose: { rootPitch: -90, rootY: 0.56, both: { shoulderFlex: 90, shoulderAbd: 12, elbowFlex: 0, hipFlex: -10, hipAbd: 14, kneeFlex: 75 } } },
    ],
  },

  'dumbbell-bench-press': {
    id: 'dumbbell-bench-press',
    anchor: 'none',
    flatFeet: true,
    prop: { kind: 'dumbbells', axis: 'x' },
    scenery: 'flatBench',
    focus: [0, 0.6, -0.07],
    distance: 3.07,
    phases: [
      { name: 'Lowering', start: 0, end: 0.45 },
      { name: 'Deep stretch', start: 0.45, end: 0.55 },
      { name: 'Press', start: 0.55, end: 0.92 },
      { name: 'Lockout', start: 0.92, end: 1 },
    ],
    keys: [
      { t: 0, pose: { rootPitch: -90, rootY: 0.56, both: { shoulderFlex: 90, shoulderAbd: 4, elbowFlex: 0, hipFlex: -10, hipAbd: 14, kneeFlex: 75 } } },
      { t: 0.45, pose: { rootPitch: -90, rootY: 0.56, both: { shoulderFlex: -34, shoulderAbd: 58, elbowFlex: 108, hipFlex: -10, hipAbd: 14, kneeFlex: 75 } } },
      { t: 0.55, pose: { rootPitch: -90, rootY: 0.56, both: { shoulderFlex: -34, shoulderAbd: 58, elbowFlex: 108, hipFlex: -10, hipAbd: 14, kneeFlex: 75 } } },
      { t: 0.92, pose: { rootPitch: -90, rootY: 0.56, both: { shoulderFlex: 90, shoulderAbd: 4, elbowFlex: 0, hipFlex: -10, hipAbd: 14, kneeFlex: 75 } } },
      { t: 1, pose: { rootPitch: -90, rootY: 0.56, both: { shoulderFlex: 90, shoulderAbd: 4, elbowFlex: 0, hipFlex: -10, hipAbd: 14, kneeFlex: 75 } } },
    ],
  },

  'incline-dumbbell-press': {
    id: 'incline-dumbbell-press',
    anchor: 'none',
    flatFeet: true,
    prop: { kind: 'dumbbells', axis: 'x' },
    scenery: 'inclineBench',
    focus: [0, 0.68, -0.04],
    distance: 3.18,
    phases: [
      { name: 'Lowering', start: 0, end: 0.45 },
      { name: 'Bottom', start: 0.45, end: 0.55 },
      { name: 'Press', start: 0.55, end: 0.92 },
      { name: 'Lockout', start: 0.92, end: 1 },
    ],
    keys: [
      { t: 0, pose: { rootPitch: -55, rootY: 0.52, both: { shoulderFlex: 90, shoulderAbd: 4, elbowFlex: 0, hipFlex: 35, hipAbd: 12, kneeFlex: 90 } } },
      { t: 0.45, pose: { rootPitch: -55, rootY: 0.52, both: { shoulderFlex: -32, shoulderAbd: 56, elbowFlex: 106, hipFlex: 35, hipAbd: 12, kneeFlex: 90 } } },
      { t: 0.55, pose: { rootPitch: -55, rootY: 0.52, both: { shoulderFlex: -32, shoulderAbd: 56, elbowFlex: 106, hipFlex: 35, hipAbd: 12, kneeFlex: 90 } } },
      { t: 0.92, pose: { rootPitch: -55, rootY: 0.52, both: { shoulderFlex: 90, shoulderAbd: 4, elbowFlex: 0, hipFlex: 35, hipAbd: 12, kneeFlex: 90 } } },
      { t: 1, pose: { rootPitch: -55, rootY: 0.52, both: { shoulderFlex: 90, shoulderAbd: 4, elbowFlex: 0, hipFlex: 35, hipAbd: 12, kneeFlex: 90 } } },
    ],
  },

  'shoulder-press': {
    id: 'shoulder-press',
    anchor: 'feet',
    flatFeet: true,
    prop: { kind: 'barbell', length: 1.6 },
    scenery: 'none',
    focus: [0, 1.04, 0.02],
    distance: 3.94,
    phases: [
      { name: 'Press', start: 0, end: 0.42 },
      { name: 'Lockout', start: 0.42, end: 0.52 },
      { name: 'Lowering', start: 0.52, end: 0.95 },
      { name: 'Rack', start: 0.95, end: 1 },
    ],
    keys: [
      { t: 0, pose: standing({ both: { shoulderFlex: 30, shoulderAbd: 30, shoulderRot: 45, elbowFlex: 120, hipAbd: 5 } }) },
      { t: 0.42, pose: standing({ both: { shoulderFlex: 8, shoulderAbd: 168, shoulderRot: 90, elbowFlex: 8, hipAbd: 5 } }) },
      { t: 0.52, pose: standing({ both: { shoulderFlex: 8, shoulderAbd: 168, shoulderRot: 90, elbowFlex: 8, hipAbd: 5 } }) },
      { t: 0.95, pose: standing({ both: { shoulderFlex: 30, shoulderAbd: 30, shoulderRot: 45, elbowFlex: 120, hipAbd: 5 } }) },
      { t: 1, pose: standing({ both: { shoulderFlex: 30, shoulderAbd: 30, shoulderRot: 45, elbowFlex: 120, hipAbd: 5 } }) },
    ],
  },

  'lateral-raise': {
    id: 'lateral-raise',
    anchor: 'feet',
    flatFeet: true,
    prop: { kind: 'dumbbells', axis: 'z' },
    scenery: 'none',
    focus: [0, 0.9, 0.01],
    distance: 3.79,
    phases: [
      { name: 'Raise', start: 0, end: 0.4 },
      { name: 'Peak', start: 0.4, end: 0.5 },
      { name: 'Lowering', start: 0.5, end: 1 },
    ],
    keys: [
      { t: 0, pose: standing({ spine: 4, both: { shoulderAbd: 12, shoulderFlex: 8, elbowFlex: 15, hipAbd: 5 } }) },
      { t: 0.4, pose: standing({ spine: 4, both: { shoulderAbd: 86, shoulderFlex: 12, elbowFlex: 15, hipAbd: 5 } }) },
      { t: 0.5, pose: standing({ spine: 4, both: { shoulderAbd: 86, shoulderFlex: 12, elbowFlex: 15, hipAbd: 5 } }) },
      { t: 1, pose: standing({ spine: 4, both: { shoulderAbd: 12, shoulderFlex: 8, elbowFlex: 15, hipAbd: 5 } }) },
    ],
  },

  'biceps-curl': {
    id: 'biceps-curl',
    anchor: 'feet',
    flatFeet: true,
    prop: { kind: 'dumbbells', axis: 'x' },
    scenery: 'none',
    focus: [0, 0.9, 0.11],
    distance: 3.13,
    phases: [
      { name: 'Curl', start: 0, end: 0.4 },
      { name: 'Squeeze', start: 0.4, end: 0.5 },
      { name: 'Lowering', start: 0.5, end: 1 },
    ],
    keys: [
      { t: 0, pose: standing({ both: { shoulderAbd: 8, elbowFlex: 6, hipAbd: 5 } }) },
      { t: 0.4, pose: standing({ both: { shoulderAbd: 8, shoulderFlex: 14, elbowFlex: 138, hipAbd: 5 } }) },
      { t: 0.5, pose: standing({ both: { shoulderAbd: 8, shoulderFlex: 14, elbowFlex: 138, hipAbd: 5 } }) },
      { t: 1, pose: standing({ both: { shoulderAbd: 8, elbowFlex: 6, hipAbd: 5 } }) },
    ],
  },

  'hammer-curl': {
    id: 'hammer-curl',
    anchor: 'feet',
    flatFeet: true,
    prop: { kind: 'dumbbells', axis: 'z' },
    scenery: 'none',
    focus: [0, 0.9, 0.11],
    distance: 3.1,
    phases: [
      { name: 'Curl', start: 0, end: 0.4 },
      { name: 'Squeeze', start: 0.4, end: 0.5 },
      { name: 'Lowering', start: 0.5, end: 1 },
    ],
    keys: [
      { t: 0, pose: standing({ both: { shoulderAbd: 6, elbowFlex: 6, hipAbd: 5 } }) },
      { t: 0.4, pose: standing({ both: { shoulderAbd: 6, shoulderFlex: 12, elbowFlex: 132, hipAbd: 5 } }) },
      { t: 0.5, pose: standing({ both: { shoulderAbd: 6, shoulderFlex: 12, elbowFlex: 132, hipAbd: 5 } }) },
      { t: 1, pose: standing({ both: { shoulderAbd: 6, elbowFlex: 6, hipAbd: 5 } }) },
    ],
  },

  'barbell-curl': {
    id: 'barbell-curl',
    anchor: 'feet',
    flatFeet: true,
    prop: { kind: 'barbell', length: 1.25, plateRadius: 0.13 },
    scenery: 'none',
    focus: [0, 0.9, 0.11],
    distance: 3.16,
    phases: [
      { name: 'Curl', start: 0, end: 0.4 },
      { name: 'Squeeze', start: 0.4, end: 0.5 },
      { name: 'Lowering', start: 0.5, end: 1 },
    ],
    keys: [
      { t: 0, pose: standing({ both: { shoulderAbd: 10, elbowFlex: 6, hipAbd: 5 } }) },
      { t: 0.4, pose: standing({ both: { shoulderAbd: 10, shoulderFlex: 14, elbowFlex: 136, hipAbd: 5 } }) },
      { t: 0.5, pose: standing({ both: { shoulderAbd: 10, shoulderFlex: 14, elbowFlex: 136, hipAbd: 5 } }) },
      { t: 1, pose: standing({ both: { shoulderAbd: 10, elbowFlex: 6, hipAbd: 5 } }) },
    ],
  },

  'triceps-pushdown': {
    id: 'triceps-pushdown',
    anchor: 'feet',
    flatFeet: true,
    prop: { kind: 'cableBar', length: 0.45, pulley: [0, 2.05, 0.5] },
    scenery: 'cableColumn',
    focus: [0, 0.9, 0.12],
    distance: 3.1,
    phases: [
      { name: 'Push down', start: 0, end: 0.4 },
      { name: 'Lockout', start: 0.4, end: 0.5 },
      { name: 'Return', start: 0.5, end: 1 },
    ],
    keys: [
      { t: 0, pose: standing({ spine: 12, both: { shoulderFlex: 8, shoulderAbd: 6, elbowFlex: 112, hipAbd: 5 } }) },
      { t: 0.4, pose: standing({ spine: 12, both: { shoulderFlex: 4, shoulderAbd: 6, elbowFlex: 6, hipAbd: 5 } }) },
      { t: 0.5, pose: standing({ spine: 12, both: { shoulderFlex: 4, shoulderAbd: 6, elbowFlex: 6, hipAbd: 5 } }) },
      { t: 1, pose: standing({ spine: 12, both: { shoulderFlex: 8, shoulderAbd: 6, elbowFlex: 112, hipAbd: 5 } }) },
    ],
  },

  'lat-pulldown': {
    id: 'lat-pulldown',
    anchor: 'none',
    flatFeet: true,
    prop: { kind: 'cableBar', length: 1.15, pulley: [0, 2.45, 0.08] },
    scenery: 'pulldownStation',
    focus: [0, 0.87, 0.15],
    distance: 3.33,
    phases: [
      { name: 'Pull down', start: 0, end: 0.4 },
      { name: 'Squeeze', start: 0.4, end: 0.5 },
      { name: 'Controlled return', start: 0.5, end: 1 },
    ],
    keys: [
      { t: 0, pose: { rootPitch: 0, rootY: 0.6, spine: -8, both: { shoulderAbd: 158, shoulderFlex: 12, shoulderRot: 90, elbowFlex: 12, hipFlex: 90, hipAbd: 10, kneeFlex: 90 } } },
      { t: 0.4, pose: { rootPitch: 0, rootY: 0.6, spine: -16, both: { shoulderAbd: 42, shoulderFlex: -6, shoulderRot: 90, elbowFlex: 128, hipFlex: 90, hipAbd: 10, kneeFlex: 90 } } },
      { t: 0.5, pose: { rootPitch: 0, rootY: 0.6, spine: -16, both: { shoulderAbd: 42, shoulderFlex: -6, shoulderRot: 90, elbowFlex: 128, hipFlex: 90, hipAbd: 10, kneeFlex: 90 } } },
      { t: 1, pose: { rootPitch: 0, rootY: 0.6, spine: -8, both: { shoulderAbd: 158, shoulderFlex: 12, shoulderRot: 90, elbowFlex: 12, hipFlex: 90, hipAbd: 10, kneeFlex: 90 } } },
    ],
  },

  'seated-cable-row': {
    id: 'seated-cable-row',
    anchor: 'none',
    flatFeet: false,
    prop: { kind: 'cableBar', length: 0.28, pulley: [0, 0.42, 1.55] },
    scenery: 'rowStation',
    focus: [0, 0.65, 0.34],
    distance: 2.71,
    phases: [
      { name: 'Row', start: 0, end: 0.4 },
      { name: 'Squeeze', start: 0.4, end: 0.5 },
      { name: 'Stretch forward', start: 0.5, end: 1 },
    ],
    keys: [
      { t: 0, pose: { rootPitch: 0, rootY: 0.46, spine: 22, both: { shoulderFlex: 78, shoulderAbd: 4, elbowFlex: 4, hipFlex: 78, hipAbd: 8, kneeFlex: 22, ankleFlex: -12 } } },
      { t: 0.4, pose: { rootPitch: 0, rootY: 0.46, spine: -4, both: { shoulderFlex: -32, shoulderAbd: 10, elbowFlex: 100, hipFlex: 78, hipAbd: 8, kneeFlex: 22, ankleFlex: -12 } } },
      { t: 0.5, pose: { rootPitch: 0, rootY: 0.46, spine: -4, both: { shoulderFlex: -32, shoulderAbd: 10, elbowFlex: 100, hipFlex: 78, hipAbd: 8, kneeFlex: 22, ankleFlex: -12 } } },
      { t: 1, pose: { rootPitch: 0, rootY: 0.46, spine: 22, both: { shoulderFlex: 78, shoulderAbd: 4, elbowFlex: 4, hipFlex: 78, hipAbd: 8, kneeFlex: 22, ankleFlex: -12 } } },
    ],
  },

  'romanian-deadlift': {
    id: 'romanian-deadlift',
    anchor: 'feet',
    flatFeet: true,
    prop: { kind: 'barbell' },
    scenery: 'none',
    focus: [0, 0.9, 0.21],
    distance: 3.34,
    phases: [
      { name: 'Hip hinge', start: 0, end: 0.45 },
      { name: 'Stretch', start: 0.45, end: 0.55 },
      { name: 'Drive hips forward', start: 0.55, end: 0.95 },
      { name: 'Lockout', start: 0.95, end: 1 },
    ],
    keys: [
      { t: 0, pose: { rootPitch: 0, spine: 0, both: { shoulderAbd: 10, kneeFlex: 8, hipAbd: 5 } } },
      { t: 0.45, pose: { rootPitch: 72, spine: 4, both: { shoulderAbd: 10, shoulderFlex: 56, hipFlex: 92, kneeFlex: 18, hipAbd: 5 } } },
      { t: 0.55, pose: { rootPitch: 72, spine: 4, both: { shoulderAbd: 10, shoulderFlex: 56, hipFlex: 92, kneeFlex: 18, hipAbd: 5 } } },
      { t: 0.95, pose: { rootPitch: 0, spine: 0, both: { shoulderAbd: 10, kneeFlex: 8, hipAbd: 5 } } },
      { t: 1, pose: { rootPitch: 0, spine: 0, both: { shoulderAbd: 10, kneeFlex: 8, hipAbd: 5 } } },
    ],
  },

  lunges: {
    id: 'lunges',
    anchor: 'leftFoot',
    anchorZ: 0.3,
    flatFeet: true,
    prop: { kind: 'dumbbells', axis: 'z' },
    scenery: 'none',
    focus: [0, 0.86, -0.17],
    distance: 3.4,
    phases: [
      { name: 'Descent', start: 0, end: 0.45 },
      { name: 'Bottom', start: 0.45, end: 0.55 },
      { name: 'Drive up', start: 0.55, end: 1 },
    ],
    keys: [
      { t: 0, pose: { spine: 4, both: { shoulderAbd: 7, elbowFlex: 5 }, left: { hipFlex: 30, kneeFlex: 6 }, right: { hipFlex: -24, kneeFlex: 34, ankleFlex: 34 } } },
      { t: 0.45, pose: { spine: 6, both: { shoulderAbd: 7, elbowFlex: 5 }, left: { hipFlex: 86, kneeFlex: 90 }, right: { hipFlex: -8, kneeFlex: 100, ankleFlex: 30 } } },
      { t: 0.55, pose: { spine: 6, both: { shoulderAbd: 7, elbowFlex: 5 }, left: { hipFlex: 86, kneeFlex: 90 }, right: { hipFlex: -8, kneeFlex: 100, ankleFlex: 30 } } },
      { t: 1, pose: { spine: 4, both: { shoulderAbd: 7, elbowFlex: 5 }, left: { hipFlex: 30, kneeFlex: 6 }, right: { hipFlex: -24, kneeFlex: 34, ankleFlex: 34 } } },
    ],
  },

  'leg-press': {
    id: 'leg-press',
    anchor: 'none',
    flatFeet: false,
    prop: { kind: 'none' },
    scenery: 'legPress',
    focus: [0, 0.8, -0.01],
    distance: 2.51,
    phases: [
      { name: 'Lowering', start: 0, end: 0.45 },
      { name: 'Bottom', start: 0.45, end: 0.55 },
      { name: 'Press', start: 0.55, end: 0.95 },
      { name: 'Lockout', start: 0.95, end: 1 },
    ],
    keys: [
      { t: 0, pose: { rootPitch: -62, rootY: 0.55, both: { shoulderAbd: 22, shoulderFlex: 10, elbowFlex: 20, hipFlex: 72, hipAbd: 10, kneeFlex: 6, ankleFlex: -40 } } },
      { t: 0.45, pose: { rootPitch: -62, rootY: 0.55, both: { shoulderAbd: 22, shoulderFlex: 10, elbowFlex: 20, hipFlex: 118, hipAbd: 14, kneeFlex: 98, ankleFlex: -40 } } },
      { t: 0.55, pose: { rootPitch: -62, rootY: 0.55, both: { shoulderAbd: 22, shoulderFlex: 10, elbowFlex: 20, hipFlex: 118, hipAbd: 14, kneeFlex: 98, ankleFlex: -40 } } },
      { t: 0.95, pose: { rootPitch: -62, rootY: 0.55, both: { shoulderAbd: 22, shoulderFlex: 10, elbowFlex: 20, hipFlex: 72, hipAbd: 10, kneeFlex: 6, ankleFlex: -40 } } },
      { t: 1, pose: { rootPitch: -62, rootY: 0.55, both: { shoulderAbd: 22, shoulderFlex: 10, elbowFlex: 20, hipFlex: 72, hipAbd: 10, kneeFlex: 6, ankleFlex: -40 } } },
    ],
  },
};

export function getMotionSpec(animationId: string): MotionSpec | null {
  return EXERCISE_MOTIONS[animationId] ?? null;
}

/** Fully-resolved joint angles for one side (degrees). */
export type ResolvedSide = Required<SideAngles>;
export interface ResolvedPose {
  rootPitch: number;
  rootY: number;
  rootZ: number;
  spine: number;
  neck: number;
  left: ResolvedSide;
  right: ResolvedSide;
}

const SIDE_KEYS: (keyof SideAngles)[] = [
  'shoulderFlex', 'shoulderAbd', 'shoulderRot', 'elbowFlex', 'hipFlex', 'hipAbd', 'kneeFlex', 'ankleFlex',
];

export const STANDING_PELVIS_HEIGHT = 0.97;

function resolveSide(pose: Pose, side: 'left' | 'right'): ResolvedSide {
  const out = {} as ResolvedSide;
  for (const k of SIDE_KEYS) {
    out[k] = pose[side]?.[k] ?? pose.both?.[k] ?? 0;
  }
  return out;
}

function resolve(pose: Pose): ResolvedPose {
  return {
    rootPitch: pose.rootPitch ?? 0,
    rootY: pose.rootY ?? STANDING_PELVIS_HEIGHT,
    rootZ: pose.rootZ ?? 0,
    spine: pose.spine ?? 0,
    neck: pose.neck ?? 0,
    left: resolveSide(pose, 'left'),
    right: resolveSide(pose, 'right'),
  };
}

const easeInOut = (u: number) => u * u * (3 - 2 * u);
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

function lerpSide(a: ResolvedSide, b: ResolvedSide, u: number): ResolvedSide {
  const out = {} as ResolvedSide;
  for (const k of SIDE_KEYS) out[k] = lerp(a[k], b[k], u);
  return out;
}

/** Sample the pose at normalized rep time t (0..1). */
export function samplePose(spec: MotionSpec, t: number): ResolvedPose {
  const keys = spec.keys;
  const tt = Math.min(1, Math.max(0, t));
  let i = 0;
  while (i < keys.length - 2 && tt > keys[i + 1].t) i++;
  const a = keys[i];
  const b = keys[Math.min(i + 1, keys.length - 1)];
  const span = b.t - a.t;
  const u = span > 0 ? easeInOut(Math.min(1, Math.max(0, (tt - a.t) / span))) : 0;
  const ra = resolve(a.pose);
  const rb = resolve(b.pose);
  return {
    rootPitch: lerp(ra.rootPitch, rb.rootPitch, u),
    rootY: lerp(ra.rootY, rb.rootY, u),
    rootZ: lerp(ra.rootZ, rb.rootZ, u),
    spine: lerp(ra.spine, rb.spine, u),
    neck: lerp(ra.neck, rb.neck, u),
    left: lerpSide(ra.left, rb.left, u),
    right: lerpSide(ra.right, rb.right, u),
  };
}

export function phaseAt(spec: MotionSpec, t: number): string {
  const p = spec.phases.find((ph) => t >= ph.start && t < ph.end) ?? spec.phases[spec.phases.length - 1];
  return p?.name ?? '';
}

/**
 * Body segments that can be highlighted. Highlighting is segment-level
 * (e.g. "Quads" tints the thighs) — it is an approximation, not an
 * anatomical muscle model.
 */
export type Segment =
  | 'pelvis' | 'abdomen' | 'chest' | 'head'
  | 'deltL' | 'deltR' | 'upperArmL' | 'upperArmR' | 'forearmL' | 'forearmR'
  | 'thighL' | 'thighR' | 'shinL' | 'shinR';

const MUSCLE_SEGMENTS: Record<string, Segment[]> = {
  quads: ['thighL', 'thighR'],
  hamstrings: ['thighL', 'thighR'],
  glutes: ['pelvis'],
  calves: ['shinL', 'shinR'],
  chest: ['chest'],
  upperchest: ['chest'],
  frontdelts: ['deltL', 'deltR'],
  sidedelts: ['deltL', 'deltR'],
  reardelts: ['deltL', 'deltR'],
  supraspinatus: ['deltL', 'deltR'],
  triceps: ['upperArmL', 'upperArmR'],
  biceps: ['upperArmL', 'upperArmR'],
  brachialis: ['upperArmL', 'upperArmR'],
  brachioradialis: ['forearmL', 'forearmR'],
  forearms: ['forearmL', 'forearmR'],
  lats: ['chest'],
  rhomboids: ['chest'],
  traps: ['chest'],
  lowertraps: ['chest'],
  serratusanterior: ['chest'],
  core: ['abdomen'],
  lowerback: ['abdomen', 'pelvis'],
};

export function segmentsForMuscle(muscle: string): Segment[] {
  return MUSCLE_SEGMENTS[muscle.toLowerCase().replace(/[^a-z]/g, '')] ?? [];
}
