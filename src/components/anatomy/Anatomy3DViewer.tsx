'use client';

/**
 * 3D Anatomy Mannequin Viewer for FORGE Muscle Explorer.
 *
 * Renders an interactive 3D mannequin allowing users to select, rotate,
 * and highlight specific muscles or muscle groups.
 */

import { AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { type Segment } from '@/lib/animations/exerciseMotion';
import { MUSCLE_GROUPS_DATA, type DetailedMuscle } from '@/lib/anatomy/muscles';
import { useEffect, useMemo, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

const BASE_COLOR = new THREE.Color('#94a3b8'); // Slate-400
const HIGHLIGHT_COLOR = new THREE.Color('#38bdf8'); // Sky-400
const HOVER_COLOR = new THREE.Color('#38bdf8');

export interface Anatomy3DViewerProps {
  selectedMuscle?: DetailedMuscle | null;
  selectedGroupKey?: string | null;
  cameraView?: 'front' | 'back' | 'side' | 'threeQuarter';
  className?: string;
  onSegmentSelect?: (segment: Segment | null) => void;
}

// ---------------------------------------------------------------------------
// Segment hover interaction
// ---------------------------------------------------------------------------

function getSegmentColor(segment: Segment, highlightGroup: Set<Segment>, isHover: boolean): THREE.Color {
  if (highlightGroup.has(segment)) {
    return HIGHLIGHT_COLOR.clone();
  }
  if (isHover) {
    return HOVER_COLOR.clone();
  }
  return BASE_COLOR.clone();
}

// ---------------------------------------------------------------------------
// 3D Scene
// ---------------------------------------------------------------------------

interface SceneProps {
  highlightSegments: Set<Segment>;
  hoverSegment: Segment | null;
}

function AnatomyScene({ highlightSegments, hoverSegment }: SceneProps) {
  return (
    <group>
      {/* Pelvis */}
      <mesh geometry={new THREE.SphereGeometry(0.13, 40, 32)} position={[0, 0, 0]} userData={{ segment: 'pelvis' }}>
        <meshStandardMaterial color={getSegmentColor('pelvis', highlightSegments, hoverSegment === 'pelvis')} roughness={0.55} metalness={0.05} />
      </mesh>

      {/* Abdomen */}
      <mesh geometry={new THREE.CapsuleGeometry(0.06, 0.16, 6, 8)} position={[0, 0.18, 0]} userData={{ segment: 'abdomen' }}>
        <meshStandardMaterial color={getSegmentColor('abdomen', highlightSegments, hoverSegment === 'abdomen')} roughness={0.4} metalness={0.1} />
      </mesh>

      {/* Chest */}
      <mesh geometry={new THREE.CapsuleGeometry(0.06, 0.16, 6, 8)} position={[0, 0.35, 0]} userData={{ segment: 'chest' }}>
        <meshStandardMaterial color={getSegmentColor('chest', highlightSegments, hoverSegment === 'chest')} roughness={0.4} metalness={0.1} />
      </mesh>

      {/* Head */}
      <mesh geometry={new THREE.SphereGeometry(0.11, 32, 24)} position={[0, 0.55, 0]} userData={{ segment: 'head' }}>
        <meshStandardMaterial color={getSegmentColor('head', highlightSegments, hoverSegment === 'head')} roughness={0.55} metalness={0.05} />
      </mesh>

      {/* Left Shoulder/Deltoid */}
      <mesh geometry={new THREE.SphereGeometry(0.068, 16, 12)} position={[0.18, 0.44, 0]} userData={{ segment: 'deltL' }}>
        <meshStandardMaterial color={getSegmentColor('deltL', highlightSegments, hoverSegment === 'deltL')} roughness={0.55} metalness={0.05} />
      </mesh>

      {/* Left Upper Arm */}
      <mesh geometry={new THREE.CapsuleGeometry(0.038, 0.26, 6, 8)} position={[0.18, 0.3, 0]} userData={{ segment: 'upperArmL' }}>
        <meshStandardMaterial color={getSegmentColor('upperArmL', highlightSegments, hoverSegment === 'upperArmL')} roughness={0.4} metalness={0.1} />
      </mesh>

      {/* Left Forearm */}
      <mesh geometry={new THREE.CapsuleGeometry(0.032, 0.22, 6, 8)} position={[0.18, 0.13, 0]} userData={{ segment: 'forearmL' }}>
        <meshStandardMaterial color={getSegmentColor('forearmL', highlightSegments, hoverSegment === 'forearmL')} roughness={0.4} metalness={0.1} />
      </mesh>

      {/* Right Shoulder/Deltoid */}
      <mesh geometry={new THREE.SphereGeometry(0.068, 16, 12)} position={[-0.18, 0.44, 0]} userData={{ segment: 'deltR' }}>
        <meshStandardMaterial color={getSegmentColor('deltR', highlightSegments, hoverSegment === 'deltR')} roughness={0.55} metalness={0.05} />
      </mesh>

      {/* Right Upper Arm */}
      <mesh geometry={new THREE.CapsuleGeometry(0.038, 0.26, 6, 8)} position={[-0.18, 0.3, 0]} userData={{ segment: 'upperArmR' }}>
        <meshStandardMaterial color={getSegmentColor('upperArmR', highlightSegments, hoverSegment === 'upperArmR')} roughness={0.4} metalness={0.1} />
      </mesh>

      {/* Right Forearm */}
      <mesh geometry={new THREE.CapsuleGeometry(0.032, 0.22, 6, 8)} position={[-0.18, 0.13, 0]} userData={{ segment: 'forearmR' }}>
        <meshStandardMaterial color={getSegmentColor('forearmR', highlightSegments, hoverSegment === 'forearmR')} roughness={0.4} metalness={0.1} />
      </mesh>

      {/* Left Thigh */}
      <mesh geometry={new THREE.CapsuleGeometry(0.042, 0.36, 6, 10)} position={[0.09, -0.22, 0]} userData={{ segment: 'thighL' }}>
        <meshStandardMaterial color={getSegmentColor('thighL', highlightSegments, hoverSegment === 'thighL')} roughness={0.4} metalness={0.1} />
      </mesh>

      {/* Left Shin */}
      <mesh geometry={new THREE.CapsuleGeometry(0.035, 0.36, 6, 10)} position={[0.09, -0.44, 0]} userData={{ segment: 'shinL' }}>
        <meshStandardMaterial color={getSegmentColor('shinL', highlightSegments, hoverSegment === 'shinL')} roughness={0.4} metalness={0.1} />
      </mesh>

      {/* Right Thigh */}
      <mesh geometry={new THREE.CapsuleGeometry(0.042, 0.36, 6, 10)} position={[-0.09, -0.22, 0]} userData={{ segment: 'thighR' }}>
        <meshStandardMaterial color={getSegmentColor('thighR', highlightSegments, hoverSegment === 'thighR')} roughness={0.4} metalness={0.1} />
      </mesh>

      {/* Right Shin */}
      <mesh geometry={new THREE.CapsuleGeometry(0.035, 0.36, 6, 10)} position={[-0.09, -0.44, 0]} userData={{ segment: 'shinR' }}>
        <meshStandardMaterial color={getSegmentColor('shinR', highlightSegments, hoverSegment === 'shinR')} roughness={0.4} metalness={0.1} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Camera Controller
// ---------------------------------------------------------------------------

interface CameraControllerProps {
  view: 'front' | 'back' | 'side' | 'threeQuarter';
}

function CameraController({ view }: CameraControllerProps) {
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls) as unknown as { target: THREE.Vector3; update: () => void } | null;

  useEffect(() => {
    const positions: Record<string, [number, number, number]> = {
      front: [0, 1.1, 3.2],
      back: [0, 1.1, -3.2],
      side: [3.2, 1.1, 0],
      threeQuarter: [2.2, 1.3, 2.2],
    };
    const pos = positions[view] ?? positions.side;
    camera.position.set(...pos);
    if (controls) {
      controls.target.set(0, 1.1, 0);
      controls.update();
    } else {
      camera.lookAt(0, 1.1, 0);
    }
  }, [view, camera, controls]);

  return null;
}

// ---------------------------------------------------------------------------
// Main Viewer Component
// ---------------------------------------------------------------------------

function detectWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export function Anatomy3DViewer({ selectedMuscle, selectedGroupKey, cameraView = 'front', className }: Anatomy3DViewerProps) {
  const [webgl, setWebgl] = useState<boolean | null>(null);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => setWebgl(detectWebGL()), []);
  /* eslint-enable react-hooks/set-state-in-effect */

  // Build the segments to highlight from the muscle/group selection
  const highlightSegments = useMemo(() => {
    const segments = new Set<Segment>();

    if (selectedMuscle) {
      selectedMuscle.segments.forEach((seg) => {
        segments.add(seg as Segment);
      });
    } else if (selectedGroupKey && MUSCLE_GROUPS_DATA[selectedGroupKey]) {
      const grp = MUSCLE_GROUPS_DATA[selectedGroupKey];
      grp.segments.forEach((seg) => {
        segments.add(seg as Segment);
      });
    }

    return segments;
  }, [selectedMuscle, selectedGroupKey]);

  // Calculate camera position based on selected item
  const actualView = useMemo(() => {
    if (selectedMuscle) {
      const limbSegments = ['upperArmL', 'upperArmR', 'forearmL', 'forearmR', 'thighL', 'thighR', 'shinL', 'shinR'];
      if (limbSegments.some((s) => selectedMuscle.segments.includes(s))) {
        return 'side';
      }
      return 'front';
    }
    if (selectedGroupKey) {
      const grp = MUSCLE_GROUPS_DATA[selectedGroupKey];
      if (grp.category === 'Upper Body') return 'front';
      return 'side';
    }
    return cameraView;
  }, [selectedMuscle, selectedGroupKey, cameraView]);

  if (webgl === false) {
    return (
      <div className={cn('flex min-h-[300px] flex-col items-center justify-center gap-2 rounded-2xl border border-white/10 bg-[#0d0e11] p-6 text-center', className)}>
        <AlertTriangle className="h-8 w-8 text-amber-400" />
        <p className="text-base font-semibold text-white">WebGL Not Available</p>
        <p className="text-sm text-slate-400">Your browser or device does not support WebGL graphics rendering.</p>
      </div>
    );
  }

  return (
    <div className={cn('relative overflow-hidden rounded-2xl border border-white/10 bg-[#0d0e11] shadow-xl', className)}>
      <Canvas
        camera={{ fov: 45, position: [0, 1.1, 3.2] }}
        className="h-[400px] w-full cursor-grab active:cursor-grabbing"
        gl={{ antialias: true, alpha: true }}
      >
        <color attach="background" args={['#090a0f']} />
        <hemisphereLight args={['#ffffff', '#1e293b', 0.85]} />
        <directionalLight position={[3, 5, 4]} intensity={1.8} />
        <directionalLight position={[-3, 3, -4]} intensity={0.6} color="#38bdf8" />

        {/* Grid floor */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.001, 0]}>
          <circleGeometry args={[3.2, 64]} />
          <meshStandardMaterial color="#0f172a" roughness={0.9} />
        </mesh>

        {/* 3D Rig */}
        <AnatomyScene
          highlightSegments={highlightSegments}
          hoverSegment={null}
        />

        <CameraController view={actualView} />
        <OrbitControls
          makeDefault
          minDistance={1.2}
          maxDistance={5.5}
          minPolarAngle={Math.PI / 5}
          maxPolarAngle={Math.PI / 1.8}
          enablePan={false}
        />
      </Canvas>

      {/* View Control Overlay */}
      <div className="absolute top-3 right-3 z-10 flex gap-1 rounded-xl border border-white/10 bg-slate-900/80 px-2 py-1.5 backdrop-blur-md">
        {['front', 'back', 'side', 'threeQuarter'].map((view) => (
          <button
            key={view}
            type="button"
            onClick={() => {}}
            className={cn(
              'px-2.5 py-1 text-xs font-medium rounded-lg transition-colors',
              cameraView === view
                ? 'bg-sky-500 text-slate-950 font-semibold'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            )}
          >
            {view.charAt(0).toUpperCase() + view.slice(1)}
          </button>
        ))}
      </div>
    </div>
  );
}