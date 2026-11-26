'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, Check, RotateCcw, Dumbbell, Clock, BarChart2, Trophy, Zap, Save, Flag } from 'lucide-react';
import { Card, CardContent } from '@/components/ui';
import { Button } from '@/components/ui';
import { Badge } from '@/components/ui';
import { WorkoutSession } from '@/components/workout/WorkoutSession';

export default function WorkoutSessionPage({ params }: { params: Promise<{ id: string }> }) {
  const [session, setSession] = useState<any>(null);
  const [previousPerformance, setPreviousPerformance] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadSession();
  }, []);

  const loadSession = async () => {
    const { id } = await params;
    try {
      const [sessionRes, prevRes] = await Promise.all([
        fetch(`/api/workout-sessions/${id}`),
        fetch(`/api/workout-sessions/${id}/previous-performance`),
      ]);
      const sessionData = await sessionRes.json();
      const prevData = await prevRes.json();
      setSession(sessionData);
      setPreviousPerformance(prevData);
    } catch (error) {
      console.error('Failed to load session:', error);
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
      // Reload session to get new set
      loadSession();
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
      loadSession();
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
      loadSession();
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
      loadSession();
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
      loadSession();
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
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg-primary">
        <Card variant="default" className="max-w-md w-full mx-4">
          <CardContent className="py-12 text-center">
            <Dumbbell className="w-12 h-12 text-text-muted mx-auto mb-4" />
            <h2 className="text-xl font-bold text-text-primary mb-2">Session Not Found</h2>
            <p className="text-text-secondary mb-4">This workout session could not be loaded.</p>
            <Button variant="secondary" onClick={() => window.location.href = '/workouts'}>
              Back to Workouts
            </Button>
          </CardContent>
        </Card>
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