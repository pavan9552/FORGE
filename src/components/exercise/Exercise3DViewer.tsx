'use client';

import { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { Canvas, useFrame, useThree, extend } from '@react-three/fiber';
import {
  OrbitControls,
  Environment,
  ContactShadows,
  useGLTF,
} from '@react-three/drei';
import * as THREE from 'three';
import { cn } from '@/lib/utils';
import {
  ExerciseAnimation,
  getExerciseAnimation,
  MUSCLE_GROUPS,
  MuscleGroup,
} from '@/lib/animations/exerciseAnimations';

// Extend Three.js types for React Three Fiber
extend(THREE.Skeleton);
extend(THREE.Bone);
extend(THREE.SkinnedMesh);

// Add clamp to THREE.MathUtils if missing
if (!THREE.MathUtils.clamp) {
  THREE.MathUtils.clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
}

// Procedural human model creation
function createHumanGeometry() {
  const group = new THREE.Group();

  // Materials
  const skinMaterial = new THREE.MeshStandardMaterial({
    color: 0xf5d0c0,
    roughness: 0.7,
    metalness: 0.1,
    transparent: true,
    opacity: 0.95,
  });

  const muscleMaterial = new THREE.MeshStandardMaterial({
    color: 0xff6b6b,
    roughness: 0.6,
    metalness: 0.1,
    transparent: true,
    opacity: 0.3,
  });

  const boneMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.9,
    metalness: 0.0,
    transparent: true,
    opacity: 0.15,
  });

  // Create capsule geometry (cylinder + spheres) for body parts
  function createCapsule(radiusTop: number, radiusBottom: number, height: number, radialSegments = 8) {
    const geometry = new THREE.CapsuleGeometry(radiusTop, height, radialSegments, 1);
    return geometry;
  }

  // Body parts with relative sizes
  const parts = [
    // Head
    { name: 'head', radius: 0.12, height: 0.16, position: [0, 1.78, 0], material: skinMaterial },
    // Neck
    { name: 'neck', radius: 0.05, height: 0.1, position: [0, 1.62, 0], material: skinMaterial },
    // Torso
    { name: 'torso', radiusTop: 0.18, radiusBottom: 0.14, height: 0.35, position: [0, 1.3, 0], material: skinMaterial },
    { name: 'abdomen', radiusTop: 0.14, radiusBottom: 0.12, height: 0.2, position: [0, 1.0, 0], material: skinMaterial },
    { name: 'hips', radiusTop: 0.16, radiusBottom: 0.18, height: 0.15, position: [0, 0.85, 0], material: skinMaterial },
    // Left arm
    { name: 'leftUpperArm', radius: 0.05, height: 0.28, position: [-0.25, 1.35, 0], rotation: [0, 0, Math.PI / 2], material: skinMaterial },
    { name: 'leftForeArm', radius: 0.045, height: 0.25, position: [-0.5, 1.2, 0], rotation: [0, 0, Math.PI / 2], material: skinMaterial },
    { name: 'leftHand', radius: 0.04, height: 0.08, position: [-0.7, 1.1, 0], rotation: [0, 0, Math.PI / 2], material: skinMaterial },
    // Right arm
    { name: 'rightUpperArm', radius: 0.05, height: 0.28, position: [0.25, 1.35, 0], rotation: [0, 0, -Math.PI / 2], material: skinMaterial },
    { name: 'rightForeArm', radius: 0.045, height: 0.25, position: [0.5, 1.2, 0], rotation: [0, 0, -Math.PI / 2], material: skinMaterial },
    { name: 'rightHand', radius: 0.04, height: 0.08, position: [0.7, 1.1, 0], rotation: [0, 0, -Math.PI / 2], material: skinMaterial },
    // Left leg
    { name: 'leftThigh', radiusTop: 0.09, radiusBottom: 0.07, height: 0.4, position: [-0.08, 0.55, 0], material: skinMaterial },
    { name: 'leftShin', radiusTop: 0.07, radiusBottom: 0.05, height: 0.4, position: [-0.08, 0.15, 0], material: skinMaterial },
    { name: 'leftFoot', radius: 0.05, height: 0.08, position: [-0.08, -0.1, 0.08], rotation: [-Math.PI / 2, 0, 0], material: skinMaterial },
    // Right leg
    { name: 'rightThigh', radiusTop: 0.09, radiusBottom: 0.07, height: 0.4, position: [0.08, 0.55, 0], material: skinMaterial },
    { name: 'rightShin', radiusTop: 0.07, radiusBottom: 0.05, height: 0.4, position: [0.08, 0.15, 0], material: skinMaterial },
    { name: 'rightFoot', radius: 0.05, height: 0.08, position: [0.08, -0.1, 0.08], rotation: [-Math.PI / 2, 0, 0], material: skinMaterial },
  ];

  parts.forEach((part) => {
    let geometry: THREE.BufferGeometry;
    if ('radiusTop' in part) {
      geometry = new THREE.CylinderGeometry(part.radiusTop, part.radiusBottom, part.height, 8);
    } else {
      geometry = createCapsule(part.radius, part.radius, part.height);
    }

    const mesh = new THREE.Mesh(geometry, part.material);
    mesh.position.set(part.position[0], part.position[1], part.position[2]);
    if (part.rotation) {
      mesh.rotation.set(part.rotation[0], part.rotation[1], part.rotation[2]);
    }
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.partName = part.name;
    group.add(mesh);
  });

  return group;
}

// Skeletal rig for animation
function createSkeleton() {
  const bones: THREE.Bone[] = [];
  const boneMap = new Map<string, THREE.Bone>();

  function createBone(name: string, parent: THREE.Bone | null, position: THREE.Vector3) {
    const bone = new THREE.Bone();
    bone.name = name;
    bone.position.copy(position);
    if (parent) {
      parent.add(bone);
    }
    bones.push(bone);
    boneMap.set(name, bone);
    return bone;
  }

  // Create bone hierarchy matching SKELETON_JOINTS
  const hips = createBone('hips', null, new THREE.Vector3(0, 0.95, 0));
  const spine = createBone('spine', hips, new THREE.Vector3(0, 0.12, 0));
  const spine1 = createBone('spine1', spine, new THREE.Vector3(0, 0.12, 0));
  const spine2 = createBone('spine2', spine1, new THREE.Vector3(0, 0.12, 0));
  const neck = createBone('neck', spine2, new THREE.Vector3(0, 0.1, 0));
  createBone('head', neck, new THREE.Vector3(0, 0.08, 0));

  const leftShoulder = createBone('leftShoulder', spine1, new THREE.Vector3(-0.12, 0.08, 0));
  const leftArm = createBone('leftArm', leftShoulder, new THREE.Vector3(-0.28, 0, 0));
  const leftForeArm = createBone('leftForeArm', leftArm, new THREE.Vector3(-0.28, 0, 0));
  createBone('leftHand', leftForeArm, new THREE.Vector3(-0.2, 0, 0));

  const rightShoulder = createBone('rightShoulder', spine1, new THREE.Vector3(0.12, 0.08, 0));
  const rightArm = createBone('rightArm', rightShoulder, new THREE.Vector3(0.28, 0, 0));
  const rightForeArm = createBone('rightForeArm', rightArm, new THREE.Vector3(0.28, 0, 0));
  createBone('rightHand', rightForeArm, new THREE.Vector3(0.2, 0, 0));

  const leftUpLeg = createBone('leftUpLeg', hips, new THREE.Vector3(-0.08, -0.05, 0));
  const leftLeg = createBone('leftLeg', leftUpLeg, new THREE.Vector3(0, -0.4, 0));
  createBone('leftFoot', leftLeg, new THREE.Vector3(0, -0.4, 0.05));

  const rightUpLeg = createBone('rightUpLeg', hips, new THREE.Vector3(0.08, -0.05, 0));
  const rightLeg = createBone('rightLeg', rightUpLeg, new THREE.Vector3(0, -0.4, 0));
  createBone('rightFoot', rightLeg, new THREE.Vector3(0, -0.4, 0.05));

  // Update matrices
  bones.forEach(bone => bone.updateMatrixWorld(true));

  return { bones, boneMap, root: hips };
}

// Bind procedural mesh to skeleton
function bindMeshToSkeleton(mesh: THREE.Group, boneMap: Map<string, THREE.Bone>) {
  const skeleton = new THREE.Skeleton(Array.from(boneMap.values()));

  mesh.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      const partName = child.userData.partName;
      if (!partName) return;

      // Map mesh parts to bones
      const boneMapping: Record<string, string> = {
        head: 'head',
        neck: 'neck',
        torso: 'spine2',
        abdomen: 'spine1',
        hips: 'hips',
        leftUpperArm: 'leftArm',
        leftForeArm: 'leftForeArm',
        leftHand: 'leftHand',
        rightUpperArm: 'rightArm',
        rightForeArm: 'rightForeArm',
        rightHand: 'rightHand',
        leftThigh: 'leftUpLeg',
        leftShin: 'leftLeg',
        leftFoot: 'leftFoot',
        rightThigh: 'rightUpLeg',
        rightShin: 'rightLeg',
        rightFoot: 'rightFoot',
      };

      const boneName = boneMapping[partName];
      if (boneName && boneMap.has(boneName)) {
        const skinnedMesh = new THREE.SkinnedMesh(
          child.geometry,
          child.material
        );
        skinnedMesh.bind(skeleton, child.matrixWorld);
        skinnedMesh.name = partName;
        skinnedMesh.castShadow = true;
        skinnedMesh.receiveShadow = true;

        child.parent?.remove(child);
        child.parent?.add(skinnedMesh);
      }
    }
  });
}

// Animation controller component
function AnimationController({
  animation,
  progress,
  isPlaying,
  speed,
  highlightedMuscles,
  onFrameUpdate,
}: {
  animation: ExerciseAnimation;
  progress: number;
  isPlaying: boolean;
  speed: number;
  highlightedMuscles: MuscleGroup[];
  onFrameUpdate: (progress: number) => void;
}) {
  const { scene } = useThree();
  const skeletonRef = useRef<THREE.Skeleton | null>(null);
  const boneMapRef = useRef<Map<string, THREE.Bone>>(new Map());
  const muscleMeshesRef = useRef<Map<string, THREE.Mesh>>(new Map());
  const previousProgress = useRef(progress);

  // Initialize skeleton and muscle highlighting
  useEffect(() => {
    scene.traverse((obj) => {
      if (obj instanceof THREE.SkinnedMesh && obj.skeleton) {
        skeletonRef.current = obj.skeleton;
        obj.skeleton.bones.forEach(bone => {
          boneMapRef.current.set(bone.name, bone);
        });
      }
      if (obj instanceof THREE.Mesh && obj.name && MUSCLE_GROUPS[obj.name as MuscleGroup]) {
        muscleMeshesRef.current.set(obj.name, obj);
      }
    });
  }, [scene]);

  // Animation loop
  useFrame((state, delta) => {
    if (!isPlaying || !animation || !skeletonRef.current) return;

    const newProgress = progress + (delta * speed) / animation.duration;
    const loopedProgress = newProgress % 1.0;

    // Detect loop completion
    if (loopedProgress < previousProgress.current) {
      onFrameUpdate(0);
    } else {
      onFrameUpdate(loopedProgress);
    }
    previousProgress.current = loopedProgress;
  });

  // Apply keyframes based on progress
  useFrame(() => {
    if (!animation || !skeletonRef.current || !boneMapRef.current) return;

    // Find current phase
    const phase = animation.phases.find(
      p => progress >= p.startTime && progress <= p.endTime
    );
    if (!phase) return;

    // Calculate phase progress
    const phaseProgress = (progress - phase.startTime) / (phase.endTime - phase.startTime);
    const clampedProgress = THREE.MathUtils.clamp(phaseProgress, 0, 1);

    // Interpolate keyframes
    phase.keyframes.forEach((kf) => {
      const bone = boneMapRef.current.get(kf.joint);
      if (!bone) return;

      // Find surrounding keyframes for interpolation
      const prevKF = phase.keyframes
        .filter(k => k.joint === kf.joint && k.time <= clampedProgress)
        .sort((a, b) => b.time - a.time)[0];
      const nextKF = phase.keyframes
        .filter(k => k.joint === kf.joint && k.time >= clampedProgress)
        .sort((a, b) => a.time - b.time)[0];

      if (prevKF && nextKF && prevKF !== nextKF) {
        const t = (clampedProgress - prevKF.time) / (nextKF.time - prevKF.time);
        // Manual Euler lerp since THREE.Euler doesn't have lerp
        const lerpedRotation = new THREE.Euler(
          prevKF.rotation[0] + (nextKF.rotation[0] - prevKF.rotation[0]) * t,
          prevKF.rotation[1] + (nextKF.rotation[1] - prevKF.rotation[1]) * t,
          prevKF.rotation[2] + (nextKF.rotation[2] - prevKF.rotation[2]) * t
        );
        bone.rotation.copy(lerpedRotation);
      } else if (prevKF) {
        bone.rotation.set(prevKF.rotation[0], prevKF.rotation[1], prevKF.rotation[2]);
      }

      if (kf.position) {
        bone.position.lerp(new THREE.Vector3(kf.position[0], kf.position[1], kf.position[2]), clampedProgress);
      }
    });

    skeletonRef.current.update();
  });

  // Muscle highlighting
  useEffect(() => {
    muscleMeshesRef.current.forEach((mesh, name) => {
      const isHighlighted = highlightedMuscles.includes(name as MuscleGroup);
      if (mesh.material instanceof THREE.MeshStandardMaterial) {
        const muscleInfo = MUSCLE_GROUPS[name as MuscleGroup];
        if (isHighlighted) {
          mesh.material.emissive = new THREE.Color(muscleInfo.color);
          mesh.material.emissiveIntensity = 0.6;
          mesh.material.opacity = 0.8;
          mesh.material.transparent = true;
        } else {
          mesh.material.emissive = new THREE.Color(0x000000);
          mesh.material.emissiveIntensity = 0;
          mesh.material.opacity = 0.3;
        }
        mesh.material.needsUpdate = true;
      }
    });
  }, [highlightedMuscles]);

  return null;
}

// Camera controller with preset angles
function CameraUpdater({
  cameraAngles,
  activeAngleId,
}: {
  cameraAngles: ExerciseAnimation['cameraAngles'];
  activeAngleId: string;
}) {
  const { camera, controls } = useThree();
  const activeAngle = cameraAngles.find(a => a.id === activeAngleId) || cameraAngles[0];

  useFrame(() => {
    // Smooth camera transition
    const targetPos = new THREE.Vector3(activeAngle.position[0], activeAngle.position[1], activeAngle.position[2]);
    const targetTarget = new THREE.Vector3(activeAngle.target[0], activeAngle.target[1], activeAngle.target[2]);

    camera.position.lerp(targetPos, 0.05);
    if (controls && 'target' in controls) {
      (controls as unknown as { target: THREE.Vector3 }).target.lerp(targetTarget, 0.05);
    }
    if ('fov' in camera) {
      (camera as THREE.PerspectiveCamera).fov = THREE.MathUtils.lerp((camera as THREE.PerspectiveCamera).fov, activeAngle.fov, 0.05);
      (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
    }
  });

  return null;
}

function CameraUI({
  cameraAngles,
  activeAngleId,
  onAngleChange,
}: {
  cameraAngles: ExerciseAnimation['cameraAngles'];
  activeAngleId: string;
  onAngleChange: (id: string) => void;
}) {
  return (
    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-10">
      {cameraAngles.map((angle) => (
        <button
          key={angle.id}
          onClick={() => onAngleChange(angle.id)}
          className={cn(
            'px-3 py-1.5 rounded-full text-sm font-medium transition-all',
            activeAngleId === angle.id
              ? 'bg-accent-green text-text-inverse shadow-lg'
              : 'bg-slate-900/80 text-slate-300 hover:bg-slate-800 backdrop-blur-sm'
          )}
        >
          {angle.name}
        </button>
      ))}
    </div>
  );
}

// Playback controls
function PlaybackControls({
  progress,
  isPlaying,
  speed,
  duration,
  onPlayPause,
  onSpeedChange,
  onProgressChange,
  onRestart,
  onFrameStep,
}: {
  progress: number;
  isPlaying: boolean;
  speed: number;
  duration: number;
  onPlayPause: () => void;
  onSpeedChange: (speed: number) => void;
  onProgressChange: (progress: number) => void;
  onRestart: () => void;
  onFrameStep: (direction: 'forward' | 'backward') => void;
}) {
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const currentTime = progress * duration;

  return (
    <div className="absolute bottom-16 left-1/2 -translate-x-1/2 flex flex-col items-center gap-3 z-10 w-full max-w-2xl px-4">
      {/* Timeline */}
      <div className="w-full flex items-center gap-3">
        <span className="text-xs text-slate-400 w-12 text-right">{formatTime(currentTime)}</span>
        <input
          type="range"
          min="0"
          max="1"
          step="0.001"
          value={progress}
          onChange={(e) => onProgressChange(parseFloat(e.target.value))}
          onMouseDown={() => onPlayPause()} // Pause on scrub
          className="flex-1 h-2 appearance-none bg-slate-800 rounded-full cursor-pointer accent-accent-green"
        />
        <span className="text-xs text-slate-400 w-12">{formatTime(duration)}</span>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-2">
        <button
          onClick={onRestart}
          className="p-2 rounded-lg bg-slate-800/80 text-slate-300 hover:bg-slate-700 hover:text-white backdrop-blur-sm transition-colors"
          title="Restart"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </button>

        <button
          onClick={() => onFrameStep('backward')}
          className="p-2 rounded-lg bg-slate-800/80 text-slate-300 hover:bg-slate-700 hover:text-white backdrop-blur-sm transition-colors"
          title="Frame Back"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
          </svg>
        </button>

        <button
          onClick={onPlayPause}
          className="p-3 rounded-xl bg-accent-green text-text-inverse hover:opacity-90 transition-opacity"
          aria-label={isPlaying ? 'Pause' : 'Play'}
        >
          {isPlaying ? (
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
              <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
            </svg>
          ) : (
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
          )}
        </button>

        <button
          onClick={() => onFrameStep('forward')}
          className="p-2 rounded-lg bg-slate-800/80 text-slate-300 hover:bg-slate-700 hover:text-white backdrop-blur-sm transition-colors"
          title="Frame Forward"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
          </svg>
        </button>

        {/* Speed control */}
        <div className="flex items-center gap-1 ml-2 px-2 py-1 bg-slate-800/80 rounded-lg backdrop-blur-sm">
          <span className="text-xs text-slate-400">Speed:</span>
          <select
            value={speed}
            onChange={(e) => onSpeedChange(parseFloat(e.target.value))}
            className="bg-transparent border-none text-white text-sm focus:outline-none cursor-pointer"
          >
            <option value={0.25}>0.25x</option>
            <option value={0.5}>0.5x</option>
            <option value={0.75}>0.75x</option>
            <option value={1}>1x</option>
            <option value={1.25}>1.25x</option>
            <option value={1.5}>1.5x</option>
            <option value={2}>2x</option>
          </select>
        </div>
      </div>
    </div>
  );
}

// Muscle highlighting panel
function MuscleHighlightPanel({
  animation,
  highlightedMuscles,
  onToggleMuscle,
}: {
  animation: ExerciseAnimation;
  highlightedMuscles: MuscleGroup[];
  onToggleMuscle: (muscle: MuscleGroup) => void;
}) {
  // Map exercise muscle names to MUSCLE_GROUPS keys
  const muscleMap: Record<string, MuscleGroup> = {
    'chest': 'chest',
    'upperchest': 'upperChest',
    'frontdelts': 'frontDelts',
    'sidedelts': 'sideDelts',
    'reardelts': 'rearDelts',
    'triceps': 'triceps',
    'biceps': 'biceps',
    'forearms': 'forearms',
    'lats': 'lats',
    'rhomboids': 'rhomboids',
    'traps': 'traps',
    'quads': 'quads',
    'hamstrings': 'hamstrings',
    'glutes': 'glutes',
    'calves': 'calves',
    'core': 'core',
    'lowerback': 'lowerBack',
  };

  const getMappedMuscles = (muscles: string[]) =>
    muscles.map(m => muscleMap[m.toLowerCase().replace(/\s+/g, '')]).filter(Boolean);

  const primary = getMappedMuscles(animation.primaryMuscles);
  const secondary = getMappedMuscles(animation.secondaryMuscles);
  const allMuscles = [...new Set([...primary, ...secondary])];

  return (
    <div className="absolute right-4 top-1/2 -translate-y-1/2 z-10">
      <div className="bg-slate-900/95 backdrop-blur-sm border border-slate-700 rounded-xl p-4 min-w-[200px] max-h-[80vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-white">Muscle Focus</h3>
          <button
            onClick={() => allMuscles.forEach(m => onToggleMuscle(m))}
            className="text-xs text-slate-400 hover:text-white"
          >
            {highlightedMuscles.length === allMuscles.length ? 'Hide All' : 'Show All'}
          </button>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-medium text-accent-green uppercase tracking-wider mb-2">Primary</div>
          {primary.map((muscle) => {
            const info = MUSCLE_GROUPS[muscle];
            const isHighlighted = highlightedMuscles.includes(muscle);
            return (
              <label
                key={muscle}
                className="flex items-center gap-2 cursor-pointer group"
              >
                <input
                  type="checkbox"
                  checked={isHighlighted}
                  onChange={() => onToggleMuscle(muscle)}
                  className="w-4 h-4 accent-accent-green"
                />
                <span
                  className={cn(
                    'text-sm text-slate-300 group-hover:text-white transition-colors',
                    isHighlighted && 'text-white font-medium'
                  )}
                >
                  {info.name}
                </span>
                <div
                  className="ml-auto w-3 h-3 rounded"
                  style={{ backgroundColor: info.color }}
                />
              </label>
            );
          })}

          <div className="text-xs font-medium text-amber-400 uppercase tracking-wider mt-4 mb-2">Secondary</div>
          {secondary.filter(m => !primary.includes(m)).map((muscle) => {
            const info = MUSCLE_GROUPS[muscle];
            const isHighlighted = highlightedMuscles.includes(muscle);
            return (
              <label
                key={muscle}
                className="flex items-center gap-2 cursor-pointer group"
              >
                <input
                  type="checkbox"
                  checked={isHighlighted}
                  onChange={() => onToggleMuscle(muscle)}
                  className="w-4 h-4 accent-accent-green"
                />
                <span
                  className={cn(
                    'text-sm text-slate-300 group-hover:text-white transition-colors',
                    isHighlighted && 'text-white font-medium'
                  )}
                >
                  {info.name}
                </span>
                <div
                  className="ml-auto w-3 h-3 rounded"
                  style={{ backgroundColor: info.color }}
                />
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// Exercise info panel
function ExerciseInfoPanel({ animation }: { animation: ExerciseAnimation }) {
  return (
    <div className="absolute left-4 top-4 z-10 max-w-xs">
      <div className="bg-slate-900/95 backdrop-blur-sm border border-slate-700 rounded-xl p-4">
        <div className="flex items-start gap-3 mb-4">
          <div className="w-12 h-12 rounded-xl bg-accent-green/20 flex items-center justify-center shrink-0">
            <svg className="w-6 h-6 text-accent-green" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">{animation.name}</h2>
            <span className="text-xs text-slate-400 uppercase tracking-wider">{animation.category}</span>
          </div>
        </div>

        {animation.equipment && (
          <div className="mb-4 flex items-center gap-2 text-sm text-slate-300">
            <svg className="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span>{animation.equipment}</span>
          </div>
        )}

        <div className="space-y-3 text-sm">
          <div>
            <h4 className="font-medium text-slate-400 mb-1">Setup</h4>
            <p className="text-slate-300">{animation.setupDescription}</p>
          </div>
          <div>
            <h4 className="font-medium text-slate-400 mb-1">Execution</h4>
            <p className="text-slate-300">{animation.executionDescription}</p>
          </div>
        </div>

        {animation.commonMistakes.length > 0 && (
          <div className="mt-4 pt-4 border-t border-slate-800">
            <h4 className="font-medium text-amber-400 mb-2 flex items-center gap-1">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              Common Mistakes
            </h4>
            <ul className="space-y-1 text-sm text-slate-300">
              {animation.commonMistakes.slice(0, 3).map((mistake, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                  <span>{mistake}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

// Video recording indicator
function RecordingIndicator({
  isRecording,
  recordingTime,
  onStartRecording,
  onStopRecording,
  onDownload,
}: {
  isRecording: boolean;
  recordingTime: number;
  onStartRecording: () => void;
  onStopRecording: () => void;
  onDownload: () => void;
}) {
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 100);
    return `${mins}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
  };

  if (!isRecording) return null;

  return (
    <div className="absolute top-4 right-4 z-10 flex items-center gap-3">
      <div className="flex items-center gap-2 bg-red-600/90 text-white px-3 py-1.5 rounded-full animate-pulse">
        <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
        <span className="font-mono text-sm">{formatTime(recordingTime)}</span>
      </div>
      <button
        onClick={onStopRecording}
        className="p-2 rounded-lg bg-slate-800/80 text-white hover:bg-red-600 backdrop-blur-sm transition-colors"
        title="Stop Recording"
      >
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
          <rect x="6" y="6" width="12" height="12" rx="2" />
        </svg>
      </button>
    </div>
  );
}

// Main 3D Scene
function Exercise3DScene({
  animation,
  progress,
  isPlaying,
  speed,
  highlightedMuscles,
  activeCameraAngle,
  onFrameUpdate,
}: {
  animation: ExerciseAnimation;
  progress: number;
  isPlaying: boolean;
  speed: number;
  highlightedMuscles: MuscleGroup[];
  activeCameraAngle: string;
  onFrameUpdate: (progress: number) => void;
}) {
  const humanGeometry = useMemo(() => createHumanGeometry(), []);
  const { bones, boneMap, root } = useMemo(() => createSkeleton(), []);

  // Bind mesh to skeleton
  useEffect(() => {
    bindMeshToSkeleton(humanGeometry, boneMap);
  }, [humanGeometry, boneMap]);

  return (
    <>
      {/* Environment */}
      <Environment preset="studio" background={false} />

      {/* Lights */}
      <directionalLight position={[5, 10, 5]} intensity={2} castShadow>
        <orthographicCamera args={[-4, 4, 4, -4, 0.1, 50]} />
      </directionalLight>
      <ambientLight intensity={0.5} />
      <directionalLight position={[-5, 5, -5]} intensity={1} />

      {/* Ground shadow */}
      <ContactShadows position={[0, -0.05, 0]} opacity={0.3} scale={5} />

      {/* Animated Skeleton + Mesh */}
      <group>
        <primitive object={root} dispose={null}>
          <AnimationController
            animation={animation}
            progress={progress}
            isPlaying={isPlaying}
            speed={speed}
            highlightedMuscles={highlightedMuscles}
            onFrameUpdate={onFrameUpdate}
          />
        </primitive>

        <primitive object={humanGeometry} dispose={null} />
      </group>
    </>
  );
}

// GLB Model Loader Component
interface GLBModelProps {
  modelPath: string;
  exerciseName: string;
  onLoaded: () => void;
  onError: () => void;
}

function GLBModel({ modelPath, exerciseName, onLoaded, onError }: GLBModelProps) {
  const { scene } = useGLTF(modelPath) as { scene: THREE.Group };

  useEffect(() => {
    onLoaded();

    return () => {
      if (scene) {
        scene.traverse((child) => {
          if ((child as THREE.Mesh).geometry) {
            (child as THREE.Mesh).geometry.dispose();
          }
        });
      }
    };
  }, [scene, onLoaded]);

  if (!scene) {
    onError();
    return null;
  }

  return <primitive object={scene} dispose={null} />;
}

// Preload GLB models for better caching
const exerciseModels: Record<string, string> = {
  benchPress: '/models/exercises/bench-press.glb',
  squat: '/models/exercises/squat.glb',
  deadlift: '/models/exercises/deadlift.glb',
  overheadPress: '/models/exercises/overhead-press.glb',
  rows: '/models/exercises/rows.glb',
};

function preloadModel(exerciseName: string) {
  const modelPath = exerciseModels[exerciseName];
  if (modelPath) {
    useGLTF.preload(modelPath);
  }
}

// Main Exercise3DViewer Component
export interface Exercise3DViewerProps {
  exerciseName: string;
  className?: string;
  modelPath?: string;
  onVideoGenerated?: (blob: Blob) => void;
}

export function Exercise3DViewer({ exerciseName, className, modelPath, onVideoGenerated }: Exercise3DViewerProps) {
  const animation = useMemo(() => getExerciseAnimation(exerciseName), [exerciseName]);
  const [progress, setProgress] = useState(0);
  const [usingGLBModel, setUsingGLBModel] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [highlightedMuscles, setHighlightedMuscles] = useState<MuscleGroup[]>([]);
  const [activeCameraAngle, setActiveCameraAngle] = useState('side');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [recordedChunks, setRecordedChunks] = useState<Blob[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const recordingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [webglSupported, setWebglSupported] = useState<boolean | null>(null);

  // Check WebGL support
  useEffect(() => {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      setWebglSupported(!!gl);
    } catch {
      setWebglSupported(false);
    }
  }, []);

  // Handle frame updates
  const handleFrameUpdate = useCallback((newProgress: number) => {
    setProgress(newProgress);
  }, []);

  // Play/Pause
  const handlePlayPause = useCallback(() => {
    setIsPlaying(prev => !prev);
  }, []);

  // Restart
  const handleRestart = useCallback(() => {
    setProgress(0);
    setIsPlaying(false);
  }, []);

  // Frame step
  const handleFrameStep = useCallback((direction: 'forward' | 'backward') => {
    const frameDuration = animation?.duration || 3;
    const step = 1 / (frameDuration * 30); // 30 fps
    setProgress(prev => Math.max(0, Math.min(1, prev + (direction === 'forward' ? step : -step))));
  }, [animation]);

  // Progress change (scrubbing)
  const handleProgressChange = useCallback((newProgress: number) => {
    setProgress(newProgress);
  }, []);

  // Toggle muscle highlight
  const handleToggleMuscle = useCallback((muscle: MuscleGroup) => {
    setHighlightedMuscles(prev =>
      prev.includes(muscle)
        ? prev.filter(m => m !== muscle)
        : [...prev, muscle]
    );
  }, []);

  // Video recording
  const handleStartRecording = useCallback(async () => {
    if (!canvasRef.current) return;

    const stream = canvasRef.current.captureStream(30); // 30 fps
    const recorder = new MediaRecorder(stream, {
      mimeType: 'video/webm;codecs=vp9',
      videoBitsPerSecond: 5000000, // 5 Mbps
    });

    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' });
      if (onVideoGenerated) onVideoGenerated(blob);
      setRecordedChunks([]);
    };

    setMediaRecorder(recorder);
    setRecordedChunks([]);
    recorder.start(100); // Collect data every 100ms
    setIsRecording(true);
    setRecordingTime(0);

    // Update recording time
    recordingIntervalRef.current = setInterval(() => {
      setRecordingTime(prev => prev + 0.1);
    }, 100);
  }, [onVideoGenerated]);

  const handleStopRecording = useCallback(() => {
    if (mediaRecorder && isRecording) {
      mediaRecorder.stop();
      setIsRecording(false);
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
    }
  }, [mediaRecorder, isRecording]);

  const handleDownload = useCallback(() => {
    if (recordedChunks.length > 0) {
      const blob = new Blob(recordedChunks, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${exerciseName}-${Date.now()}.webm`;
      a.click();
      URL.revokeObjectURL(url);
    }
  }, [recordedChunks, exerciseName]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
    };
  }, []);

  if (!animation) {
    return (
      <div className={cn('flex items-center justify-center h-96 bg-slate-900/50 rounded-xl border border-slate-800', className)}>
        <div className="text-center text-slate-400">
          <svg className="w-12 h-12 mx-auto mb-4 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
          </svg>
          <p className="font-medium">Animation not available</p>
          <p className="text-sm">No 3D animation defined for "{exerciseName}"</p>
        </div>
      </div>
    );
  }

function Vector2DFallbackViewer({
  animation,
  progress,
  isPlaying,
  speed,
  highlightedMuscles,
  activeCameraAngle,
  onFrameUpdate,
  onPlayPause,
  onSpeedChange,
  onProgressChange,
  onRestart,
  onFrameStep,
  onToggleMuscle,
  className,
}: {
  animation: ExerciseAnimation;
  progress: number;
  isPlaying: boolean;
  speed: number;
  highlightedMuscles: MuscleGroup[];
  activeCameraAngle: string;
  onFrameUpdate: (p: number) => void;
  onPlayPause: () => void;
  onSpeedChange: (s: number) => void;
  onProgressChange: (p: number) => void;
  onRestart: () => void;
  onFrameStep: (dir: 'forward' | 'backward') => void;
  onToggleMuscle: (m: MuscleGroup) => void;
  className?: string;
}) {
  useEffect(() => {
    if (!isPlaying) return;
    let lastTime = performance.now();
    let animationFrameId: number;

    const update = (time: number) => {
      const delta = (time - lastTime) / 1000;
      lastTime = time;
      const newProg = (progress + (delta * speed) / animation.duration) % 1.0;
      onFrameUpdate(newProg);
      animationFrameId = requestAnimationFrame(update);
    };

    animationFrameId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(animationFrameId);
  }, [isPlaying, progress, speed, animation.duration, onFrameUpdate]);

  const isSquat = animation.id.includes('squat');
  const squatDepth = Math.sin(progress * Math.PI * 2) * 30;
  const armPush = Math.sin(progress * Math.PI * 2) * 25;

  return (
    <div className={cn('relative w-full h-[600px] bg-slate-950 rounded-xl overflow-hidden flex flex-col items-center justify-center', className)}>
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b15_1px,transparent_1px),linear-gradient(to_bottom,#1e293b15_1px,transparent_1px)] bg-[size:24px_24px]" />
      <div className="relative z-10 w-full max-w-md h-80 flex items-center justify-center">
        <svg viewBox="0 0 300 300" className="w-full h-full drop-shadow-2xl">
          <line x1="50" y1="250" x2="250" y2="250" stroke="#334155" strokeWidth="4" strokeLinecap="round" />
          {isSquat ? (
            <g transform={`translate(0, ${squatDepth * 0.5})`}>
              <line x1="80" y1={80 + squatDepth * 0.8} x2="220" y2={80 + squatDepth * 0.8} stroke="#00D47E" strokeWidth="6" strokeLinecap="round" />
              <circle cx="75" cy={80 + squatDepth * 0.8} r="10" fill="#00D47E" opacity="0.8" />
              <circle cx="225" cy={80 + squatDepth * 0.8} r="10" fill="#00D47E" opacity="0.8" />
              <circle cx="150" cy={70 + squatDepth * 0.5} r="18" fill="#f5d0c0" stroke="#e2e8f0" strokeWidth="2" />
              <line x1="150" y1={88 + squatDepth * 0.5} x2="150" y2={150 + squatDepth * 0.2} stroke="#38bdf8" strokeWidth="12" strokeLinecap="round" />
              <polyline points={`150,150 ${120 - squatDepth * 0.4},${190 + squatDepth * 0.3} 100,250`} fill="none" stroke="#f5d0c0" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
              <polyline points={`150,150 ${180 + squatDepth * 0.4},${190 + squatDepth * 0.3} 200,250`} fill="none" stroke="#f5d0c0" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
              <polyline points={`150,100 ${110},${110} ${80},${80 + squatDepth * 0.8}`} fill="none" stroke="#f5d0c0" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
              <polyline points={`150,100 ${190},${110} ${220},${80 + squatDepth * 0.8}`} fill="none" stroke="#f5d0c0" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          ) : (
            <g>
              <rect x="80" y="180" width="140" height="16" rx="4" fill="#1e293b" stroke="#475569" strokeWidth="2" />
              <rect x="100" y="196" width="16" height="54" fill="#334155" />
              <rect x="184" y="196" width="16" height="54" fill="#334155" />
              <circle cx="110" cy="160" r="15" fill="#f5d0c0" stroke="#e2e8f0" strokeWidth="2" />
              <line x1="125" y1="160" x2="195" y2="160" stroke="#38bdf8" strokeWidth="12" strokeLinecap="round" />
              <line x1="130" y1={120 - armPush} x2="190" y2={120 - armPush} stroke="#00D47E" strokeWidth="6" strokeLinecap="round" />
              <circle cx="125" cy={120 - armPush} r="8" fill="#00D47E" />
              <circle cx="195" cy={120 - armPush} r="8" fill="#00D47E" />
              <polyline points={`150,160 ${140},${135 - armPush * 0.5} ${130},${120 - armPush}`} fill="none" stroke="#f5d0c0" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
              <polyline points={`150,160 ${160},${135 - armPush * 0.5} ${190},${120 - armPush}`} fill="none" stroke="#f5d0c0" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          )}
        </svg>
      </div>

      <ExerciseInfoPanel animation={animation} />
      <CameraUI cameraAngles={animation.cameraAngles} activeAngleId={activeCameraAngle} onAngleChange={() => {}} />
      <PlaybackControls
        progress={progress}
        isPlaying={isPlaying}
        speed={speed}
        duration={animation.duration}
        onPlayPause={onPlayPause}
        onSpeedChange={onSpeedChange}
        onProgressChange={onProgressChange}
        onRestart={onRestart}
        onFrameStep={onFrameStep}
      />
      <MuscleHighlightPanel animation={animation} highlightedMuscles={highlightedMuscles} onToggleMuscle={onToggleMuscle} />
    </div>
  );
}

// Main Exercise3DViewer Component
// ...

  if (webglSupported === false) {
    return (
      <Vector2DFallbackViewer
        animation={animation}
        progress={progress}
        isPlaying={isPlaying}
        speed={speed}
        highlightedMuscles={highlightedMuscles}
        activeCameraAngle={activeCameraAngle}
        onFrameUpdate={handleFrameUpdate}
        onPlayPause={handlePlayPause}
        onSpeedChange={setSpeed}
        onProgressChange={handleProgressChange}
        onRestart={handleRestart}
        onFrameStep={handleFrameStep}
        onToggleMuscle={handleToggleMuscle}
        className={className}
      />
    );
  }

  return (
    <div className={cn('relative w-full h-[600px] bg-slate-950 rounded-xl overflow-hidden', className)}>
      <Canvas
        ref={canvasRef}
        camera={{ position: [3, 1, 0], fov: 45 }}
        gl={{
          antialias: true,
          alpha: true,
          preserveDrawingBuffer: true,
          failIfMajorPerformanceCaveat: false, // Try allowing software rendering
        }}
        style={{ width: '100%', height: '100%' }}
      >
        {modelPath && usingGLBModel ? (
          <GLBModel
            modelPath={modelPath}
            exerciseName={exerciseName}
            onLoaded={() => setUsingGLBModel(true)}
            onError={() => setUsingGLBModel(false)}
          />
        ) : (
          <Exercise3DScene
            animation={animation}
            progress={progress}
            isPlaying={isPlaying}
            speed={speed}
            highlightedMuscles={highlightedMuscles}
            activeCameraAngle={activeCameraAngle}
            onFrameUpdate={handleFrameUpdate}
          />
        )}
        <OrbitControls enablePan={false} enableZoom={true} />
        <CameraUpdater cameraAngles={animation.cameraAngles} activeAngleId={activeCameraAngle} />
      </Canvas>

      {/* Overlays */}
      <ExerciseInfoPanel animation={animation} />
      <CameraUI
        cameraAngles={animation.cameraAngles}
        activeAngleId={activeCameraAngle}
        onAngleChange={setActiveCameraAngle}
      />
      <PlaybackControls
        progress={progress}
        isPlaying={isPlaying}
        speed={speed}
        duration={animation.duration}
        onPlayPause={handlePlayPause}
        onSpeedChange={setSpeed}
        onProgressChange={handleProgressChange}
        onRestart={handleRestart}
        onFrameStep={handleFrameStep}
      />
      <MuscleHighlightPanel
        animation={animation}
        highlightedMuscles={highlightedMuscles}
        onToggleMuscle={handleToggleMuscle}
      />
      <RecordingIndicator
        isRecording={isRecording}
        recordingTime={recordingTime}
        onStartRecording={handleStartRecording}
        onStopRecording={handleStopRecording}
        onDownload={handleDownload}
      />

      {/* Record button when not recording */}
      {!isRecording && (
        <button
          onClick={handleStartRecording}
          className="absolute top-4 right-4 z-10 p-2 rounded-lg bg-slate-800/80 text-slate-300 hover:bg-red-600 hover:text-white backdrop-blur-sm transition-colors"
          title="Record Video"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
          </svg>
        </button>
      )}
    </div>
  );
}

// Export types
export type { ExerciseAnimation, MuscleGroup };
export { MUSCLE_GROUPS };