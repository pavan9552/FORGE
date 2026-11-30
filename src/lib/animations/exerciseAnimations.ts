/**
 * Exercise Animation System
 * Defines keyframe animations for various exercises using procedural skeletal animation
 */

import type { Vector3, Quaternion, Euler } from 'three';

// Joint hierarchy for human skeleton
export interface Joint {
  name: string;
  parent: string | null;
  position: [number, number, number];
  rotation: [number, number, number];
  children: string[];
}

// Local THREE math utils
const MathUtils = {
  degToRad: (degrees: number) => degrees * (Math.PI / 180),
  lerp: (a: number, b: number, t: number) => a + (b - a) * t,
};

// Skeleton definition matching typical humanoid rig
export const SKELETON_JOINTS: Record<string, Joint> = {
  hips: {
    name: 'hips',
    parent: null,
    position: [0, 0.95, 0],
    rotation: [0, 0, 0],
    children: ['spine', 'leftUpLeg', 'rightUpLeg'],
  },
  spine: {
    name: 'spine',
    parent: 'hips',
    position: [0, 0.12, 0],
    rotation: [0, 0, 0],
    children: ['spine1', 'leftShoulder', 'rightShoulder'],
  },
  spine1: {
    name: 'spine1',
    parent: 'spine',
    position: [0, 0.12, 0],
    rotation: [0, 0, 0],
    children: ['spine2', 'neck'],
  },
  spine2: {
    name: 'spine2',
    parent: 'spine1',
    position: [0, 0.12, 0],
    rotation: [0, 0, 0],
    children: ['neck'],
  },
  neck: {
    name: 'neck',
    parent: 'spine2',
    position: [0, 0.1, 0],
    rotation: [0, 0, 0],
    children: ['head'],
  },
  head: {
    name: 'head',
    parent: 'neck',
    position: [0, 0.08, 0],
    rotation: [0, 0, 0],
    children: [],
  },
  leftShoulder: {
    name: 'leftShoulder',
    parent: 'spine1',
    position: [-0.12, 0.08, 0],
    rotation: [0, 0, 0],
    children: ['leftArm'],
  },
  leftArm: {
    name: 'leftArm',
    parent: 'leftShoulder',
    position: [-0.28, 0, 0],
    rotation: [0, 0, 0],
    children: ['leftForeArm'],
  },
  leftForeArm: {
    name: 'leftForeArm',
    parent: 'leftArm',
    position: [-0.28, 0, 0],
    rotation: [0, 0, 0],
    children: ['leftHand'],
  },
  leftHand: {
    name: 'leftHand',
    parent: 'leftForeArm',
    position: [-0.2, 0, 0],
    rotation: [0, 0, 0],
    children: [],
  },
  rightShoulder: {
    name: 'rightShoulder',
    parent: 'spine1',
    position: [0.12, 0.08, 0],
    rotation: [0, 0, 0],
    children: ['rightArm'],
  },
  rightArm: {
    name: 'rightArm',
    parent: 'rightShoulder',
    position: [0.28, 0, 0],
    rotation: [0, 0, 0],
    children: ['rightForeArm'],
  },
  rightForeArm: {
    name: 'rightForeArm',
    parent: 'rightArm',
    position: [0.28, 0, 0],
    rotation: [0, 0, 0],
    children: ['rightHand'],
  },
  rightHand: {
    name: 'rightHand',
    parent: 'rightForeArm',
    position: [0.2, 0, 0],
    rotation: [0, 0, 0],
    children: [],
  },
  leftUpLeg: {
    name: 'leftUpLeg',
    parent: 'hips',
    position: [-0.08, -0.05, 0],
    rotation: [0, 0, 0],
    children: ['leftLeg'],
  },
  leftLeg: {
    name: 'leftLeg',
    parent: 'leftUpLeg',
    position: [0, -0.4, 0],
    rotation: [0, 0, 0],
    children: ['leftFoot'],
  },
  leftFoot: {
    name: 'leftFoot',
    parent: 'leftLeg',
    position: [0, -0.4, 0.05],
    rotation: [0, 0, 0],
    children: [],
  },
  rightUpLeg: {
    name: 'rightUpLeg',
    parent: 'hips',
    position: [0.08, -0.05, 0],
    rotation: [0, 0, 0],
    children: ['rightLeg'],
  },
  rightLeg: {
    name: 'rightLeg',
    parent: 'rightUpLeg',
    position: [0, -0.4, 0],
    rotation: [0, 0, 0],
    children: ['rightFoot'],
  },
  rightFoot: {
    name: 'rightFoot',
    parent: 'rightLeg',
    position: [0, -0.4, 0.05],
    rotation: [0, 0, 0],
    children: [],
  },
};

// Keyframe for a single joint at a specific time
export interface JointKeyframe {
  joint: string;
  time: number; // 0-1 normalized
  rotation: [number, number, number];
  position?: [number, number, number];
}

// Animation phase
export interface AnimationPhase {
  name: string;
  startTime: number; // 0-1
  endTime: number;   // 0-1
  keyframes: JointKeyframe[];
}

// Complete exercise animation
export interface ExerciseAnimation {
  id: string;
  name: string;
  category: string;
  duration: number; // seconds for one rep
  phases: AnimationPhase[];
  primaryMuscles: string[];
  secondaryMuscles: string[];
  equipment?: string;
  setupDescription: string;
  executionDescription: string;
  commonMistakes: string[];
  cameraAngles: CameraAngle[];
}

export interface CameraAngle {
  id: string;
  name: string;
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}

// Helper to create Euler from degrees
const deg = (x: number, y: number, z: number): [number, number, number] => [
  MathUtils.degToRad(x),
  MathUtils.degToRad(y),
  MathUtils.degToRad(z),
];

// ============================================
// SQUAT ANIMATION
// ============================================
export const SQUAT_ANIMATION: ExerciseAnimation = {
  id: 'squat',
  name: 'Barbell Back Squat',
  category: 'Legs',
  duration: 4,
  primaryMuscles: ['Quads', 'Glutes'],
  secondaryMuscles: ['Hamstrings', 'Core', 'Lower Back'],
  equipment: 'Barbell',
  setupDescription: 'Place barbell on upper traps, feet shoulder-width apart, toes slightly out. Brace core.',
  executionDescription: 'Descend by pushing hips back and bending knees. Keep chest up, knees tracking toes. Drive through heels to stand.',
  commonMistakes: [
    'Knees caving inward (valgus collapse)',
    'Heels lifting off the ground',
    'Rounding the lower back',
    'Not reaching parallel depth',
    'Excessive forward lean',
  ],
  cameraAngles: [
    { id: 'side', name: 'Side View', position: [3, 1, 0], target: [0, 1, 0], fov: 45 },
    { id: 'front', name: 'Front View', position: [0, 1, 3], target: [0, 1, 0], fov: 45 },
    { id: 'angle', name: '45° Angle', position: [2, 1.5, 2], target: [0, 1, 0], fov: 40 },
    { id: 'rear', name: 'Rear View', position: [0, 1, -3], target: [0, 1, 0], fov: 45 },
  ],
  phases: [
    {
      name: 'Setup',
      startTime: 0,
      endTime: 0.1,
      keyframes: [
        // Standing tall with barbell
        { joint: 'hips', time: 0, rotation: [0, 0, 0] },
        { joint: 'spine', time: 0, rotation: [0, 0, 0] },
        { joint: 'spine1', time: 0, rotation: [0, 0, 0] },
        { joint: 'leftShoulder', time: 0, rotation: deg(10, 0, -10) },
        { joint: 'rightShoulder', time: 0, rotation: deg(10, 0, 10) },
        { joint: 'leftArm', time: 0, rotation: deg(-80, 0, 20) },
        { joint: 'rightArm', time: 0, rotation: deg(-80, 0, -20) },
        { joint: 'leftForeArm', time: 0, rotation: deg(0, 90, 0) },
        { joint: 'rightForeArm', time: 0, rotation: deg(0, -90, 0) },
        { joint: 'leftUpLeg', time: 0, rotation: [0, 0, 0] },
        { joint: 'rightUpLeg', time: 0, rotation: [0, 0, 0] },
        { joint: 'leftLeg', time: 0, rotation: [0, 0, 0] },
        { joint: 'rightLeg', time: 0, rotation: [0, 0, 0] },
      ],
    },
    {
      name: 'Descent (Eccentric)',
      startTime: 0.1,
      endTime: 0.5,
      keyframes: [
        { joint: 'hips', time: 0.3, rotation: deg(-35, 0, 0), position: [0, 0.6, 0.15] },
        { joint: 'spine', time: 0.3, rotation: deg(20, 0, 0) },
        { joint: 'spine1', time: 0.3, rotation: deg(15, 0, 0) },
        { joint: 'leftUpLeg', time: 0.3, rotation: deg(85, 0, 5) },
        { joint: 'rightUpLeg', time: 0.3, rotation: deg(85, 0, -5) },
        { joint: 'leftLeg', time: 0.3, rotation: deg(-75, 0, 0) },
        { joint: 'rightLeg', time: 0.3, rotation: deg(-75, 0, 0) },
        { joint: 'leftFoot', time: 0.3, rotation: deg(10, 0, 0) },
        { joint: 'rightFoot', time: 0.3, rotation: deg(10, 0, 0) },
        { joint: 'leftArm', time: 0.3, rotation: deg(-70, 0, 25) },
        { joint: 'rightArm', time: 0.3, rotation: deg(-70, 0, -25) },
      ],
    },
    {
      name: 'Bottom Position',
      startTime: 0.5,
      endTime: 0.6,
      keyframes: [
        { joint: 'hips', time: 0.55, rotation: deg(-40, 0, 0), position: [0, 0.55, 0.18] },
        { joint: 'spine', time: 0.55, rotation: deg(25, 0, 0) },
        { joint: 'leftUpLeg', time: 0.55, rotation: deg(95, 0, 8) },
        { joint: 'rightUpLeg', time: 0.55, rotation: deg(95, 0, -8) },
        { joint: 'leftLeg', time: 0.55, rotation: deg(-90, 0, 0) },
        { joint: 'rightLeg', time: 0.55, rotation: deg(-90, 0, 0) },
      ],
    },
    {
      name: 'Ascent (Concentric)',
      startTime: 0.6,
      endTime: 0.9,
      keyframes: [
        { joint: 'hips', time: 0.85, rotation: deg(-10, 0, 0), position: [0, 0.85, 0.05] },
        { joint: 'spine', time: 0.85, rotation: deg(5, 0, 0) },
        { joint: 'spine1', time: 0.85, rotation: deg(3, 0, 0) },
        { joint: 'leftUpLeg', time: 0.85, rotation: deg(25, 0, 3) },
        { joint: 'rightUpLeg', time: 0.85, rotation: deg(25, 0, -3) },
        { joint: 'leftLeg', time: 0.85, rotation: deg(-15, 0, 0) },
        { joint: 'rightLeg', time: 0.85, rotation: deg(-15, 0, 0) },
        { joint: 'leftFoot', time: 0.85, rotation: [0, 0, 0] },
        { joint: 'rightFoot', time: 0.85, rotation: [0, 0, 0] },
      ],
    },
    {
      name: 'Lockout',
      startTime: 0.9,
      endTime: 1.0,
      keyframes: [
        { joint: 'hips', time: 1.0, rotation: [0, 0, 0], position: [0, 0.95, 0] },
        { joint: 'spine', time: 1.0, rotation: [0, 0, 0] },
        { joint: 'spine1', time: 1.0, rotation: [0, 0, 0] },
        { joint: 'leftUpLeg', time: 1.0, rotation: [0, 0, 0] },
        { joint: 'rightUpLeg', time: 1.0, rotation: [0, 0, 0] },
        { joint: 'leftLeg', time: 1.0, rotation: [0, 0, 0] },
        { joint: 'rightLeg', time: 1.0, rotation: [0, 0, 0] },
        { joint: 'leftFoot', time: 1.0, rotation: [0, 0, 0] },
        { joint: 'rightFoot', time: 1.0, rotation: [0, 0, 0] },
        { joint: 'leftArm', time: 1.0, rotation: deg(-80, 0, 20) },
        { joint: 'rightArm', time: 1.0, rotation: deg(-80, 0, -20) },
      ],
    },
  ],
};

// ============================================
// BENCH PRESS ANIMATION
// ============================================
export const BENCH_PRESS_ANIMATION: ExerciseAnimation = {
  id: 'bench-press',
  name: 'Barbell Bench Press',
  category: 'Chest',
  duration: 3.5,
  primaryMuscles: ['Chest', 'Triceps', 'Front Delts'],
  secondaryMuscles: ['Lats', 'Core'],
  equipment: 'Barbell + Bench',
  setupDescription: 'Lie on bench, eyes under bar. Retract scapula, feet planted. Grip slightly wider than shoulders.',
  executionDescription: 'Unrack bar, lower to mid-chest with elbows at ~45°. Pause briefly, press up and slightly back toward face.',
  commonMistakes: [
    'Flaring elbows to 90°',
    'Bouncing bar off chest',
    'Losing scapular retraction',
    'Feet lifting off ground',
    'Pressing straight up instead of back',
  ],
  cameraAngles: [
    { id: 'side', name: 'Side View', position: [3, 0.5, 0], target: [0, 0.5, 0], fov: 40 },
    { id: 'front', name: 'Front View', position: [0, 0.5, 3], target: [0, 0.5, 0], fov: 40 },
    { id: 'angle', name: '45° Angle', position: [2, 1, 2], target: [0, 0.5, 0], fov: 35 },
  ],
  phases: [
    {
      name: 'Setup (Top)',
      startTime: 0,
      endTime: 0.15,
      keyframes: [
        { joint: 'hips', time: 0, rotation: [0, 0, 0], position: [0, 0.1, 0] },
        { joint: 'spine', time: 0, rotation: deg(-5, 0, 0) },
        { joint: 'spine1', time: 0, rotation: deg(-5, 0, 0) },
        { joint: 'spine2', time: 0, rotation: deg(-3, 0, 0) },
        { joint: 'leftShoulder', time: 0, rotation: deg(-90, 0, -15) },
        { joint: 'rightShoulder', time: 0, rotation: deg(-90, 0, 15) },
        { joint: 'leftArm', time: 0, rotation: deg(0, 0, 0) },
        { joint: 'rightArm', time: 0, rotation: deg(0, 0, 0) },
        { joint: 'leftForeArm', time: 0, rotation: deg(0, 0, 0) },
        { joint: 'rightForeArm', time: 0, rotation: deg(0, 0, 0) },
        { joint: 'leftUpLeg', time: 0, rotation: deg(-10, 0, 0) },
        { joint: 'rightUpLeg', time: 0, rotation: deg(-10, 0, 0) },
        { joint: 'leftLeg', time: 0, rotation: deg(70, 0, 0) },
        { joint: 'rightLeg', time: 0, rotation: deg(70, 0, 0) },
      ],
    },
    {
      name: 'Descent',
      startTime: 0.15,
      endTime: 0.5,
      keyframes: [
        { joint: 'leftShoulder', time: 0.4, rotation: deg(-70, 0, -25) },
        { joint: 'rightShoulder', time: 0.4, rotation: deg(-70, 0, 25) },
        { joint: 'leftArm', time: 0.4, rotation: deg(50, 0, 0) },
        { joint: 'rightArm', time: 0.4, rotation: deg(50, 0, 0) },
        { joint: 'leftForeArm', time: 0.4, rotation: deg(0, 0, 0) },
        { joint: 'rightForeArm', time: 0.4, rotation: deg(0, 0, 0) },
      ],
    },
    {
      name: 'Bottom (Touch Chest)',
      startTime: 0.5,
      endTime: 0.55,
      keyframes: [
        { joint: 'leftShoulder', time: 0.52, rotation: deg(-55, 0, -30) },
        { joint: 'rightShoulder', time: 0.52, rotation: deg(-55, 0, 30) },
        { joint: 'leftArm', time: 0.52, rotation: deg(70, 0, 0) },
        { joint: 'rightArm', time: 0.52, rotation: deg(70, 0, 0) },
      ],
    },
    {
      name: 'Press Up',
      startTime: 0.55,
      endTime: 0.85,
      keyframes: [
        { joint: 'leftShoulder', time: 0.8, rotation: deg(-90, 0, -15) },
        { joint: 'rightShoulder', time: 0.8, rotation: deg(-90, 0, 15) },
        { joint: 'leftArm', time: 0.8, rotation: [0, 0, 0] },
        { joint: 'rightArm', time: 0.8, rotation: [0, 0, 0] },
      ],
    },
    {
      name: 'Lockout',
      startTime: 0.85,
      endTime: 1.0,
      keyframes: [
        { joint: 'leftShoulder', time: 1.0, rotation: deg(-90, 0, -15) },
        { joint: 'rightShoulder', time: 1.0, rotation: deg(-90, 0, 15) },
        { joint: 'leftArm', time: 1.0, rotation: [0, 0, 0] },
        { joint: 'rightArm', time: 1.0, rotation: [0, 0, 0] },
      ],
    },
  ],
};

// ============================================
// DUMBBELL BENCH PRESS ANIMATION
// ============================================
export const DUMBBELL_BENCH_PRESS_ANIMATION: ExerciseAnimation = {
  id: 'dumbbell-bench-press',
  name: 'Dumbbell Bench Press',
  category: 'Chest',
  duration: 3.5,
  primaryMuscles: ['Chest', 'Triceps', 'Front Delts'],
  secondaryMuscles: ['Lats', 'Core', 'Serratus Anterior'],
  equipment: 'Dumbbells + Bench',
  setupDescription: 'Lie on bench, dumbbells at shoulders. Neutral or slightly rotated grip. Retract scapula.',
  executionDescription: 'Press dumbbells up and slightly together. Lower with control, elbows at ~45°. Greater ROM than barbell.',
  commonMistakes: [
    'Clanging dumbbells together at top',
    'Flaring elbows excessively',
    'Not using full range of motion',
    'Dropping dumbbells too fast',
  ],
  cameraAngles: [
    { id: 'side', name: 'Side View', position: [3, 0.5, 0], target: [0, 0.5, 0], fov: 40 },
    { id: 'front', name: 'Front View', position: [0, 0.5, 3], target: [0, 0.5, 0], fov: 40 },
    { id: 'angle', name: '45° Angle', position: [2, 1, 2], target: [0, 0.5, 0], fov: 35 },
  ],
  phases: [
    {
      name: 'Setup (Top)',
      startTime: 0,
      endTime: 0.15,
      keyframes: [
        { joint: 'hips', time: 0, rotation: [0, 0, 0], position: [0, 0.1, 0] },
        { joint: 'spine', time: 0, rotation: deg(-5, 0, 0) },
        { joint: 'spine1', time: 0, rotation: deg(-5, 0, 0) },
        { joint: 'leftShoulder', time: 0, rotation: deg(-85, 0, -20) },
        { joint: 'rightShoulder', time: 0, rotation: deg(-85, 0, 20) },
        { joint: 'leftArm', time: 0, rotation: deg(0, 0, 0) },
        { joint: 'rightArm', time: 0, rotation: deg(0, 0, 0) },
        { joint: 'leftUpLeg', time: 0, rotation: deg(-10, 0, 0) },
        { joint: 'rightUpLeg', time: 0, rotation: deg(-10, 0, 0) },
        { joint: 'leftLeg', time: 0, rotation: deg(70, 0, 0) },
        { joint: 'rightLeg', time: 0, rotation: deg(70, 0, 0) },
      ],
    },
    {
      name: 'Descent',
      startTime: 0.15,
      endTime: 0.5,
      keyframes: [
        { joint: 'leftShoulder', time: 0.4, rotation: deg(-60, 0, -30) },
        { joint: 'rightShoulder', time: 0.4, rotation: deg(-60, 0, 30) },
        { joint: 'leftArm', time: 0.4, rotation: deg(55, 0, 0) },
        { joint: 'rightArm', time: 0.4, rotation: deg(55, 0, 0) },
      ],
    },
    {
      name: 'Bottom (Deep Stretch)',
      startTime: 0.5,
      endTime: 0.55,
      keyframes: [
        { joint: 'leftShoulder', time: 0.52, rotation: deg(-45, 0, -35) },
        { joint: 'rightShoulder', time: 0.52, rotation: deg(-45, 0, 35) },
        { joint: 'leftArm', time: 0.52, rotation: deg(75, 0, 0) },
        { joint: 'rightArm', time: 0.52, rotation: deg(75, 0, 0) },
      ],
    },
    {
      name: 'Press Up & Together',
      startTime: 0.55,
      endTime: 0.85,
      keyframes: [
        { joint: 'leftShoulder', time: 0.8, rotation: deg(-85, 0, -20) },
        { joint: 'rightShoulder', time: 0.8, rotation: deg(-85, 0, 20) },
        { joint: 'leftArm', time: 0.8, rotation: [0, 0, 0] },
        { joint: 'rightArm', time: 0.8, rotation: [0, 0, 0] },
        { joint: 'leftForeArm', time: 0.8, rotation: deg(0, -10, 0) },
        { joint: 'rightForeArm', time: 0.8, rotation: deg(0, 10, 0) },
      ],
    },
    {
      name: 'Lockout',
      startTime: 0.85,
      endTime: 1.0,
      keyframes: [
        { joint: 'leftShoulder', time: 1.0, rotation: deg(-85, 0, -20) },
        { joint: 'rightShoulder', time: 1.0, rotation: deg(-85, 0, 20) },
        { joint: 'leftArm', time: 1.0, rotation: [0, 0, 0] },
        { joint: 'rightArm', time: 1.0, rotation: [0, 0, 0] },
      ],
    },
  ],
};

// ============================================
// INCLINE DUMBBELL PRESS ANIMATION
// ============================================
export const INCLINE_DUMBBELL_PRESS_ANIMATION: ExerciseAnimation = {
  id: 'incline-dumbbell-press',
  name: 'Incline Dumbbell Press',
  category: 'Chest',
  duration: 3.5,
  primaryMuscles: ['Upper Chest', 'Front Delts', 'Triceps'],
  secondaryMuscles: ['Lats', 'Core'],
  equipment: 'Dumbbells + Incline Bench (30-45°)',
  setupDescription: 'Set bench to 30-45°. Lie back, dumbbells at shoulders. Slight arch in lower back.',
  executionDescription: 'Press up and slightly toward face. Lower to upper chest/collarbone area. Elbows at 45°.',
  commonMistakes: [
    'Setting bench too steep (>45° shifts to shoulders)',
    'Pressing straight up instead of toward face',
    'Flaring elbows',
    'Not getting full stretch at bottom',
  ],
  cameraAngles: [
    { id: 'side', name: 'Side View', position: [3, 0.8, 0], target: [0, 0.8, 0], fov: 40 },
    { id: 'front', name: 'Front View', position: [0, 0.8, 3], target: [0, 0.8, 0], fov: 40 },
    { id: 'angle', name: '45° Angle', position: [2, 1.3, 2], target: [0, 0.8, 0], fov: 35 },
  ],
  phases: [
    {
      name: 'Setup (Top)',
      startTime: 0,
      endTime: 0.15,
      keyframes: [
        { joint: 'hips', time: 0, rotation: deg(-30, 0, 0), position: [0, 0.1, 0] },
        { joint: 'spine', time: 0, rotation: deg(-30, 0, 0) },
        { joint: 'spine1', time: 0, rotation: deg(-25, 0, 0) },
        { joint: 'leftShoulder', time: 0, rotation: deg(-80, 0, -15) },
        { joint: 'rightShoulder', time: 0, rotation: deg(-80, 0, 15) },
        { joint: 'leftArm', time: 0, rotation: [0, 0, 0] },
        { joint: 'rightArm', time: 0, rotation: [0, 0, 0] },
      ],
    },
    {
      name: 'Descent',
      startTime: 0.15,
      endTime: 0.5,
      keyframes: [
        { joint: 'leftShoulder', time: 0.4, rotation: deg(-55, 0, -25) },
        { joint: 'rightShoulder', time: 0.4, rotation: deg(-55, 0, 25) },
        { joint: 'leftArm', time: 0.4, rotation: deg(50, 0, 0) },
        { joint: 'rightArm', time: 0.4, rotation: deg(50, 0, 0) },
      ],
    },
    {
      name: 'Bottom',
      startTime: 0.5,
      endTime: 0.55,
      keyframes: [
        { joint: 'leftShoulder', time: 0.52, rotation: deg(-40, 0, -30) },
        { joint: 'rightShoulder', time: 0.52, rotation: deg(-40, 0, 30) },
        { joint: 'leftArm', time: 0.52, rotation: deg(70, 0, 0) },
        { joint: 'rightArm', time: 0.52, rotation: deg(70, 0, 0) },
      ],
    },
    {
      name: 'Press Up & Inward',
      startTime: 0.55,
      endTime: 0.85,
      keyframes: [
        { joint: 'leftShoulder', time: 0.8, rotation: deg(-80, 0, -15) },
        { joint: 'rightShoulder', time: 0.8, rotation: deg(-80, 0, 15) },
        { joint: 'leftArm', time: 0.8, rotation: [0, 0, 0] },
        { joint: 'rightArm', time: 0.8, rotation: [0, 0, 0] },
        { joint: 'leftForeArm', time: 0.8, rotation: deg(0, -15, 0) },
        { joint: 'rightForeArm', time: 0.8, rotation: deg(0, 15, 0) },
      ],
    },
    {
      name: 'Lockout',
      startTime: 0.85,
      endTime: 1.0,
      keyframes: [
        { joint: 'leftShoulder', time: 1.0, rotation: deg(-80, 0, -15) },
        { joint: 'rightShoulder', time: 1.0, rotation: deg(-80, 0, 15) },
        { joint: 'leftArm', time: 1.0, rotation: [0, 0, 0] },
        { joint: 'rightArm', time: 1.0, rotation: [0, 0, 0] },
      ],
    },
  ],
};

// ============================================
// SHOULDER PRESS ANIMATION
// ============================================
export const SHOULDER_PRESS_ANIMATION: ExerciseAnimation = {
  id: 'shoulder-press',
  name: 'Overhead Shoulder Press',
  category: 'Shoulders',
  duration: 3,
  primaryMuscles: ['Front Delts', 'Side Delts', 'Triceps'],
  secondaryMuscles: ['Traps', 'Core', 'Upper Chest'],
  equipment: 'Barbell or Dumbbells',
  setupDescription: 'Stand feet shoulder-width, bar at collarbone. Grip just outside shoulders. Elbows slightly forward.',
  executionDescription: 'Press overhead, head back slightly as bar passes. Lock out with arms behind ears. Lower with control.',
  commonMistakes: [
    'Excessive lower back arch (leaning back)',
    'Pressing forward instead of up',
    'Not locking out fully',
    'Using leg drive (push press) unintentionally',
  ],
  cameraAngles: [
    { id: 'side', name: 'Side View', position: [3, 1.5, 0], target: [0, 1.5, 0], fov: 45 },
    { id: 'front', name: 'Front View', position: [0, 1.5, 3], target: [0, 1.5, 0], fov: 45 },
    { id: 'angle', name: '45° Angle', position: [2, 1.8, 2], target: [0, 1.5, 0], fov: 40 },
  ],
  phases: [
    {
      name: 'Setup (Rack Position)',
      startTime: 0,
      endTime: 0.15,
      keyframes: [
        { joint: 'hips', time: 0, rotation: [0, 0, 0] },
        { joint: 'spine', time: 0, rotation: deg(-5, 0, 0) },
        { joint: 'spine1', time: 0, rotation: deg(-3, 0, 0) },
        { joint: 'leftShoulder', time: 0, rotation: deg(-30, 0, -15) },
        { joint: 'rightShoulder', time: 0, rotation: deg(-30, 0, 15) },
        { joint: 'leftArm', time: 0, rotation: deg(70, 0, 0) },
        { joint: 'rightArm', time: 0, rotation: deg(70, 0, 0) },
        { joint: 'leftForeArm', time: 0, rotation: deg(0, 0, 0) },
        { joint: 'rightForeArm', time: 0, rotation: deg(0, 0, 0) },
      ],
    },
    {
      name: 'Press Up',
      startTime: 0.15,
      endTime: 0.65,
      keyframes: [
        { joint: 'spine', time: 0.5, rotation: deg(-3, 0, 0) },
        { joint: 'leftShoulder', time: 0.5, rotation: deg(-110, 0, -10) },
        { joint: 'rightShoulder', time: 0.5, rotation: deg(-110, 0, 10) },
        { joint: 'leftArm', time: 0.5, rotation: [0, 0, 0] },
        { joint: 'rightArm', time: 0.5, rotation: [0, 0, 0] },
      ],
    },
    {
      name: 'Lockout (Arms Behind Ears)',
      startTime: 0.65,
      endTime: 0.8,
      keyframes: [
        { joint: 'leftShoulder', time: 0.72, rotation: deg(-125, 0, -5) },
        { joint: 'rightShoulder', time: 0.72, rotation: deg(-125, 0, 5) },
        { joint: 'spine1', time: 0.72, rotation: deg(5, 0, 0) },
      ],
    },
    {
      name: 'Lower',
      startTime: 0.8,
      endTime: 1.0,
      keyframes: [
        { joint: 'leftShoulder', time: 1.0, rotation: deg(-30, 0, -15) },
        { joint: 'rightShoulder', time: 1.0, rotation: deg(-30, 0, 15) },
        { joint: 'leftArm', time: 1.0, rotation: deg(70, 0, 0) },
        { joint: 'rightArm', time: 1.0, rotation: deg(70, 0, 0) },
        { joint: 'spine', time: 1.0, rotation: deg(-5, 0, 0) },
        { joint: 'spine1', time: 1.0, rotation: deg(-3, 0, 0) },
      ],
    },
  ],
};

// ============================================
// LATERAL RAISE ANIMATION
// ============================================
export const LATERAL_RAISE_ANIMATION: ExerciseAnimation = {
  id: 'lateral-raise',
  name: 'Dumbbell Lateral Raise',
  category: 'Shoulders',
  duration: 2.5,
  primaryMuscles: ['Side Delts'],
  secondaryMuscles: ['Front Delts', 'Rear Delts', 'Traps', 'Supraspinatus'],
  equipment: 'Dumbbells',
  setupDescription: 'Stand feet hip-width, slight knee bend. Dumbbells at sides, slight elbow bend. Pinkies slightly higher.',
  executionDescription: 'Raise arms out to sides until parallel to floor. Lead with elbows. Pause at top. Lower with control.',
  commonMistakes: [
    'Raising above shoulder height (impingement risk)',
    'Using momentum/swinging',
    'Shrugging traps up',
    'Bending elbows too much',
    'Leaning back excessively',
  ],
  cameraAngles: [
    { id: 'side', name: 'Side View', position: [3, 1.2, 0], target: [0, 1.2, 0], fov: 45 },
    { id: 'front', name: 'Front View', position: [0, 1.2, 3], target: [0, 1.2, 0], fov: 45 },
    { id: 'rear', name: 'Rear View', position: [0, 1.2, -3], target: [0, 1.2, 0], fov: 45 },
    { id: 'angle', name: '45° Angle', position: [2, 1.5, 2], target: [0, 1.2, 0], fov: 40 },
  ],
  phases: [
    {
      name: 'Setup (Arms at Sides)',
      startTime: 0,
      endTime: 0.15,
      keyframes: [
        { joint: 'hips', time: 0, rotation: [0, 0, 0] },
        { joint: 'spine', time: 0, rotation: deg(-2, 0, 0) },
        { joint: 'leftShoulder', time: 0, rotation: deg(0, 0, -5) },
        { joint: 'rightShoulder', time: 0, rotation: deg(0, 0, 5) },
        { joint: 'leftArm', time: 0, rotation: deg(0, 0, -15) },
        { joint: 'rightArm', time: 0, rotation: deg(0, 0, 15) },
        { joint: 'leftForeArm', time: 0, rotation: [0, 0, 0] },
        { joint: 'rightForeArm', time: 0, rotation: [0, 0, 0] },
      ],
    },
    {
      name: 'Raise Up',
      startTime: 0.15,
      endTime: 0.55,
      keyframes: [
        { joint: 'leftShoulder', time: 0.45, rotation: deg(0, 0, -85) },
        { joint: 'rightShoulder', time: 0.45, rotation: deg(0, 0, 85) },
        { joint: 'leftArm', time: 0.45, rotation: deg(0, 0, -85) },
        { joint: 'rightArm', time: 0.45, rotation: deg(0, 0, 85) },
        { joint: 'leftForeArm', time: 0.45, rotation: deg(0, 0, -10) },
        { joint: 'rightForeArm', time: 0.45, rotation: deg(0, 0, 10) },
      ],
    },
    {
      name: 'Hold at Top',
      startTime: 0.55,
      endTime: 0.65,
      keyframes: [
        { joint: 'leftShoulder', time: 0.6, rotation: deg(0, 0, -90) },
        { joint: 'rightShoulder', time: 0.6, rotation: deg(0, 0, 90) },
      ],
    },
    {
      name: 'Lower with Control',
      startTime: 0.65,
      endTime: 1.0,
      keyframes: [
        { joint: 'leftShoulder', time: 1.0, rotation: deg(0, 0, -5) },
        { joint: 'rightShoulder', time: 1.0, rotation: deg(0, 0, 5) },
        { joint: 'leftArm', time: 1.0, rotation: deg(0, 0, -15) },
        { joint: 'rightArm', time: 1.0, rotation: deg(0, 0, 15) },
      ],
    },
  ],
};

// ============================================
// BICEPS CURL ANIMATION
// ============================================
export const BICEPS_CURL_ANIMATION: ExerciseAnimation = {
  id: 'biceps-curl',
  name: 'Dumbbell Biceps Curl',
  category: 'Arms',
  duration: 2.5,
  primaryMuscles: ['Biceps'],
  secondaryMuscles: ['Forearms', 'Front Delts'],
  equipment: 'Dumbbells',
  setupDescription: 'Stand tall, dumbbells at sides, supinated grip (palms forward). Elbows pinned to sides.',
  executionDescription: 'Curl up, rotating to full supination at top. Squeeze biceps. Lower with control, no swing.',
  commonMistakes: [
    'Swinging body/momentum',
    'Elbows drifting forward',
    'Not fully supinating at top',
    'Curling too high (losing tension)',
    'Incomplete extension at bottom',
  ],
  cameraAngles: [
    { id: 'side', name: 'Side View', position: [3, 1, 0], target: [0, 1, 0], fov: 45 },
    { id: 'front', name: 'Front View', position: [0, 1, 3], target: [0, 1, 0], fov: 45 },
    { id: 'angle', name: '45° Angle', position: [2, 1.3, 2], target: [0, 1, 0], fov: 40 },
  ],
  phases: [
    {
      name: 'Setup (Arms Extended)',
      startTime: 0,
      endTime: 0.1,
      keyframes: [
        { joint: 'hips', time: 0, rotation: [0, 0, 0] },
        { joint: 'spine', time: 0, rotation: deg(-1, 0, 0) },
        { joint: 'leftShoulder', time: 0, rotation: deg(0, 0, -5) },
        { joint: 'rightShoulder', time: 0, rotation: deg(0, 0, 5) },
        { joint: 'leftArm', time: 0, rotation: deg(0, 0, -5) },
        { joint: 'rightArm', time: 0, rotation: deg(0, 0, 5) },
        { joint: 'leftForeArm', time: 0, rotation: [0, 0, 0] },
        { joint: 'rightForeArm', time: 0, rotation: [0, 0, 0] },
      ],
    },
    {
      name: 'Curl Up',
      startTime: 0.1,
      endTime: 0.55,
      keyframes: [
        { joint: 'leftArm', time: 0.45, rotation: deg(0, 0, -5) },
        { joint: 'rightArm', time: 0.45, rotation: deg(0, 0, 5) },
        { joint: 'leftForeArm', time: 0.45, rotation: deg(-130, 0, 0) },
        { joint: 'rightForeArm', time: 0.45, rotation: deg(-130, 0, 0) },
      ],
    },
    {
      name: 'Squeeze at Top',
      startTime: 0.55,
      endTime: 0.65,
      keyframes: [
        { joint: 'leftForeArm', time: 0.6, rotation: deg(-140, 0, 0) },
        { joint: 'rightForeArm', time: 0.6, rotation: deg(-140, 0, 0) },
      ],
    },
    {
      name: 'Lower',
      startTime: 0.65,
      endTime: 1.0,
      keyframes: [
        { joint: 'leftForeArm', time: 1.0, rotation: [0, 0, 0] },
        { joint: 'rightForeArm', time: 1.0, rotation: [0, 0, 0] },
      ],
    },
  ],
};

// ============================================
// HAMMER CURL ANIMATION
// ============================================
export const HAMMER_CURL_ANIMATION: ExerciseAnimation = {
  id: 'hammer-curl',
  name: 'Hammer Curl',
  category: 'Arms',
  duration: 2.5,
  primaryMuscles: ['Biceps', 'Brachialis', 'Brachioradialis'],
  secondaryMuscles: ['Forearms'],
  equipment: 'Dumbbells',
  setupDescription: 'Stand tall, dumbbells at sides, neutral grip (palms facing each other). Elbows pinned.',
  executionDescription: 'Curl with neutral grip throughout. Focus on brachialis. No rotation. Lower controlled.',
  commonMistakes: [
    'Rotating wrists (defeats purpose)',
    'Swinging',
    'Elbows moving forward',
  ],
  cameraAngles: [
    { id: 'side', name: 'Side View', position: [3, 1, 0], target: [0, 1, 0], fov: 45 },
    { id: 'front', name: 'Front View', position: [0, 1, 3], target: [0, 1, 0], fov: 45 },
  ],
  phases: [
    {
      name: 'Setup',
      startTime: 0,
      endTime: 0.1,
      keyframes: [
        { joint: 'hips', time: 0, rotation: [0, 0, 0] },
        { joint: 'leftShoulder', time: 0, rotation: deg(0, 0, -5) },
        { joint: 'rightShoulder', time: 0, rotation: deg(0, 0, 5) },
        { joint: 'leftArm', time: 0, rotation: deg(0, 0, -5) },
        { joint: 'rightArm', time: 0, rotation: deg(0, 0, 5) },
        { joint: 'leftForeArm', time: 0, rotation: [0, 0, 0] },
        { joint: 'rightForeArm', time: 0, rotation: [0, 0, 0] },
      ],
    },
    {
      name: 'Curl Up (Neutral Grip)',
      startTime: 0.1,
      endTime: 0.55,
      keyframes: [
        { joint: 'leftForeArm', time: 0.45, rotation: deg(-130, 0, 0) },
        { joint: 'rightForeArm', time: 0.45, rotation: deg(-130, 0, 0) },
      ],
    },
    {
      name: 'Squeeze',
      startTime: 0.55,
      endTime: 0.65,
      keyframes: [
        { joint: 'leftForeArm', time: 0.6, rotation: deg(-140, 0, 0) },
        { joint: 'rightForeArm', time: 0.6, rotation: deg(-140, 0, 0) },
      ],
    },
    {
      name: 'Lower',
      startTime: 0.65,
      endTime: 1.0,
      keyframes: [
        { joint: 'leftForeArm', time: 1.0, rotation: [0, 0, 0] },
        { joint: 'rightForeArm', time: 1.0, rotation: [0, 0, 0] },
      ],
    },
  ],
};

// ============================================
// TRICEPS PUSHDOWN ANIMATION
// ============================================
export const TRICEPS_PUSHDOWN_ANIMATION: ExerciseAnimation = {
  id: 'triceps-pushdown',
  name: 'Cable Triceps Pushdown',
  category: 'Arms',
  duration: 2.5,
  primaryMuscles: ['Triceps'],
  secondaryMuscles: ['Forearms'],
  equipment: 'Cable Machine (Rope or Straight Bar)',
  setupDescription: 'Face cable, rope/bar at chest height. Elbows pinned to ribs. Slight forward lean.',
  executionDescription: 'Push down until arms fully extended. Squeeze triceps. Return to chest height with control.',
  commonMistakes: [
    'Elbows flaring out',
    'Leaning too far forward',
    'Using shoulders/momentum',
    'Not fully extending',
  ],
  cameraAngles: [
    { id: 'side', name: 'Side View', position: [3, 1.2, 0], target: [0, 1.2, 0], fov: 45 },
    { id: 'front', name: 'Front View', position: [0, 1.2, 3], target: [0, 1.2, 0], fov: 45 },
  ],
  phases: [
    {
      name: 'Setup (Top)',
      startTime: 0,
      endTime: 0.1,
      keyframes: [
        { joint: 'hips', time: 0, rotation: [0, 0, 0] },
        { joint: 'spine', time: 0, rotation: deg(10, 0, 0) },
        { joint: 'leftShoulder', time: 0, rotation: deg(-10, 0, -5) },
        { joint: 'rightShoulder', time: 0, rotation: deg(-10, 0, 5) },
        { joint: 'leftArm', time: 0, rotation: deg(60, 0, 0) },
        { joint: 'rightArm', time: 0, rotation: deg(60, 0, 0) },
        { joint: 'leftForeArm', time: 0, rotation: [0, 0, 0] },
        { joint: 'rightForeArm', time: 0, rotation: [0, 0, 0] },
      ],
    },
    {
      name: 'Push Down',
      startTime: 0.1,
      endTime: 0.55,
      keyframes: [
        { joint: 'leftForeArm', time: 0.45, rotation: deg(-10, 0, 0) },
        { joint: 'rightForeArm', time: 0.45, rotation: deg(-10, 0, 0) },
        { joint: 'leftArm', time: 0.45, rotation: deg(5, 0, 0) },
        { joint: 'rightArm', time: 0.45, rotation: deg(5, 0, 0) },
      ],
    },
    {
      name: 'Squeeze at Bottom',
      startTime: 0.55,
      endTime: 0.65,
      keyframes: [
        { joint: 'leftForeArm', time: 0.6, rotation: deg(-15, 0, 0) },
        { joint: 'rightForeArm', time: 0.6, rotation: deg(-15, 0, 0) },
      ],
    },
    {
      name: 'Return Up',
      startTime: 0.65,
      endTime: 1.0,
      keyframes: [
        { joint: 'leftForeArm', time: 1.0, rotation: [0, 0, 0] },
        { joint: 'rightForeArm', time: 1.0, rotation: [0, 0, 0] },
        { joint: 'leftArm', time: 1.0, rotation: deg(60, 0, 0) },
        { joint: 'rightArm', time: 1.0, rotation: deg(60, 0, 0) },
      ],
    },
  ],
};

// ============================================
// LAT PULLDOWN ANIMATION
// ============================================
export const LAT_PULLDOWN_ANIMATION: ExerciseAnimation = {
  id: 'lat-pulldown',
  name: 'Lat Pulldown',
  category: 'Back',
  duration: 3,
  primaryMuscles: ['Lats'],
  secondaryMuscles: ['Rhomboids', 'Rear Delts', 'Biceps', 'Lower Traps'],
  equipment: 'Cable Machine (Wide Bar)',
  setupDescription: 'Sit, knees under pads. Wide grip, slight lean back. Chest up, shoulders down.',
  executionDescription: 'Pull bar to upper chest, driving elbows down and back. Squeeze lats. Return with control, full stretch.',
  commonMistakes: [
    'Pulling behind neck',
    'Excessive lean back (turns into row)',
    'Using momentum/body English',
    'Not getting full stretch at top',
    'Shrugging shoulders',
  ],
  cameraAngles: [
    { id: 'side', name: 'Side View', position: [3, 1, 0], target: [0, 1, 0], fov: 45 },
    { id: 'front', name: 'Front View', position: [0, 1, 3], target: [0, 1, 0], fov: 45 },
    { id: 'angle', name: '45° Angle', position: [2, 1.3, 2], target: [0, 1, 0], fov: 40 },
  ],
  phases: [
    {
      name: 'Setup (Arms Extended)',
      startTime: 0,
      endTime: 0.1,
      keyframes: [
        { joint: 'hips', time: 0, rotation: deg(-90, 0, 0), position: [0, 0.1, 0] },
        { joint: 'spine', time: 0, rotation: deg(-15, 0, 0) },
        { joint: 'spine1', time: 0, rotation: deg(-10, 0, 0) },
        { joint: 'leftShoulder', time: 0, rotation: deg(-130, 0, -30) },
        { joint: 'rightShoulder', time: 0, rotation: deg(-130, 0, 30) },
        { joint: 'leftArm', time: 0, rotation: [0, 0, 0] },
        { joint: 'rightArm', time: 0, rotation: [0, 0, 0] },
        { joint: 'leftForeArm', time: 0, rotation: [0, 0, 0] },
        { joint: 'rightForeArm', time: 0, rotation: [0, 0, 0] },
      ],
    },
    {
      name: 'Pull Down',
      startTime: 0.1,
      endTime: 0.55,
      keyframes: [
        { joint: 'leftShoulder', time: 0.45, rotation: deg(-60, 0, -35) },
        { joint: 'rightShoulder', time: 0.45, rotation: deg(-60, 0, 35) },
        { joint: 'leftArm', time: 0.45, rotation: deg(70, 0, 0) },
        { joint: 'rightArm', time: 0.45, rotation: deg(70, 0, 0) },
        { joint: 'leftForeArm', time: 0.45, rotation: [0, 0, 0] },
        { joint: 'rightForeArm', time: 0.45, rotation: [0, 0, 0] },
      ],
    },
    {
      name: 'Squeeze at Chest',
      startTime: 0.55,
      endTime: 0.65,
      keyframes: [
        { joint: 'leftShoulder', time: 0.6, rotation: deg(-50, 0, -40) },
        { joint: 'rightShoulder', time: 0.6, rotation: deg(-50, 0, 40) },
        { joint: 'leftArm', time: 0.6, rotation: deg(80, 0, 0) },
        { joint: 'rightArm', time: 0.6, rotation: deg(80, 0, 0) },
      ],
    },
    {
      name: 'Return Up (Full Stretch)',
      startTime: 0.65,
      endTime: 1.0,
      keyframes: [
        { joint: 'leftShoulder', time: 1.0, rotation: deg(-130, 0, -30) },
        { joint: 'rightShoulder', time: 1.0, rotation: deg(-130, 0, 30) },
        { joint: 'leftArm', time: 1.0, rotation: [0, 0, 0] },
        { joint: 'rightArm', time: 1.0, rotation: [0, 0, 0] },
      ],
    },
  ],
};

// ============================================
// SEATED CABLE ROW ANIMATION
// ============================================
export const SEATED_CABLE_ROW_ANIMATION: ExerciseAnimation = {
  id: 'seated-cable-row',
  name: 'Seated Cable Row',
  category: 'Back',
  duration: 3,
  primaryMuscles: ['Lats', 'Rhomboids', 'Rear Delts'],
  secondaryMuscles: ['Biceps', 'Lower Traps', 'Forearms'],
  equipment: 'Cable Machine (V-bar or Straight Bar)',
  setupDescription: 'Sit, feet on platform, knees slightly bent. Neutral spine, arms extended forward. Chest up.',
  executionDescription: 'Pull handle to lower abdomen, driving elbows back. Squeeze shoulder blades together. Return with full stretch.',
  commonMistakes: [
    'Rounding upper back at stretch',
    'Leaning back excessively (momentum)',
    'Shrugging shoulders',
    'Pulling to chest instead of abdomen',
    'Not getting full protraction at start',
  ],
  cameraAngles: [
    { id: 'side', name: 'Side View', position: [3, 1, 0], target: [0, 1, 0], fov: 45 },
    { id: 'front', name: 'Front View', position: [0, 1, 3], target: [0, 1, 0], fov: 45 },
    { id: 'angle', name: '45° Angle', position: [2, 1.3, 2], target: [0, 1, 0], fov: 40 },
  ],
  phases: [
    {
      name: 'Setup (Full Stretch)',
      startTime: 0,
      endTime: 0.1,
      keyframes: [
        { joint: 'hips', time: 0, rotation: deg(-95, 0, 0), position: [0, 0.1, 0] },
        { joint: 'spine', time: 0, rotation: deg(-5, 0, 0) },
        { joint: 'spine1', time: 0, rotation: deg(5, 0, 0) },
        { joint: 'leftShoulder', time: 0, rotation: deg(-45, 0, -20) },
        { joint: 'rightShoulder', time: 0, rotation: deg(-45, 0, 20) },
        { joint: 'leftArm', time: 0, rotation: deg(80, 0, 0) },
        { joint: 'rightArm', time: 0, rotation: deg(80, 0, 0) },
        { joint: 'leftForeArm', time: 0, rotation: [0, 0, 0] },
        { joint: 'rightForeArm', time: 0, rotation: [0, 0, 0] },
      ],
    },
    {
      name: 'Pull Back',
      startTime: 0.1,
      endTime: 0.55,
      keyframes: [
        { joint: 'spine1', time: 0.45, rotation: deg(-5, 0, 0) },
        { joint: 'leftShoulder', time: 0.45, rotation: deg(-60, 0, -25) },
        { joint: 'rightShoulder', time: 0.45, rotation: deg(-60, 0, 25) },
        { joint: 'leftArm', time: 0.45, rotation: deg(-20, 0, 0) },
        { joint: 'rightArm', time: 0.45, rotation: deg(-20, 0, 0) },
      ],
    },
    {
      name: 'Squeeze (Elbows Back)',
      startTime: 0.55,
      endTime: 0.65,
      keyframes: [
        { joint: 'leftShoulder', time: 0.6, rotation: deg(-70, 0, -30) },
        { joint: 'rightShoulder', time: 0.6, rotation: deg(-70, 0, 30) },
        { joint: 'leftArm', time: 0.6, rotation: deg(-35, 0, 0) },
        { joint: 'rightArm', time: 0.6, rotation: deg(-35, 0, 0) },
      ],
    },
    {
      name: 'Return (Full Protraction)',
      startTime: 0.65,
      endTime: 1.0,
      keyframes: [
        { joint: 'spine1', time: 1.0, rotation: deg(5, 0, 0) },
        { joint: 'leftShoulder', time: 1.0, rotation: deg(-45, 0, -20) },
        { joint: 'rightShoulder', time: 1.0, rotation: deg(-45, 0, 20) },
        { joint: 'leftArm', time: 1.0, rotation: deg(80, 0, 0) },
        { joint: 'rightArm', time: 1.0, rotation: deg(80, 0, 0) },
      ],
    },
  ],
};

// ============================================
// ROMANIAN DEADLIFT ANIMATION
// ============================================
export const ROMANIAN_DEADLIFT_ANIMATION: ExerciseAnimation = {
  id: 'romanian-deadlift',
  name: 'Romanian Deadlift (RDL)',
  category: 'Legs',
  duration: 3.5,
  primaryMuscles: ['Hamstrings', 'Glutes'],
  secondaryMuscles: ['Lower Back', 'Core', 'Forearms', 'Traps'],
  equipment: 'Barbell or Dumbbells',
  setupDescription: 'Stand tall, hip-width stance. Bar at thighs, slight knee bend. Hinge at hips, not knees.',
  executionDescription: 'Push hips back, lower bar along legs until hamstring stretch. Keep back flat. Drive hips forward to stand.',
  commonMistakes: [
    'Bending knees too much (becomes conventional DL)',
    'Rounding lower back',
    'Bar drifting away from legs',
    'Not feeling hamstring stretch',
    'Hyperextending at lockout',
  ],
  cameraAngles: [
    { id: 'side', name: 'Side View (Best)', position: [3, 1, 0], target: [0, 1, 0], fov: 45 },
    { id: 'front', name: 'Front View', position: [0, 1, 3], target: [0, 1, 0], fov: 45 },
    { id: 'angle', name: '45° Angle', position: [2, 1.3, 2], target: [0, 1, 0], fov: 40 },
    { id: 'rear', name: 'Rear View', position: [0, 1, -3], target: [0, 1, 0], fov: 45 },
  ],
  phases: [
    {
      name: 'Setup (Standing Tall)',
      startTime: 0,
      endTime: 0.1,
      keyframes: [
        { joint: 'hips', time: 0, rotation: [0, 0, 0] },
        { joint: 'spine', time: 0, rotation: [0, 0, 0] },
        { joint: 'spine1', time: 0, rotation: [0, 0, 0] },
        { joint: 'leftShoulder', time: 0, rotation: deg(10, 0, -10) },
        { joint: 'rightShoulder', time: 0, rotation: deg(10, 0, 10) },
        { joint: 'leftArm', time: 0, rotation: deg(-10, 0, 15) },
        { joint: 'rightArm', time: 0, rotation: deg(-10, 0, -15) },
        { joint: 'leftUpLeg', time: 0, rotation: deg(-5, 0, 0) },
        { joint: 'rightUpLeg', time: 0, rotation: deg(-5, 0, 0) },
      ],
    },
    {
      name: 'Hinge Down (Eccentric)',
      startTime: 0.1,
      endTime: 0.55,
      keyframes: [
        { joint: 'hips', time: 0.45, rotation: deg(-75, 0, 0), position: [0, 0.85, 0.25] },
        { joint: 'spine', time: 0.45, rotation: deg(10, 0, 0) },
        { joint: 'spine1', time: 0.45, rotation: deg(5, 0, 0) },
        { joint: 'leftUpLeg', time: 0.45, rotation: deg(70, 0, 0) },
        { joint: 'rightUpLeg', time: 0.45, rotation: deg(70, 0, 0) },
        { joint: 'leftLeg', time: 0.45, rotation: deg(-10, 0, 0) },
        { joint: 'rightLeg', time: 0.45, rotation: deg(-10, 0, 0) },
      ],
    },
    {
      name: 'Bottom (Max Stretch)',
      startTime: 0.55,
      endTime: 0.65,
      keyframes: [
        { joint: 'hips', time: 0.6, rotation: deg(-85, 0, 0), position: [0, 0.8, 0.3] },
        { joint: 'leftUpLeg', time: 0.6, rotation: deg(80, 0, 0) },
        { joint: 'rightUpLeg', time: 0.6, rotation: deg(80, 0, 0) },
      ],
    },
    {
      name: 'Drive Hips Forward (Concentric)',
      startTime: 0.65,
      endTime: 0.9,
      keyframes: [
        { joint: 'hips', time: 0.85, rotation: deg(-15, 0, 0), position: [0, 0.9, 0.05] },
        { joint: 'spine', time: 0.85, rotation: deg(2, 0, 0) },
        { joint: 'leftUpLeg', time: 0.85, rotation: deg(15, 0, 0) },
        { joint: 'rightUpLeg', time: 0.85, rotation: deg(15, 0, 0) },
        { joint: 'leftLeg', time: 0.85, rotation: [0, 0, 0] },
        { joint: 'rightLeg', time: 0.85, rotation: [0, 0, 0] },
      ],
    },
    {
      name: 'Lockout (Squeeze Glutes)',
      startTime: 0.9,
      endTime: 1.0,
      keyframes: [
        { joint: 'hips', time: 1.0, rotation: [0, 0, 0], position: [0, 0.95, 0] },
        { joint: 'spine', time: 1.0, rotation: [0, 0, 0] },
        { joint: 'spine1', time: 1.0, rotation: [0, 0, 0] },
        { joint: 'leftUpLeg', time: 1.0, rotation: [0, 0, 0] },
        { joint: 'rightUpLeg', time: 1.0, rotation: [0, 0, 0] },
        { joint: 'leftLeg', time: 1.0, rotation: [0, 0, 0] },
        { joint: 'rightLeg', time: 1.0, rotation: [0, 0, 0] },
      ],
    },
  ],
};

// ============================================
// LUNGES ANIMATION
// ============================================
export const LUNGES_ANIMATION: ExerciseAnimation = {
  id: 'lunges',
  name: 'Walking Lunges',
  category: 'Legs',
  duration: 4,
  primaryMuscles: ['Quads', 'Glutes'],
  secondaryMuscles: ['Hamstrings', 'Core', 'Calves'],
  equipment: 'Bodyweight or Dumbbells',
  setupDescription: 'Stand tall, feet hip-width. Step forward with one leg. Lower until both knees ~90°.',
  executionDescription: 'Step forward, lower back knee toward floor. Front knee tracks toes. Push through front heel to step forward.',
  commonMistakes: [
    'Front knee caving inward',
    'Front knee past toes excessively',
    'Torso leaning too far forward',
    'Short steps (less glute activation)',
    'Back knee slamming floor',
  ],
  cameraAngles: [
    { id: 'side', name: 'Side View', position: [4, 1, 0], target: [0, 1, 0], fov: 45 },
    { id: 'front', name: 'Front View', position: [0, 1, 4], target: [0, 1, 0], fov: 45 },
    { id: 'angle', name: '45° Angle', position: [3, 1.5, 3], target: [0, 1, 0], fov: 40 },
  ],
  phases: [
    {
      name: 'Start Position',
      startTime: 0,
      endTime: 0.1,
      keyframes: [
        { joint: 'hips', time: 0, rotation: [0, 0, 0] },
        { joint: 'leftUpLeg', time: 0, rotation: [0, 0, 0] },
        { joint: 'rightUpLeg', time: 0, rotation: [0, 0, 0] },
        { joint: 'leftLeg', time: 0, rotation: [0, 0, 0] },
        { joint: 'rightLeg', time: 0, rotation: [0, 0, 0] },
      ],
    },
    {
      name: 'Step Forward & Lower',
      startTime: 0.1,
      endTime: 0.4,
      keyframes: [
        { joint: 'hips', time: 0.3, rotation: deg(-10, 0, 0), position: [0.5, 0.8, 0] },
        { joint: 'leftUpLeg', time: 0.3, rotation: deg(75, 0, 0) },
        { joint: 'leftLeg', time: 0.3, rotation: deg(-75, 0, 0) },
        { joint: 'rightUpLeg', time: 0.3, rotation: deg(-25, 0, 0) },
        { joint: 'rightLeg', time: 0.3, rotation: deg(10, 0, 0) },
      ],
    },
    {
      name: 'Bottom of Lunge',
      startTime: 0.4,
      endTime: 0.5,
      keyframes: [
        { joint: 'leftUpLeg', time: 0.45, rotation: deg(85, 0, 0) },
        { joint: 'leftLeg', time: 0.45, rotation: deg(-85, 0, 0) },
        { joint: 'rightUpLeg', time: 0.45, rotation: deg(-30, 0, 0) },
      ],
    },
    {
      name: 'Push Up & Step Through',
      startTime: 0.5,
      endTime: 0.85,
      keyframes: [
        { joint: 'hips', time: 0.75, rotation: deg(-10, 0, 0), position: [0, 0.8, 0] },
        { joint: 'leftUpLeg', time: 0.75, rotation: deg(-30, 0, 0) },
        { joint: 'leftLeg', time: 0.75, rotation: deg(10, 0, 0) },
        { joint: 'rightUpLeg', time: 0.75, rotation: deg(75, 0, 0) },
        { joint: 'rightLeg', time: 0.75, rotation: deg(-75, 0, 0) },
      ],
    },
    {
      name: 'Alternate Leg',
      startTime: 0.85,
      endTime: 1.0,
      keyframes: [
        { joint: 'hips', time: 1.0, rotation: [0, 0, 0], position: [0, 0.95, 0] },
        { joint: 'leftUpLeg', time: 1.0, rotation: [0, 0, 0] },
        { joint: 'rightUpLeg', time: 1.0, rotation: [0, 0, 0] },
        { joint: 'leftLeg', time: 1.0, rotation: [0, 0, 0] },
        { joint: 'rightLeg', time: 1.0, rotation: [0, 0, 0] },
      ],
    },
  ],
};

// ============================================
// LEG PRESS ANIMATION
// ============================================
export const LEG_PRESS_ANIMATION: ExerciseAnimation = {
  id: 'leg-press',
  name: 'Leg Press',
  category: 'Legs',
  duration: 3.5,
  primaryMuscles: ['Quads', 'Glutes'],
  secondaryMuscles: ['Hamstrings', 'Calves'],
  equipment: 'Leg Press Machine',
  setupDescription: 'Sit, back flat against pad. Feet shoulder-width on platform, toes slightly out. Knees track toes.',
  executionDescription: 'Lower platform until knees ~90° or slightly past. Don\'t round lower back. Press through heels/midfoot.',
  commonMistakes: [
    'Lower back rounding off pad',
    'Knees caving inward',
    'Locking out knees at top',
    'Too shallow depth',
    'Placing feet too low (knee stress)',
  ],
  cameraAngles: [
    { id: 'side', name: 'Side View', position: [3, 0.5, 0], target: [0, 0.5, 0], fov: 40 },
    { id: 'front', name: 'Front View', position: [0, 0.5, 3], target: [0, 0.5, 0], fov: 40 },
    { id: 'angle', name: '45° Angle', position: [2, 1, 2], target: [0, 0.5, 0], fov: 35 },
  ],
  phases: [
    {
      name: 'Setup (Top)',
      startTime: 0,
      endTime: 0.15,
      keyframes: [
        { joint: 'hips', time: 0, rotation: deg(-90, 0, 0), position: [0, 0.1, 0] },
        { joint: 'spine', time: 0, rotation: deg(-5, 0, 0) },
        { joint: 'leftUpLeg', time: 0, rotation: deg(20, 0, 0) },
        { joint: 'rightUpLeg', time: 0, rotation: deg(20, 0, 0) },
        { joint: 'leftLeg', time: 0, rotation: deg(-20, 0, 0) },
        { joint: 'rightLeg', time: 0, rotation: deg(-20, 0, 0) },
      ],
    },
    {
      name: 'Lower Platform',
      startTime: 0.15,
      endTime: 0.5,
      keyframes: [
        { joint: 'leftUpLeg', time: 0.4, rotation: deg(70, 0, 0) },
        { joint: 'rightUpLeg', time: 0.4, rotation: deg(70, 0, 0) },
        { joint: 'leftLeg', time: 0.4, rotation: deg(-70, 0, 0) },
        { joint: 'rightLeg', time: 0.4, rotation: deg(-70, 0, 0) },
      ],
    },
    {
      name: 'Bottom (90°+)',
      startTime: 0.5,
      endTime: 0.55,
      keyframes: [
        { joint: 'leftUpLeg', time: 0.52, rotation: deg(85, 0, 0) },
        { joint: 'rightUpLeg', time: 0.52, rotation: deg(85, 0, 0) },
        { joint: 'leftLeg', time: 0.52, rotation: deg(-85, 0, 0) },
        { joint: 'rightLeg', time: 0.52, rotation: deg(-85, 0, 0) },
      ],
    },
    {
      name: 'Press Up',
      startTime: 0.55,
      endTime: 0.85,
      keyframes: [
        { joint: 'leftUpLeg', time: 0.8, rotation: deg(25, 0, 0) },
        { joint: 'rightUpLeg', time: 0.8, rotation: deg(25, 0, 0) },
        { joint: 'leftLeg', time: 0.8, rotation: deg(-25, 0, 0) },
        { joint: 'rightLeg', time: 0.8, rotation: deg(-25, 0, 0) },
      ],
    },
    {
      name: 'Near Lockout (Soft Knees)',
      startTime: 0.85,
      endTime: 1.0,
      keyframes: [
        { joint: 'leftUpLeg', time: 1.0, rotation: deg(20, 0, 0) },
        { joint: 'rightUpLeg', time: 1.0, rotation: deg(20, 0, 0) },
        { joint: 'leftLeg', time: 1.0, rotation: deg(-20, 0, 0) },
        { joint: 'rightLeg', time: 1.0, rotation: deg(-20, 0, 0) },
      ],
    },
  ],
};

// Barbell curl reuses the curl cues; its motion (with a barbell prop) is
// defined in exerciseMotion.ts.
export const BARBELL_CURL_ANIMATION: ExerciseAnimation = {
  ...BICEPS_CURL_ANIMATION,
  id: 'barbell-curl',
  name: 'Barbell Curl',
  equipment: 'Barbell or EZ Bar',
};

// ============================================
// EXERCISE ANIMATION REGISTRY
// NOTE: the joint keyframes in the definitions above are legacy data. Playback
// is driven by the key poses in `exerciseMotion.ts`; the metadata here
// (cues, muscles, mistakes, duration) is still used.
// ============================================
export const EXERCISE_ANIMATIONS: Record<string, ExerciseAnimation> = {
  'barbell-curl': BARBELL_CURL_ANIMATION,
  'squat': SQUAT_ANIMATION,
  'bench-press': BENCH_PRESS_ANIMATION,
  'dumbbell-bench-press': DUMBBELL_BENCH_PRESS_ANIMATION,
  'incline-dumbbell-press': INCLINE_DUMBBELL_PRESS_ANIMATION,
  'shoulder-press': SHOULDER_PRESS_ANIMATION,
  'lateral-raise': LATERAL_RAISE_ANIMATION,
  'biceps-curl': BICEPS_CURL_ANIMATION,
  'hammer-curl': HAMMER_CURL_ANIMATION,
  'triceps-pushdown': TRICEPS_PUSHDOWN_ANIMATION,
  'lat-pulldown': LAT_PULLDOWN_ANIMATION,
  'seated-cable-row': SEATED_CABLE_ROW_ANIMATION,
  'romanian-deadlift': ROMANIAN_DEADLIFT_ANIMATION,
  'lunges': LUNGES_ANIMATION,
  'leg-press': LEG_PRESS_ANIMATION,
};

// Helper to get animation by exercise name (fuzzy match)
export function getExerciseAnimation(exerciseName: string): ExerciseAnimation | null {
  const normalized = exerciseName
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  // Direct match (also tolerate plurals: "Lateral Raises", "Hammer Curls")
  const singular = normalized.replace(/s$/, '');
  if (EXERCISE_ANIMATIONS[normalized]) return EXERCISE_ANIMATIONS[normalized];
  if (EXERCISE_ANIMATIONS[singular]) return EXERCISE_ANIMATIONS[singular];

  // Fuzzy matches
  const aliases: Record<string, string> = {
    'squat': 'squat',
    'back-squat': 'squat',
    'barbell-squat': 'squat',
    'bench': 'bench-press',
    'bench-press': 'bench-press',
    'barbell-bench': 'bench-press',
    'db-bench': 'dumbbell-bench-press',
    'dumbbell-bench': 'dumbbell-bench-press',
    'incline-bench': 'incline-dumbbell-press',
    'incline-db': 'incline-dumbbell-press',
    'incline-dumbbell': 'incline-dumbbell-press',
    'ohp': 'shoulder-press',
    'overhead-press': 'shoulder-press',
    'military-press': 'shoulder-press',
    'shoulder-press': 'shoulder-press',
    'lat-raise': 'lateral-raise',
    'side-raise': 'lateral-raise',
    'dumbbell-lateral-raise': 'lateral-raise',
    'curl': 'biceps-curl',
    'bicep-curl': 'biceps-curl',
    'db-curl': 'biceps-curl',
    'hammer-curl': 'hammer-curl',
    'hammer': 'hammer-curl',
    'pushdown': 'triceps-pushdown',
    'tricep-pushdown': 'triceps-pushdown',
    'triceps-pushdown': 'triceps-pushdown',
    'lat-pulldown': 'lat-pulldown',
    'pulldown': 'lat-pulldown',
    'cable-row': 'seated-cable-row',
    'seated-row': 'seated-cable-row',
    'rdl': 'romanian-deadlift',
    'romanian-dl': 'romanian-deadlift',
    'romanian-deadlift': 'romanian-deadlift',
    'lunge': 'lunges',
    'walking-lunge': 'lunges',
    'leg-press': 'leg-press',
    'dumbbell-bench-press': 'dumbbell-bench-press',
    'db-bench-press': 'dumbbell-bench-press',
    'flat-dumbbell-press': 'dumbbell-bench-press',
    'barbell-bench-press': 'bench-press',
    'barbell-back-squat': 'squat',
    'barbell-overhead-press': 'shoulder-press',
    'lateral-raise': 'lateral-raise',
    'dumbbell-curl': 'biceps-curl',
    'biceps-curl': 'biceps-curl',
    'barbell-curl': 'barbell-curl',
    'ez-bar-curl': 'barbell-curl',
    'tricep-pushdowns': 'triceps-pushdown',
    'cable-triceps-pushdown': 'triceps-pushdown',
    'walking-lunges': 'lunges',
    'dumbbell-lunge': 'lunges',
    'seated-cable-row': 'seated-cable-row',
    'dumbbell-lateral-raises': 'lateral-raise',
  };

  const key = aliases[normalized] ?? aliases[singular];
  return key ? EXERCISE_ANIMATIONS[key] : null;
}

// Get all available exercise animations
export function getAllExerciseAnimations(): ExerciseAnimation[] {
  return Object.values(EXERCISE_ANIMATIONS);
}

// Get animations by category
export function getAnimationsByCategory(category: string): ExerciseAnimation[] {
  return Object.values(EXERCISE_ANIMATIONS).filter(a => a.category === category);
}

// Muscle group definitions for highlighting
export const MUSCLE_GROUPS = {
  chest: {
    name: 'Chest',
    color: '#ef4444',
    bones: ['spine1', 'spine2', 'leftShoulder', 'rightShoulder'],
  },
  upperChest: {
    name: 'Upper Chest',
    color: '#f97316',
    bones: ['spine2', 'neck', 'leftShoulder', 'rightShoulder'],
  },
  frontDelts: {
    name: 'Front Delts',
    color: '#fb923c',
    bones: ['leftShoulder', 'rightShoulder'],
  },
  sideDelts: {
    name: 'Side Delts',
    color: '#fbbf24',
    bones: ['leftShoulder', 'rightShoulder'],
  },
  rearDelts: {
    name: 'Rear Delts',
    color: '#fde047',
    bones: ['leftShoulder', 'rightShoulder', 'spine1'],
  },
  triceps: {
    name: 'Triceps',
    color: '#84cc16',
    bones: ['leftArm', 'rightArm', 'leftForeArm', 'rightForeArm'],
  },
  biceps: {
    name: 'Biceps',
    color: '#22c55e',
    bones: ['leftForeArm', 'rightForeArm'],
  },
  forearms: {
    name: 'Forearms',
    color: '#10b981',
    bones: ['leftForeArm', 'rightForeArm', 'leftHand', 'rightHand'],
  },
  lats: {
    name: 'Lats',
    color: '#06b6d4',
    bones: ['spine', 'spine1', 'leftShoulder', 'rightShoulder', 'leftArm', 'rightArm'],
  },
  rhomboids: {
    name: 'Rhomboids',
    color: '#0891b2',
    bones: ['spine1', 'spine2'],
  },
  traps: {
    name: 'Traps',
    color: '#0e7490',
    bones: ['neck', 'spine2'],
  },
  quads: {
    name: 'Quads',
    color: '#3b82f6',
    bones: ['leftUpLeg', 'rightUpLeg'],
  },
  hamstrings: {
    name: 'Hamstrings',
    color: '#6366f1',
    bones: ['leftUpLeg', 'rightUpLeg', 'leftLeg', 'rightLeg'],
  },
  glutes: {
    name: 'Glutes',
    color: '#8b5cf6',
    bones: ['hips', 'leftUpLeg', 'rightUpLeg'],
  },
  calves: {
    name: 'Calves',
    color: '#a855f7',
    bones: ['leftLeg', 'rightLeg', 'leftFoot', 'rightFoot'],
  },
  core: {
    name: 'Core',
    color: '#ec4899',
    bones: ['hips', 'spine', 'spine1'],
  },
  lowerBack: {
    name: 'Lower Back',
    color: '#f43f5e',
    bones: ['hips', 'spine'],
  },
} as const;

export type MuscleGroup = keyof typeof MUSCLE_GROUPS;