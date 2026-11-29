'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Plus, Zap, Dumbbell, Clock, BarChart2, Trophy, RotateCcw, ChevronDown, ChevronUp, Check, X } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui';
import { Button } from '@/components/ui';
import { Badge } from '@/components/ui';
import { WorkoutSession } from '@/components/workout/WorkoutSession';

function NewSessionPageContent() {
  const searchParams = useSearchParams();
  const routineId = searchParams.get('routineId');
  const [session, setSession] = useState<any>(null);
  const [previousPerformance, setPreviousPerformance] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [routines, setRoutines] = useState<any[]>([]);
  const [showRoutineSelector, setShowRoutineSelector] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const init = async () => {
      await loadRoutines();
      if (routineId) {
        await startSessionFromRoutine(routineId);
      } else {
        setLoading(false);
      }
    };
    init();
  }, [routineId]);

  const loadRoutines = async () => {
    try {
      const res = await fetch('/api/workout-routines');
      const data = await res.json();
      setRoutines(data);
    } catch (error) {
      console.error('Failed to load routines:', error);
    }
  };

  const startSessionFromRoutine = async (id: string) => {
    setLoading(true);
    try {
      const res = await fetch('/api/workout-sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ routineId: id }),
      });
      if (res.ok) {
        const data = await res.json();
        setSession(data.session);
        setPreviousPerformance(data.previousSession?.exercises ?? []);
      } else {
        alert('Failed to start session from routine');
      }
    } catch (error) {
      console.error('Failed to start session:', error);
      alert('Failed to start session');
    } finally {
      setLoading(false);
    }
  };

  const startEmptySession = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/workout-sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Custom Workout' }),
      });
      if (res.ok) {
        const data = await res.json();
        setSession(data);
        setPreviousPerformance([]);
      } else {
        alert('Failed to start session');
      }
    } catch (error) {
      console.error('Failed to start session:', error);
      alert('Failed to start session');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateSet = async (sessionExerciseId: string, setNumber: number, data: any) => {
    try {
      await fetch(`/api/workout-sessions/${session.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionExerciseId, setNumber, ...data }),
      });
      setSession((prev: any) => ({
        ...prev,
        exercises: prev.exercises.map((ex: any) =>
          ex.id === sessionExerciseId
            ? { ...ex, sets: ex.sets.map((s: any) => s.setNumber === setNumber ? { ...s, ...data } : s) }
            : ex
        ),
      }));
    } catch (error) {
      console.error('Failed to update set:', error);
    }
  };

  const handleCompleteExercise = async (sessionExerciseId: string) => {
    try {
      await fetch(`/api/workout-sessions/${session.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'completeExercise', sessionExerciseId }),
      });
      setSession((prev: any) => ({
        ...prev,
        exercises: prev.exercises.map((ex: any) =>
          ex.id === sessionExerciseId ? { ...ex, completed: true } : ex
        ),
      }));
    } catch (error) {
      console.error('Failed to complete exercise:', error);
    }
  };

  const handleCompleteSession = async () => {
    setSaving(true);
    try {
      await fetch(`/api/workout-sessions/${session.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'complete' }),
      });
      window.location.href = '/workouts';
    } catch (error) {
      console.error('Failed to complete session:', error);
    } finally {
      setSaving(false);
    }
  };

  const handlePauseSession = async () => {
    try {
      await fetch(`/api/workout-sessions/${session.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'pause' }),
      });
      setSession((prev: any) => ({ ...prev, status: 'paused' }));
    } catch (error) {
      console.error('Failed to pause session:', error);
    }
  };

  const handleResumeSession = async () => {
    try {
      await fetch(`/api/workout-sessions/${session.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'resume' }),
      });
      setSession((prev: any) => ({ ...prev, status: 'active' }));
    } catch (error) {
      console.error('Failed to resume session:', error);
    }
  };

  const handleAddSet = async (sessionExerciseId: string) => {
    try {
      await fetch(`/api/workout-sessions/${session.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'addSet', sessionExerciseId }),
      });
      const res = await fetch(`/api/workout-sessions/${session.id}`);
      const data = await res.json();
      setSession(data);
    } catch (error) {
      console.error('Failed to add set:', error);
    }
  };

  const handleRemoveSet = async (sessionExerciseId: string, setNumber: number) => {
    try {
      await fetch(`/api/workout-sessions/${session.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'removeSet', sessionExerciseId, setNumber }),
      });
      const res = await fetch(`/api/workout-sessions/${session.id}`);
      const data = await res.json();
      setSession(data);
    } catch (error) {
      console.error('Failed to remove set:', error);
    }
  };

  const handleAddExercise = async (exerciseId: string) => {
    try {
      await fetch(`/api/workout-sessions/${session.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'addExercise', exerciseId }),
      });
      const res = await fetch(`/api/workout-sessions/${session.id}`);
      const data = await res.json();
      setSession(data);
    } catch (error) {
      console.error('Failed to add exercise:', error);
    }
  };

  const handleRemoveExercise = async (exerciseId: string) => {
    try {
      await fetch(`/api/workout-sessions/${session.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'removeExercise', exerciseId }),
      });
      const res = await fetch(`/api/workout-sessions/${session.id}`);
      const data = await res.json();
      setSession(data);
    } catch (error) {
      console.error('Failed to remove exercise:', error);
    }
  };

  const handleReorderExercises = async (exerciseOrders: any[]) => {
    try {
      await fetch(`/api/workout-sessions/${session.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reorderExercises', exerciseOrders }),
      });
      const res = await fetch(`/api/workout-sessions/${session.id}`);
      const data = await res.json();
      setSession(data);
    } catch (error) {
      console.error('Failed to reorder exercises:', error);
    }
  };

  const handleUpdateExerciseNotes = async (sessionExerciseId: string, notes: string) => {
    try {
      await fetch(`/api/workout-sessions/${session.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updateExerciseNotes', sessionExerciseId, notes }),
      });
    } catch (error) {
      console.error('Failed to update exercise notes:', error);
    }
  };

  const handleUpdateSessionNotes = async (notes: string) => {
    try {
      await fetch(`/api/workout-sessions/${session.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes }),
      });
    } catch (error) {
      console.error('Failed to update session notes:', error);
    }
  };

  const handleEndSession = () => {
    if (confirm('End this workout session? Progress will be saved.')) {
      window.location.href = '/workouts';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg-primary">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-12 h-12 rounded-full border-4 border-accent-blue border-t-transparent animate-spin"
        />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-bg-primary">
        <div className="max-w-4xl mx-auto px-8 py-12">
          {/* Header */}
          <div className="flex items-center justify-between mb-12">
            <div className="flex items-center gap-4">
              <button
                onClick={() => window.location.href = '/workouts'}
                className="w-10 h-10 rounded-xl flex items-center justify-center hover:bg-bg-tertiary transition-colors"
              >
                <ArrowLeft className="w-5 h-5 text-text-secondary" />
              </button>
              <div>
                <h1 className="text-4xl font-bold text-text-primary">New Workout</h1>
                <p className="text-text-muted mt-1">Choose a routine or start fresh</p>
              </div>
            </div>
          </div>

          {/* Templates Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <h2 className="text-2xl font-bold text-text-primary mb-8">Quick Start Templates</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { id: 'push', name: 'Push Day', icon: Zap, color: 'blue', exercises: 6, description: 'Chest, shoulders, triceps' },
                { id: 'pull', name: 'Pull Day', icon: RotateCcw, color: 'green', exercises: 6, description: 'Back, biceps' },
                { id: 'legs', name: 'Leg Day', icon: Trophy, color: 'orange', exercises: 5, description: 'Quads, hamstrings, glutes' },
              ].map((template, index) => (
                <motion.div
                  key={template.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 + 0.1 }}
                >
                  <button
                    onClick={() => startSessionFromRoutine(template.id)}
                    className="w-full p-6 rounded-2xl bg-bg-card hover:bg-bg-tertiary transition-all duration-200 text-left flex flex-col gap-4"
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-14 h-14 rounded-xl flex items-center justify-center bg-accent-${template.color}-bg/30`}>
                        <template.icon className={`w-7 h-7 text-accent-${template.color}`} />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-xl font-semibold text-text-primary">{template.name}</h3>
                        <p className="text-sm text-text-muted">{template.exercises} exercises • {template.description}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 pt-2 border-t border-border-primary">
                      <Zap className="w-4 h-4 text-accent-blue" />
                      <span className="text-xs text-text-muted">Start Workout</span>
                    </div>
                  </button>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Saved Routines */}
          {routines.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.2 }}
              className="mt-16"
            >
              <h2 className="text-2xl font-bold text-text-primary mb-8">Your Routines</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {routines.map((routine, index) => (
                  <motion.div
                    key={routine.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 + index * 0.1 }}
                  >
                    <button
                      onClick={() => startSessionFromRoutine(routine.id)}
                      className="w-full p-5 rounded-2xl bg-bg-card hover:bg-bg-tertiary transition-all duration-200 text-left flex gap-4"
                    >
                      <div className="w-12 h-12 rounded-xl bg-bg-tertiary flex items-center justify-center">
                        <Dumbbell className="w-5 h-5 text-text-muted" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-lg font-medium text-text-primary truncate">{routine.name}</h3>
                        <p className="text-sm text-text-muted">
                          {routine.exercises.length} exercises • {routine.exercises.reduce((s: number, e: any) => s + e.sets, 0)} sets
                        </p>
                      </div>
                    </button>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Start Empty Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.3 }}
            className="mt-16 mb-12"
          >
            <div className="bg-gradient-to-r from-bg-card to-bg-tertiary rounded-2xl p-8 text-center">
              <h3 className="text-xl font-medium text-text-primary mb-3">Custom Workout</h3>
              <p className="text-text-muted mb-6 max-w-md mx-auto">Build your workout from scratch - add exercises as you go</p>
              <button
                onClick={startEmptySession}
                className="px-8 py-3 rounded-xl bg-accent-green hover:bg-accent-green-dark transition-colors text-white font-medium"
              >
                <Plus className="w-5 h-5 mr-2 inline" />
                Start Empty Workout
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-primary">
      <WorkoutSession
        session={session}
        previousPerformance={previousPerformance}
        onUpdateSet={handleUpdateSet}
        onCompleteExercise={handleCompleteExercise}
        onCompleteSession={handleCompleteSession}
        onPauseSession={handlePauseSession}
        onResumeSession={handleResumeSession}
        onAddSet={handleAddSet}
        onRemoveSet={handleRemoveSet}
        onAddExercise={handleAddExercise}
        onRemoveExercise={handleRemoveExercise}
        onReorderExercises={handleReorderExercises}
        onUpdateExerciseNotes={handleUpdateExerciseNotes}
        onUpdateSessionNotes={handleUpdateSessionNotes}
        onEndSession={handleEndSession}
      />
    </div>
  );
}

export default function NewSessionPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-bg-primary">
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-12 h-12 rounded-full border-4 border-accent-blue border-t-transparent animate-spin"
        />
      </div>
    }>
      <NewSessionPageContent />
    </Suspense>
  );
}