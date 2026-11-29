'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowLeft, Plus, Zap, Dumbbell, Clock, BarChart2, Trophy, RotateCcw } from 'lucide-react';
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
      // Reload to get updated session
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
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-accent-blue border-t-transparent" />
      </div>
    );
  }

  if (!session) {
    // Show routine selector
    return (
      <div className="p-4 md:p-6 lg:p-8 space-y-6 min-h-screen">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => window.location.href = '/workouts'}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-text-primary">New Workout</h1>
            <p className="text-text-secondary">Choose a routine or start fresh</p>
          </div>
        </div>

        {/* Quick Start Templates */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h2 className="text-xl font-bold text-text-primary mb-4">Templates</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { id: 'push', name: 'Push Day', icon: Zap, color: 'blue', exercises: 6 },
              { id: 'pull', name: 'Pull Day', icon: RotateCcw, color: 'green', exercises: 6 },
              { id: 'legs', name: 'Leg Day', icon: Trophy, color: 'orange', exercises: 5 },
            ].map((template) => (
              <motion.div key={template.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
                <Button
                  variant="default"
                  className="h-32 flex-col gap-3 p-6 text-left"
                  onClick={() => startSessionFromRoutine(template.id)}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center bg-accent-${template.color}-bg/30`}>
                      <template.icon className={`w-6 h-6 text-accent-${template.color}`} />
                    </div>
                    <div>
                      <p className="font-bold text-text-primary">{template.name}</p>
                      <p className="text-sm text-text-muted">{template.exercises} exercises</p>
                    </div>
                  </div>
                  <Zap className="w-5 h-5 text-accent-blue" />
                </Button>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Saved Routines */}
        {routines.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <h2 className="text-xl font-bold text-text-primary mb-4">Your Routines</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {routines.map((routine) => (
                <motion.div key={routine.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
                  <Button
                    variant="default"
                    className="h-28 flex-col gap-2 p-4 text-left"
                    onClick={() => startSessionFromRoutine(routine.id)}
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-bg-tertiary flex items-center justify-center">
                        <Dumbbell className="w-4 h-4 text-text-muted" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-text-primary truncate">{routine.name}</p>
                        <p className="text-xs text-text-muted">{routine.exercises.length} exercises • {routine.exercises.reduce((s: number, e: any) => s + e.sets, 0)} sets</p>
                      </div>
                    </div>
                  </Button>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Start Empty */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="text-center"
        >
          <Button variant="secondary" size="lg" onClick={startEmptySession} className="w-full max-w-md">
            <Plus className="w-5 h-5 mr-2" />
            Start Empty Workout
          </Button>
          <p className="text-sm text-text-muted mt-2">Build your workout as you go</p>
        </motion.div>
      </div>
    );
  }

  return (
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
  );
}

export default function NewSessionPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-bg-primary"><div className="animate-spin rounded-full h-12 w-12 border-4 border-accent-blue border-t-transparent" /></div>}>
      <NewSessionPageContent />
    </Suspense>
  );
}