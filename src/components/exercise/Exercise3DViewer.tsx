'use client';

import { useRef, useState, useEffect, Suspense } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, OrbitControls, Stage, Environment } from '@react-three/drei';
import { motion } from 'framer-motion';
import { Dumbbell, RotateCcw, Activity, Play, Pause, Volume2, VolumeX, X, Expand } from 'lucide-react';
import { Button } from '@/components/ui';
import { cn } from '@/lib/utils';

interface Exercise3DViewerProps {
  exerciseName: string;
  category: string;
  primaryMuscles: string[];
  className?: string;
}

const categoryColors: Record<string, string> = {
  Chest: '#ef4444',
  Back: '#3b82f6',
  Legs: '#22c55e',
  Shoulders: '#f97316',
  Arms: '#a855f7',
  Core: '#f97316',
  Cardio: '#3b82f6',
};

const muscleColors: Record<string, string> = {
  Chest: '#ef4444',
  Triceps: '#a855f7',
  'Front Delts': '#f97316',
  'Upper Chest': '#ef4444',
  Lats: '#3b82f6',
  Rhomboids: '#3b82f6',
  'Rear Delts': '#f97316',
  Biceps: '#a855f7',
  Traps: '#6b7280',
  'Rotator Cuff': '#ec4899',
  Quads: '#22c55e',
  Glutes: '#22c55e',
  Hamstrings: '#16a34a',
  Core: '#f97316',
  'Side Delts': '#f97316',
  Forearms: '#8b5cf6',
  Abs: '#ef4444',
  Obliques: '#f97316',
  'Lower Back': '#6b7280',
  'Lower Abs': '#ef4444',
  'Hip Flexors': '#f97316',
  Heart: '#ef4444',
  'Full Body': '#a855f7',
  Legs: '#22c55e',
};

function ModelViewer({ exerciseName, category, primaryMuscles, onLoad }: {
  exerciseName: string;
  category: string;
  primaryMuscles: string[];
  onLoad: () => void;
}) {
  const groupRef = useRef<THREE.Group>(null!);
  const [showMuscles, setShowMuscles] = useState(false);
  const { scene } = useThree();

  useFrame((state, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.1;
    }
  });

  useEffect(() => {
    onLoad();
  }, [onLoad]);

  const color = categoryColors[category] || '#22c55e';

  return (
    <group ref={groupRef}>
      {/* Floor */}
      <mesh receiveShadow position={[0, -1.5, 0]}>
        <planeGeometry args={[10, 10]} />
        <meshStandardMaterial color="#1a1a2e" transparent opacity={0.3} />
      </mesh>

      {/* Main exercise representation - simplified 3D model based on exercise type */}
      {(() => {
        const isUpperBody = ['Chest', 'Back', 'Shoulders', 'Arms'].includes(category);
        const isLowerBody = ['Legs'].includes(category);
        const isCore = category === 'Core';
        const isCardio = category === 'Cardio';

        if (isCardio) {
          return (
            <group>
              {/* Treadmill-like representation */}
              <mesh castShadow position={[0, -1, 0]} scale={[3, 0.5, 1.5]}>
                <boxGeometry />
                <meshStandardMaterial color={color} metalness={0.3} roughness={0.7} />
              </mesh>
              <mesh castShadow position={[0, -0.5, 0.8]} scale={[2.5, 1, 0.1]}>
                <boxGeometry />
                <meshStandardMaterial color="#374151" metalness={0.1} roughness={0.9} />
              </mesh>
              {/* Running figure placeholder */}
              <mesh castShadow position={[0, 0.5, 0]} scale={[0.4, 1.5, 0.3]}>
                <capsuleGeometry args={[0.5, 1, 4, 8]} />
                <meshStandardMaterial color={color} metalness={0.1} roughness={0.8} emissive={color} emissiveIntensity={0.1} />
              </mesh>
            </group>
          );
        }

        if (isCore) {
          return (
            <group>
              {/* Floor mat */}
              <mesh castShadow position={[0, -1.3, 0]} scale={[2.5, 0.1, 1.5]}>
                <boxGeometry />
                <meshStandardMaterial color="#374151" />
              </mesh>
              {/* Body in plank position */}
              <mesh castShadow position={[0, -0.5, 0]} scale={[0.5, 0.3, 1.8]}>
                <boxGeometry />
                <meshStandardMaterial color={color} metalness={0.1} roughness={0.8} />
              </mesh>
              {/* Arms */}
              <mesh castShadow position={[-0.9, -0.5, 0]} scale={[0.2, 0.2, 1.2]}>
                <cylinderGeometry args={[0.15, 0.15, 1, 8]} />
                <meshStandardMaterial color="#f5e6d3" />
              </mesh>
              <mesh castShadow position={[0.9, -0.5, 0]} scale={[0.2, 0.2, 1.2]}>
                <cylinderGeometry args={[0.15, 0.15, 1, 8]} />
                <meshStandardMaterial color="#f5e6d3" />
              </mesh>
            </group>
          );
        }

        if (isLowerBody) {
          return (
            <group>
              {/* Barbell on shoulders for squats */}
              <mesh castShadow position={[0, 1.2, 0]} scale={[2, 0.15, 0.15]}>
                <cylinderGeometry args={[0.15, 0.15, 2, 8]} />
                <meshStandardMaterial color="#374151" metalness={0.8} roughness={0.2} />
              </mesh>
              {/* Plates */}
              <mesh castShadow position={[-1.1, 1.2, 0]} scale={[0.4, 0.4, 0.4]}>
                <cylinderGeometry args={[0.2, 0.2, 0.1, 16]} />
                <meshStandardMaterial color={color} metalness={0.3} roughness={0.7} />
              </mesh>
              <mesh castShadow position={[1.1, 1.2, 0]} scale={[0.4, 0.4, 0.4]}>
                <cylinderGeometry args={[0.2, 0.2, 0.1, 16]} />
                <meshStandardMaterial color={color} metalness={0.3} roughness={0.7} />
              </mesh>
              {/* Body */}
              <mesh castShadow position={[0, -0.2, 0]} scale={[0.5, 1.2, 0.3]}>
                <boxGeometry />
                <meshStandardMaterial color="#f5e6d3" metalness={0} roughness={1} />
              </mesh>
              {/* Legs */}
              <mesh castShadow position={[-0.15, -1.1, 0]} scale={[0.2, 0.8, 0.2]}>
                <cylinderGeometry args={[0.1, 0.1, 0.8, 8]} />
                <meshStandardMaterial color="#f5e6d3" />
              </mesh>
              <mesh castShadow position={[0.15, -1.1, 0]} scale={[0.2, 0.8, 0.2]}>
                <cylinderGeometry args={[0.1, 0.1, 0.8, 8]} />
                <meshStandardMaterial color="#f5e6d3" />
              </mesh>
            </group>
          );
        }

        if (isUpperBody) {
          // Dumbbells or barbell for upper body
          const useDumbbells = ['Chest', 'Shoulders', 'Arms'].includes(category);

          if (useDumbbells) {
            return (
              <group>
                {/* Left dumbbell */}
                <group position={[-1, 0.5, 0]}>
                  <mesh castShadow position={[-0.3, 0, 0]} scale={[0.6, 0.15, 0.15]}>
                    <cylinderGeometry args={[0.15, 0.15, 0.6, 8]} />
                    <meshStandardMaterial color="#374151" metalness={0.8} roughness={0.2} />
                  </mesh>
                  <mesh castShadow position={[-0.6, 0, 0]} scale={[0.3, 0.3, 0.3]}>
                    <cylinderGeometry args={[0.15, 0.15, 0.1, 16]} />
                    <meshStandardMaterial color={color} metalness={0.3} roughness={0.7} />
                  </mesh>
                  <mesh castShadow position={[0, 0, 0]} scale={[0.3, 0.3, 0.3]}>
                    <cylinderGeometry args={[0.15, 0.15, 0.1, 16]} />
                    <meshStandardMaterial color={color} metalness={0.3} roughness={0.7} />
                  </mesh>
                </group>
                {/* Right dumbbell */}
                <group position={[1, 0.5, 0]}>
                  <mesh castShadow position={[-0.3, 0, 0]} scale={[0.6, 0.15, 0.15]}>
                    <cylinderGeometry args={[0.15, 0.15, 0.6, 8]} />
                    <meshStandardMaterial color="#374151" metalness={0.8} roughness={0.2} />
                  </mesh>
                  <mesh castShadow position={[-0.6, 0, 0]} scale={[0.3, 0.3, 0.3]}>
                    <cylinderGeometry args={[0.15, 0.15, 0.1, 16]} />
                    <meshStandardMaterial color={color} metalness={0.3} roughness={0.7} />
                  </mesh>
                  <mesh castShadow position={[0, 0, 0]} scale={[0.3, 0.3, 0.3]}>
                    <cylinderGeometry args={[0.15, 0.15, 0.1, 16]} />
                    <meshStandardMaterial color={color} metalness={0.3} roughness={0.7} />
                  </mesh>
                </group>
                {/* Body torso */}
                <mesh castShadow position={[0, -0.5, 0]} scale={[0.7, 1, 0.3]}>
                  <boxGeometry />
                  <meshStandardMaterial color="#f5e6d3" metalness={0} roughness={1} />
                </mesh>
                {/* Arms */}
                <mesh castShadow position={[-1, -0.5, 0]} scale={[0.2, 0.8, 0.2]}>
                  <cylinderGeometry args={[0.1, 0.1, 0.8, 8]} />
                  <meshStandardMaterial color="#f5e6d3" />
                </mesh>
                <mesh castShadow position={[1, -0.5, 0]} scale={[0.2, 0.8, 0.2]}>
                  <cylinderGeometry args={[0.1, 0.1, 0.8, 8]} />
                  <meshStandardMaterial color="#f5e6d3" />
                </mesh>
              </group>
            );
          }

          // Barbell for back exercises
          return (
            <group>
              <mesh castShadow position={[0, 0.8, 0]} scale={[2.2, 0.15, 0.15]}>
                <cylinderGeometry args={[0.15, 0.15, 2.2, 8]} />
                <meshStandardMaterial color="#374151" metalness={0.8} roughness={0.2} />
              </mesh>
              <mesh castShadow position={[-1.2, 0.8, 0]} scale={[0.5, 0.5, 0.5]}>
                <cylinderGeometry args={[0.25, 0.25, 0.15, 16]} />
                <meshStandardMaterial color={color} metalness={0.3} roughness={0.7} />
              </mesh>
              <mesh castShadow position={[1.2, 0.8, 0]} scale={[0.5, 0.5, 0.5]}>
                <cylinderGeometry args={[0.25, 0.25, 0.15, 16]} />
                <meshStandardMaterial color={color} metalness={0.3} roughness={0.7} />
              </mesh>
              {/* Body */}
              <mesh castShadow position={[0, -0.5, 0]} scale={[0.6, 1.2, 0.3]}>
                <boxGeometry />
                <meshStandardMaterial color="#f5e6d3" metalness={0} roughness={1} />
              </mesh>
              {/* Arms reaching up */}
              <mesh castShadow position={[-0.8, 0.5, 0]} scale={[0.15, 1.2, 0.15]}>
                <cylinderGeometry args={[0.08, 0.08, 1.2, 8]} />
                <meshStandardMaterial color="#f5e6d3" />
              </mesh>
              <mesh castShadow position={[0.8, 0.5, 0]} scale={[0.15, 1.2, 0.15]}>
                <cylinderGeometry args={[0.08, 0.08, 1.2, 8]} />
                <meshStandardMaterial color="#f5e6d3" />
              </mesh>
            </group>
          );
        }

        return <group />;
      })()}

      {/* Muscle highlighting overlay */}
      {showMuscles && primaryMuscles.map((muscle, i) => {
        const muscleColor = muscleColors[muscle] || color;
        let position: [number, number, number] = [0, 0, 0];
        let scale = 0.3;

        // Position muscles on the model
        const isUpperBody = ['Chest', 'Back', 'Shoulders', 'Arms'].includes(category);
        const isLowerBody = ['Legs'].includes(category);
        const isCore = category === 'Core';

        if (isCore) {
          const corePositions: Record<string, [number, number, number]> = {
            Abs: [0, -0.3, 0.3],
            Obliques: [0.35, -0.3, 0.2],
            'Lower Back': [0, -0.5, -0.3],
            'Lower Abs': [0, -0.7, 0.3],
            'Hip Flexors': [0, -1, 0.2],
          };
          position = corePositions[muscle] || [0, -0.5, 0.3];
        } else if (isLowerBody) {
          const legPositions: Record<string, [number, number, number]> = {
            Quads: [0, -0.3, 0.25],
            Glutes: [0, -0.2, -0.2],
            Hamstrings: [0, -0.8, -0.2],
            Core: [0, -0.2, 0],
            Legs: [0, -0.8, 0],
          };
          position = legPositions[muscle] || [0, -0.5, 0];
          scale = 0.4;
        } else {
          const upperPositions: Record<string, [number, number, number]> = {
            Chest: [0, 0, 0.4],
            'Upper Chest': [0, 0.3, 0.4],
            Triceps: [0.6, -0.2, 0],
            'Front Delts': [0.5, 0.4, 0.2],
            Lats: [0.5, -0.3, -0.1],
            Rhomboids: [0, -0.2, -0.35],
            'Rear Delts': [0.5, 0.3, -0.2],
            Biceps: [0.6, 0, 0.1],
            Traps: [0, 0.6, 0],
            'Side Delts': [0.6, 0.3, 0],
            'Rotator Cuff': [0.5, 0.2, 0.15],
            Forearms: [0.8, -0.5, 0],
          };
          position = upperPositions[muscle] || [0, 0, 0.3];
        }

        return (
          <mesh
            key={muscle}
            position={position}
            scale={scale}
            onClick={() => console.log('Muscle clicked:', muscle)}
          >
            <sphereGeometry args={[0.4, 16, 16]} />
            <meshBasicMaterial
              color={muscleColor}
              transparent
              opacity={0.6}
              side={2}
            />
          </mesh>
        );
      })}
    </group>
  );
}

function CanvasContent({ exerciseName, category, primaryMuscles, onLoad }: {
  exerciseName: string;
  category: string;
  primaryMuscles: string[];
  onLoad: () => void;
}) {
  return (
    <>
      <Environment
        preset="warehouse"
        background={false}
      />
      <directionalLight position={[5, 10, 5]} intensity={2} castShadow />
      <directionalLight position={[-5, 5, -5]} intensity={1} />
      <ambientLight intensity={0.5} />
      <ModelViewer
        exerciseName={exerciseName}
        category={category}
        primaryMuscles={primaryMuscles}
        onLoad={onLoad}
      />
      <OrbitControls
        enablePan={false}
        enableZoom={true}
        minZoom={0.5}
        maxZoom={3}
        autoRotateSpeed={0.5}
      />
    </>
  );
}

export function Exercise3DViewer({ exerciseName, category, primaryMuscles, className }: Exercise3DViewerProps) {
  const [showMuscles, setShowMuscles] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const color = categoryColors[category] || '#22c55e';

  return (
    <div className={cn(
      'relative rounded-xl overflow-hidden bg-gradient-to-br from-bg-tertiary to-bg-secondary border border-border-secondary/50',
      className
    )} style={{ height: isFullscreen ? '100vh' : '320px', width: isFullscreen ? '100vw' : '100%' }}>
      <Canvas
        camera={{ position: [0, 0, 5], fov: 40 }}
        shadows
        gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
        style={{ width: '100%', height: '100%', display: 'block' }}
      >
        <Suspense fallback={
          <div className="absolute inset-0 flex items-center justify-center bg-bg-tertiary">
            <Dumbbell className="w-12 h-12 text-text-muted/50 animate-spin" />
          </div>
        }>
          <CanvasContent
            exerciseName={exerciseName}
            category={category}
            primaryMuscles={primaryMuscles}
            onLoad={() => setLoaded(true)}
          />
        </Suspense>
      </Canvas>

      {/* Overlay Controls */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Top bar */}
        <div className="absolute top-3 left-3 right-3 flex justify-between pointer-events-auto">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-bg-primary/80 backdrop-blur-sm flex items-center justify-center">
              <Dumbbell className="w-4 h-4" style={{ color }} />
            </div>
            <div className="bg-bg-primary/80 backdrop-blur-sm px-3 py-1.5 rounded-lg">
              <p className="text-sm font-bold text-text-primary">{exerciseName}</p>
              <p className="text-xs text-text-muted capitalize">{category.toLowerCase()}</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="bg-bg-primary/80 backdrop-blur-sm"
              onClick={() => setIsFullscreen(!isFullscreen)}
            >
              {isFullscreen ? <X className="w-4 h-4" /> : <Expand className="w-4 h-4" />}
            </Button>
          </div>
        </div>

        {/* Bottom controls */}
        <div className="absolute bottom-3 left-3 right-3 flex justify-center gap-2 pointer-events-auto">
          <Button
            variant="ghost"
            size="sm"
            className="bg-bg-primary/80 backdrop-blur-sm"
            onClick={() => setShowMuscles(!showMuscles)}
          >
            <Activity className="w-4 h-4 mr-1" />
            {showMuscles ? 'Hide' : 'Show'} Muscles
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="bg-bg-primary/80 backdrop-blur-sm"
            onClick={() => setIsPlaying(!isPlaying)}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="bg-bg-primary/80 backdrop-blur-sm"
          >
            <Volume2 className="w-4 h-4" />
          </Button>
        </div>

        {/* Muscle legend when shown */}
        {showMuscles && (
          <div className="absolute bottom-24 left-3 right-3 pointer-events-auto">
            <div className="bg-bg-primary/90 backdrop-blur-sm rounded-lg p-3 flex flex-wrap gap-2 justify-center">
              {primaryMuscles.slice(0, 6).map((muscle, i) => (
                <span
                  key={muscle}
                  className="flex items-center gap-1.5 px-2 py-1 text-xs rounded-full"
                  style={{
                    backgroundColor: `${muscleColors[muscle] || color}20`,
                    color: muscleColors[muscle] || color,
                    border: `1px solid ${muscleColors[muscle] || color}40`
                  }}
                >
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: muscleColors[muscle] || color }} />
                  {muscle}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Loading overlay */}
      {!loaded && (
        <motion.div
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ delay: 1, duration: 0.5 }}
          className="absolute inset-0 flex items-center justify-center bg-bg-primary/50 backdrop-blur-sm z-10"
        >
          <div className="text-center">
            <Dumbbell className="w-12 h-12 mx-auto text-text-muted/50 animate-spin mb-2" />
            <p className="text-text-secondary">Loading 3D model...</p>
          </div>
        </motion.div>
      )}
    </div>
  );
}

export default Exercise3DViewer;