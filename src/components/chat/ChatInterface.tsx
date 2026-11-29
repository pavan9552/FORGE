'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Send, X, Edit, Trash2, Check, Loader2, Sparkles, Dumbbell, Utensils, Droplets, Footprints, Moon, Scale, Target, MessageSquare, ChevronDown, ChevronUp, Plus, Minus, Save, AlertTriangle, Mic, MicOff } from 'lucide-react';
import { cn } from '@/lib/utils';

// Type definitions for Web Speech API
interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionResultList {
  length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  length: number;
  item(index: number): SpeechRecognitionAlternative;
  isFinal: boolean;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionStatic {
  new(): SpeechRecognition;
  prototype: SpeechRecognition;
}

interface SpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: Event) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

declare global {
  interface Window {
    SpeechRecognition: SpeechRecognitionStatic;
    webkitSpeechRecognition: SpeechRecognitionStatic;
  }
}

// Voice recognition hook
function useVoiceRecognition() {
  const [isListening, setIsListening] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [recognition, setRecognition] = useState<SpeechRecognition | null>(null);

  useEffect(() => {
    // Check if Web Speech API is available
    const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognitionAPI) return;

    const recognitionInstance = new SpeechRecognitionAPI();
    recognitionInstance.continuous = false;
    recognitionInstance.interimResults = true;
    recognitionInstance.lang = 'en-US';

    recognitionInstance.onresult = (event: SpeechRecognitionEvent) => {
      const last = event.results[event.results.length - 1];
      const text = last[0]?.transcript || '';
      setVoiceTranscript(text);

      if (last.isFinal) {
        setIsListening(false);
      }
    };

    recognitionInstance.onerror = () => {
      setIsListening(false);
      setVoiceTranscript('');
    };

    setRecognition(recognitionInstance);

    return () => {
      recognitionInstance?.abort();
    };
  }, []);

  const startListening = () => {
    setVoiceTranscript('');
    setIsListening(true);
    recognition?.start();
  };

  const stopListening = () => {
    setIsListening(false);
    recognition?.stop();
  };

  return { isListening, transcript: voiceTranscript, startListening, stopListening };
}

interface ParsedFullWorkout {
  workoutType?: string;
  exercises: Array<{
    exerciseId: string;
    exerciseName: string;
    confidence: number;
    sets: Array<{ weight: number; reps: number; rir?: number; rpe?: number; isWarmup?: boolean }>;
    isIncomplete?: boolean;
    missingFields?: string[];
    notes?: string;
  }>;
  duration?: number;
  rpe?: number;
  notes?: string;
  date: Date;
}

interface FullWorkoutEditorProps {
  parsed: ParsedFullWorkout;
  onSave: (action: string, data: Record<string, unknown>) => void;
  onCancel: () => void;
}

function FullWorkoutEditor({ parsed, onSave, onCancel }: FullWorkoutEditorProps) {
  const [exercises, setExercises] = useState(parsed.exercises);
  const [workoutType, setWorkoutType] = useState(parsed.workoutType || '');
  const [duration, setDuration] = useState(parsed.duration?.toString() || '');
  const [sessionRpe, setSessionRpe] = useState(parsed.rpe?.toString() || '');
  const [sessionNotes, setSessionNotes] = useState(parsed.notes || '');

  const updateExercise = (exIndex: number, field: string, value: unknown) => {
    setExercises(prev => prev.map((ex, i) => {
      if (i !== exIndex) return ex;
      return { ...ex, [field]: value };
    }));
  };

  const updateSet = (exIndex: number, setIndex: number, field: string, value: number) => {
    setExercises(prev => prev.map((ex, i) => {
      if (i !== exIndex) return ex;
      return {
        ...ex,
        sets: ex.sets.map((s, si) => si === setIndex ? { ...s, [field]: value } : s)
      };
    }));
  };

  const addSet = (exIndex: number) => {
    setExercises(prev => prev.map((ex, i) => {
      if (i !== exIndex) return ex;
      return {
        ...ex,
        sets: [...ex.sets, { weight: 0, reps: 0 }]
      };
    }));
  };

  const removeSet = (exIndex: number, setIndex: number) => {
    setExercises(prev => prev.map((ex, i) => {
      if (i !== exIndex) return ex;
      if (ex.sets.length <= 1) return ex;
      return {
        ...ex,
        sets: ex.sets.filter((_, si) => si !== setIndex)
      };
    }));
  };

  const addExercise = () => {
    setExercises(prev => [...prev, {
      exerciseId: '',
      exerciseName: '',
      confidence: 0,
      sets: [{ weight: 0, reps: 0 }],
      isIncomplete: true,
      missingFields: ['exercise', 'sets'],
    }]);
  };

  const removeExercise = (exIndex: number) => {
    if (exercises.length <= 1) return;
    setExercises(prev => prev.filter((_, i) => i !== exIndex));
  };

  const handleSave = () => {
    const updatedParsed: ParsedFullWorkout = {
      ...parsed,
      workoutType: workoutType || undefined,
      duration: duration ? parseInt(duration, 10) : undefined,
      rpe: sessionRpe ? parseFloat(sessionRpe) : undefined,
      notes: sessionNotes || undefined,
      exercises: exercises.map(ex => ({
        ...ex,
        isIncomplete: ex.exerciseName === '' || ex.sets.some(s => s.weight === 0 || s.reps === 0),
        missingFields: [
          ...(ex.exerciseName === '' ? ['exercise'] : []),
          ...(ex.sets.some(s => s.weight === 0) ? ['weight'] : []),
          ...(ex.sets.some(s => s.reps === 0) ? ['reps'] : []),
        ].length > 0 ? [...(ex.exerciseName === '' ? ['exercise'] : []), ...(ex.sets.some(s => s.weight === 0) ? ['weight'] : []), ...(ex.sets.some(s => s.reps === 0) ? ['reps'] : [])] : undefined,
      })),
    };
    onSave('confirm_full_workout', { parsedFullWorkout: updatedParsed });
  };

  return (
    <div className="bg-accent-green-bg border border-accent-green-border rounded-xl p-4 mb-3 animate-slide-up">
      <div className="flex items-start justify-between mb-3">
        <h4 className="font-semibold text-accent-green flex items-center gap-2">
          <Sparkles className="w-4 h-4" />
          Edit Workout Details
        </h4>
        <button
          onClick={onCancel}
          className="p-1 rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-tertiary transition-colors"
          aria-label="Dismiss"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Workout header fields */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1">Workout Type</label>
          <select
            value={workoutType}
            onChange={(e) => setWorkoutType(e.target.value)}
            className="w-full px-3 py-2 bg-bg-tertiary border border-border-primary rounded-lg text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-green text-sm"
          >
            <option value="">Custom</option>
            <option value="push">Push</option>
            <option value="pull">Pull</option>
            <option value="legs">Legs</option>
            <option value="full_body">Full Body</option>
            <option value="upper">Upper</option>
            <option value="lower">Lower</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1">Duration (min)</label>
          <input
            type="number"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            className="w-full px-3 py-2 bg-bg-tertiary border border-border-primary rounded-lg text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-green text-sm"
            min="0"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-text-secondary mb-1">Session RPE (1-10)</label>
          <input
            type="number"
            value={sessionRpe}
            onChange={(e) => setSessionRpe(e.target.value)}
            className="w-full px-3 py-2 bg-bg-tertiary border border-border-primary rounded-lg text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-green text-sm"
            min="1"
            max="10"
            step="0.5"
          />
        </div>
      </div>

      <div className="mb-4">
        <label className="block text-xs font-medium text-text-secondary mb-1">Session Notes</label>
        <textarea
          value={sessionNotes}
          onChange={(e) => setSessionNotes(e.target.value)}
          rows={2}
          className="w-full px-3 py-2 bg-bg-tertiary border border-border-primary rounded-lg text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-green text-sm resize-none"
          placeholder="Optional notes about this workout..."
        />
      </div>

      {/* Exercises */}
      <div className="space-y-4 mb-4 max-h-96 overflow-y-auto">
        {exercises.map((ex, exIndex) => (
          <div key={`${ex.exerciseId}-${exIndex}`} className="bg-bg-tertiary rounded-lg p-3 border border-border-primary">
            <div className="flex items-center justify-between mb-3">
              <h5 className="font-medium text-text-primary">Exercise {exIndex + 1}</h5>
              {exercises.length > 1 && (
                <button
                  onClick={() => removeExercise(exIndex)}
                  className="p-1 text-text-muted hover:text-red-500 transition-colors"
                  aria-label="Remove exercise"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-text-secondary mb-1">Exercise Name</label>
                <input
                  type="text"
                  value={ex.exerciseName}
                  onChange={(e) => updateExercise(exIndex, 'exerciseName', e.target.value)}
                  className="w-full px-3 py-2 bg-bg-primary border border-border-primary rounded-lg text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-green text-sm"
                  placeholder="e.g., Bench Press"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">Confidence</label>
                <input
                  type="number"
                  value={Math.round(ex.confidence * 100)}
                  readOnly
                  className="w-full px-3 py-2 bg-bg-primary border border-border-primary rounded-lg text-text-secondary text-sm"
                />
              </div>
            </div>

            {ex.missingFields && ex.missingFields.length > 0 && (
              <div className="flex items-center gap-2 mb-3 p-2 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                <AlertTriangle className="w-4 h-4 text-yellow-500 flex-shrink-0" />
                <span className="text-xs text-yellow-500">
                  Missing: {ex.missingFields.join(', ')}
                </span>
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs text-text-secondary mb-1">
                <span className="w-16 font-medium">Set</span>
                <span className="flex-1 font-medium">Weight (kg)</span>
                <span className="w-16 font-medium">Reps</span>
                <span className="w-16 font-medium">RIR</span>
                <span className="w-16 font-medium">RPE</span>
                <span className="w-8"></span>
              </div>
              {ex.sets.map((set, setIndex) => (
                <div key={setIndex} className="flex items-center gap-2">
                  <span className="w-16 text-text-secondary text-sm">Set {setIndex + 1}</span>
                  <input
                    type="number"
                    value={set.weight}
                    onChange={(e) => updateSet(exIndex, setIndex, 'weight', parseFloat(e.target.value) || 0)}
                    className="flex-1 px-2 py-1.5 bg-bg-primary border border-border-primary rounded text-text-primary focus:outline-none focus:ring-1 focus:ring-accent-green text-sm"
                    min="0"
                    step="0.5"
                    placeholder="0"
                  />
                  <input
                    type="number"
                    value={set.reps}
                    onChange={(e) => updateSet(exIndex, setIndex, 'reps', parseInt(e.target.value, 10) || 0)}
                    className="w-16 px-2 py-1.5 bg-bg-primary border border-border-primary rounded text-text-primary focus:outline-none focus:ring-1 focus:ring-accent-green text-sm"
                    min="0"
                    placeholder="0"
                  />
                  <input
                    type="number"
                    value={set.rir ?? 0}
                    onChange={(e) => updateSet(exIndex, setIndex, 'rir', e.target.value ? parseFloat(e.target.value) : 0)}
                    className="w-16 px-2 py-1.5 bg-bg-primary border border-border-primary rounded text-text-primary focus:outline-none focus:ring-1 focus:ring-accent-green text-sm"
                    min="0"
                    max="10"
                    step="0.5"
                    placeholder="RIR"
                  />
                  <input
                    type="number"
                    value={set.rpe ?? 0}
                    onChange={(e) => updateSet(exIndex, setIndex, 'rpe', e.target.value ? parseFloat(e.target.value) : 0)}
                    className="w-16 px-2 py-1.5 bg-bg-primary border border-border-primary rounded text-text-primary focus:outline-none focus:ring-1 focus:ring-accent-green text-sm"
                    min="1"
                    max="10"
                    step="0.5"
                    placeholder="RPE"
                  />
                  <div className="flex items-center gap-1 w-8">
                    <button
                      onClick={() => removeSet(exIndex, setIndex)}
                      className="p-1 text-text-muted hover:text-red-500 transition-colors"
                      aria-label="Remove set"
                      disabled={ex.sets.length <= 1}
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => addSet(exIndex)}
                      className="p-1 text-text-muted hover:text-accent-green transition-colors"
                      aria-label="Add set"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-3">
              <label className="block text-xs font-medium text-text-secondary mb-1">Exercise Notes</label>
              <input
                type="text"
                value={ex.notes || ''}
                onChange={(e) => updateExercise(exIndex, 'notes', e.target.value)}
                className="w-full px-3 py-2 bg-bg-primary border border-border-primary rounded-lg text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-green text-sm"
                placeholder="Optional notes for this exercise..."
              />
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2 mb-4">
        <button
          onClick={addExercise}
          className="flex items-center gap-2 px-3 py-2 bg-bg-tertiary border border-border-primary rounded-lg text-text-secondary hover:border-accent-green hover:text-text-primary transition-all duration-200 text-sm"
        >
          <Plus className="w-4 h-4" />
          Add Exercise
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={handleSave}
          className="px-4 py-2 bg-accent-green text-text-inverse rounded-lg text-sm font-medium hover:bg-accent-green/90 transition-colors flex items-center gap-2"
        >
          <Save className="w-4 h-4" />
          Save & Log Workout
        </button>
        <button
          onClick={onCancel}
          className="px-4 py-2 bg-bg-tertiary text-text-primary rounded-lg text-sm font-medium hover:bg-border-primary transition-colors"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  type?: 'text' | 'confirmation' | 'exercise' | 'nutrition' | 'workout_summary' | 'progress_insight';
  metadata?: Record<string, unknown>;
  isStreaming?: boolean;
}

interface ConfirmationCardProps {
  title: string;
  data: Record<string, unknown>;
  actions: Array<{ label: string; action: string; data?: Record<string, unknown> }>;
  onAction: (action: string, data: Record<string, unknown>) => void;
  onCancel: () => void;
}

function ConfirmationCard({ title, data, actions, onAction, onCancel }: ConfirmationCardProps) {
  return (
    <div className="bg-accent-green-bg border border-accent-green-border rounded-xl p-4 mb-3 animate-slide-up">
      <div className="flex items-start justify-between mb-3">
        <h4 className="font-semibold text-accent-green flex items-center gap-2">
          <Sparkles className="w-4 h-4" />
          {title}
        </h4>
        <button
          onClick={onCancel}
          className="p-1 rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-tertiary transition-colors"
          aria-label="Dismiss"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="space-y-2 mb-3 text-sm text-text-secondary">
        {Object.entries(data).map(([key, value]) => (
          <div key={key} className="flex flex-col gap-1">
            <span className="font-medium text-text-primary capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}</span>
            <pre className="whitespace-pre-wrap text-text-secondary bg-bg-tertiary rounded-lg p-2 text-xs overflow-x-auto">{String(value)}</pre>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {actions.map((action) => (
          <button
            key={action.action}
            onClick={() => onAction(action.action, action.data || {})}
            className={cn(
              'px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200',
              action.action.startsWith('confirm') || action.action.startsWith('cancel')
                ? 'bg-accent-green text-text-inverse hover:bg-accent-green/90'
                : 'bg-bg-tertiary text-text-primary hover:bg-border-primary'
            )}
          >
            {action.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function MessageBubble({ message, onConfirm, onEdit, onDelete, isEditing, onSaveEdit }: {
  message: ChatMessage;
  onConfirm?: (action: string, data: Record<string, unknown>) => void;
  onEdit?: (id: string) => void;
  onDelete?: (id: string) => void;
  isEditing?: string;
  onSaveEdit?: (id: string, content: string) => void;
}) {
  const [editContent, setEditContent] = useState(message.content);

  if (message.type === 'confirmation' && message.metadata?.parsedFullWorkout) {
    const parsed = message.metadata.parsedFullWorkout as {
      workoutType?: string;
      exercises: Array<{
        exerciseName: string;
        confidence: number;
        sets: Array<{ weight: number; reps: number; rir?: number; rpe?: number; isWarmup?: boolean }>;
        isIncomplete?: boolean;
        missingFields?: string[];
        notes?: string;
      }>;
      duration?: number;
      rpe?: number;
      date: Date;
    };

    const exerciseCount = parsed.exercises.length;
    const hasIncomplete = parsed.exercises.some(e => e.isIncomplete);

    return (
      <ConfirmationCard
        title="Log Complete Workout"
        data={{
          Workout: parsed.workoutType ? `${parsed.workoutType.charAt(0).toUpperCase() + parsed.workoutType.slice(1)}` : 'Custom',
          Exercises: parsed.exercises.map((ex, i) => {
            const setsStr = ex.sets.map((s, si) => {
              if (s.weight === 0 && s.reps === 0) return `Set ${si + 1}: [missing weight/reps]`;
              if (s.weight === 0) return `Set ${si + 1}: [missing weight] × ${s.reps} reps`;
              if (s.reps === 0) return `Set ${si + 1}: ${s.weight}kg × [missing reps]`;
              return `Set ${si + 1}: ${s.weight}kg × ${s.reps} reps${s.rir !== undefined ? ` (RIR ${s.rir})` : ''}${s.rpe !== undefined ? ` (RPE ${s.rpe})` : ''}`;
            }).join(', ');
            return `${i + 1}. **${ex.exerciseName}** (${Math.round(ex.confidence * 100)}%): ${setsStr}${ex.isIncomplete ? ' ⚠️ incomplete' : ''}`;
          }).join('\n'),
          Duration: parsed.duration ? `${parsed.duration} min` : 'Not specified',
          'Session RPE': parsed.rpe ? `${parsed.rpe}/10` : 'Not specified',
          Date: new Date(parsed.date).toLocaleDateString(),
        }}
        actions={[
          { label: hasIncomplete ? 'Log Anyway (fill later)' : 'Confirm & Log All', action: 'confirm_full_workout', data: { parsedFullWorkout: parsed } },
          { label: 'Edit Exercises', action: 'edit_full_workout', data: { parsedFullWorkout: parsed } },
          { label: 'Cancel', action: 'cancel', data: {} },
        ]}
        onAction={onConfirm!}
        onCancel={() => onConfirm!('cancel', {})}
      />
    );
  }

  if (message.type === 'confirmation' && message.metadata?.editFullWorkout) {
    const parsed = message.metadata.editFullWorkout as {
      workoutType?: string;
      exercises: Array<{
        exerciseId: string;
        exerciseName: string;
        confidence: number;
        sets: Array<{ weight: number; reps: number; rir?: number; rpe?: number; isWarmup?: boolean }>;
        isIncomplete?: boolean;
        missingFields?: string[];
        notes?: string;
      }>;
      duration?: number;
      rpe?: number;
      notes?: string;
      date: Date;
    };

    return (
      <FullWorkoutEditor
        parsed={parsed}
        onSave={onConfirm!}
        onCancel={() => onConfirm!('cancel', {})}
      />
    );
  }

  if (message.type === 'confirmation' && message.metadata?.parsedWorkout) {
    const parsed = message.metadata.parsedWorkout as {
      exerciseName: string;
      sets: Array<{ weight: number; reps: number; rir?: number; rpe?: number; isWarmup?: boolean }>;
      date: Date;
    };
    return (
      <ConfirmationCard
        title="Log Workout Set"
        data={{
          Exercise: parsed.exerciseName,
          Sets: parsed.sets.map((s, i) => `Set ${i + 1}: ${s.weight}kg × ${s.reps} reps${s.rir !== undefined ? ` (RIR ${s.rir})` : ''}${s.rpe !== undefined ? ` (RPE ${s.rpe})` : ''}`).join('\n'),
          Date: new Date(parsed.date).toLocaleDateString(),
        }}
        actions={[
          { label: 'Confirm & Log', action: 'confirm_workout', data: { parsedWorkout: parsed } },
          { label: 'Edit Details', action: 'edit_workout', data: { parsedWorkout: parsed } },
          { label: 'Cancel', action: 'cancel', data: {} },
        ]}
        onAction={onConfirm!}
        onCancel={() => onConfirm!('cancel', {})}
      />
    );
  }

  if (message.type === 'confirmation' && message.metadata?.parsedNutrition) {
    const parsed = message.metadata.parsedNutrition as {
      mealType: string;
      foods: Array<{ quantity: number; unit: string; name: string; calories: number; protein: number; carbs: number; fat: number }>;
    };
    const totalCalories = parsed.foods.reduce((sum, f) => sum + f.calories, 0);
    const totalProtein = parsed.foods.reduce((sum, f) => sum + f.protein, 0);
    const totalCarbs = parsed.foods.reduce((sum, f) => sum + f.carbs, 0);
    const totalFat = parsed.foods.reduce((sum, f) => sum + f.fat, 0);

    return (
      <ConfirmationCard
        title="Log Nutrition"
        data={{
          Meal: parsed.mealType.replace('_', ' '),
          Foods: parsed.foods.map(f => `${f.quantity}${f.unit} ${f.name} - ${f.calories} cal, ${f.protein}g P / ${f.carbs}g C / ${f.fat}g F`).join('\n'),
          Totals: `Total: ${totalCalories} cal | ${totalProtein.toFixed(1)}g P | ${totalCarbs.toFixed(1)}g C | ${totalFat.toFixed(1)}g F`,
        }}
        actions={[
          { label: 'Confirm & Log', action: 'confirm_nutrition', data: { parsedNutrition: parsed } },
          { label: 'Edit Quantities', action: 'edit_nutrition', data: { parsedNutrition: parsed } },
          { label: 'Cancel', action: 'cancel', data: {} },
        ]}
        onAction={onConfirm!}
        onCancel={() => onConfirm!('cancel', {})}
      />
    );
  }

  if (message.type === 'confirmation' && message.metadata?.waterAmount) {
    const waterAmount = message.metadata.waterAmount as number;
    return (
      <ConfirmationCard
        title="Log Water"
        data={{ Amount: `${waterAmount.toFixed(2)}L` }}
        actions={[
          { label: 'Confirm', action: 'confirm_water', data: { amount: waterAmount } },
          { label: 'Cancel', action: 'cancel', data: {} },
        ]}
        onAction={onConfirm!}
        onCancel={() => onConfirm!('cancel', {})}
      />
    );
  }

  if (message.type === 'confirmation' && message.metadata?.steps) {
    const steps = message.metadata.steps as number;
    return (
      <ConfirmationCard
        title="Log Steps"
        data={{ Steps: steps.toLocaleString() }}
        actions={[
          { label: 'Confirm', action: 'confirm_steps', data: { steps } },
          { label: 'Cancel', action: 'cancel', data: {} },
        ]}
        onAction={onConfirm!}
        onCancel={() => onConfirm!('cancel', {})}
      />
    );
  }

  if (message.type === 'confirmation' && message.metadata?.weight) {
    const weight = message.metadata.weight as number;
    return (
      <ConfirmationCard
        title="Log Weight"
        data={{ Weight: `${weight.toFixed(1)}kg` }}
        actions={[
          { label: 'Confirm', action: 'confirm_weight', data: { weight } },
          { label: 'Cancel', action: 'cancel', data: {} },
        ]}
        onAction={onConfirm!}
        onCancel={() => onConfirm!('cancel', {})}
      />
    );
  }

  const isOwn = message.role === 'user';
  const isCurrentEdit = isEditing === message.id;

  return (
    <div className={cn('flex gap-3 mb-4 animate-fade-in', isOwn && 'flex-row-reverse')}>
      <div className={cn(
        'flex-1 max-w-[85%]',
        isOwn ? 'items-end' : 'items-start'
      )}>
        {!isOwn && (
          <div className="w-8 h-8 rounded-full bg-accent-green-bg flex items-center justify-center mr-2 flex-shrink-0">
            <Dumbbell className="w-4 h-4 text-accent-green" />
          </div>
        )}
        <div className={cn(
          'relative rounded-2xl px-4 py-3',
          isOwn
            ? 'bg-accent-green text-text-inverse rounded-tr-none'
            : 'bg-bg-secondary border border-border-primary rounded-tl-none'
        )}>
          {isCurrentEdit ? (
            <div className="flex flex-col gap-2">
              <textarea
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                className="w-full min-h-[60px] p-2 bg-bg-tertiary border border-border-primary rounded-lg text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-green resize-none"
                rows={3}
              />
              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => onSaveEdit!(message.id, editContent)}
                  className="px-3 py-1 bg-accent-green text-text-inverse rounded-lg text-sm hover:bg-accent-green/90"
                >
                  Save
                </button>
                <button
                  onClick={() => onEdit!(message.id)}
                  className="px-3 py-1 bg-bg-tertiary text-text-primary rounded-lg text-sm hover:bg-border-primary"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="whitespace-pre-wrap text-sm">{message.content}</div>
              <div className="flex items-center gap-2 mt-2">
                <span className="text-xs text-text-muted">{new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                {isOwn && (
                  <div className="flex items-center gap-1 ml-auto">
                    <button
                      onClick={() => onEdit!(message.id)}
                      className="p-1 text-text-muted hover:text-text-primary transition-colors"
                      aria-label="Edit message"
                    >
                      <Edit className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => onDelete!(message.id)}
                      className="p-1 text-text-muted hover:text-red-500 transition-colors"
                      aria-label="Delete message"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
      {isOwn && (
        <div className="w-8 h-8 rounded-full bg-accent-blue-bg flex items-center justify-center ml-2 flex-shrink-0">
          <MessageSquare className="w-4 h-4 text-accent-blue" />
        </div>
      )}
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex gap-3 mb-4 animate-fade-in">
      <div className="w-8 h-8 rounded-full bg-accent-green-bg flex items-center justify-center flex-shrink-0">
        <Dumbbell className="w-4 h-4 text-accent-green" />
      </div>
      <div className="bg-bg-secondary border border-border-primary rounded-2xl rounded-tl-none px-4 py-3">
        <div className="flex gap-1 items-center h-6">
          <span className="w-2 h-2 bg-accent-green rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
          <span className="w-2 h-2 bg-accent-green rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
          <span className="w-2 h-2 bg-accent-green rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
      </div>
    </div>
  );
}

function SuggestedPrompts({ onSelect }: { onSelect: (prompt: string) => void }) {
  const prompts = [
    { label: 'Log workout', prompt: 'I did bench press 60kg for 3 sets of 10', icon: Dumbbell },
    { label: 'Log food', prompt: 'I ate 200g chicken and 150g rice for lunch', icon: Utensils },
    { label: 'Log water', prompt: 'I drank 500ml water', icon: Droplets },
    { label: 'Exercise help', prompt: 'How do I do a proper deadlift?', icon: Target },
    { label: 'Progress check', prompt: 'What should I progress on this week?', icon: Sparkles },
    { label: 'Recovery', prompt: 'How is my recovery looking?', icon: Moon },
  ];

  return (
    <div className="flex flex-wrap gap-2 mb-4">
      {prompts.map((p) => (
        <button
          key={p.label}
          onClick={() => onSelect(p.prompt)}
          className="flex items-center gap-2 px-3 py-2 bg-bg-secondary border border-border-primary rounded-xl text-sm text-text-secondary hover:border-accent-green hover:text-text-primary transition-all duration-200"
        >
          <p.icon className="w-4 h-4" />
          <span>{p.label}</span>
        </button>
      ))}
    </div>
  );
}

export function ChatInterface() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Voice recognition support
  const { isListening, transcript, startListening, stopListening } = useVoiceRecognition();

  // Sync transcript to input (when listening stops, transcript is finalized)
  useEffect(() => {
    if (!isListening && transcript.trim()) {
      setInput(prev => prev + transcript.trim() + ' ');
    }
  }, [isListening, transcript]);

  // Focus textarea when user clicks the mic button
  const handleMicClick = () => {
    if (!isListening) {
      startListening();
      textareaRef.current?.focus();
    } else {
      stopListening();
    }
  };

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    const currentInput = input;
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: currentInput, history: messages }),
      });

      const data = await response.json();

      if (data.error) {
        throw new Error(data.error);
      }

      const assistantMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: data.message,
        timestamp: new Date(),
        type: data.type,
        metadata: data.metadata,
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Chat error:', error);
      const errorMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
        timestamp: new Date(),
        type: 'text',
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirm = async (action: string, data: Record<string, unknown>) => {
    if (action === 'cancel') {
      // Remove the confirmation message
      setMessages(prev => prev.slice(0, -1));
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, data }),
      });

      const result = await response.json();

      // Handle edit_full_workout - show editing interface
      if (result.type === 'edit_full_workout') {
        setMessages(prev => [
          ...prev.slice(0, -1),
          {
            id: crypto.randomUUID(),
            role: 'assistant',
            content: 'Edit your workout details below:',
            timestamp: new Date(),
            type: 'confirmation',
            metadata: { editFullWorkout: result.metadata?.parsedFullWorkout },
          }
        ]);
        setIsLoading(false);
        return;
      }

      if (result.success) {
        // Replace the confirmation message with success message
        setMessages(prev => [
          ...prev.slice(0, -1),
          {
            id: crypto.randomUUID(),
            role: 'assistant',
            content: result.message,
            timestamp: new Date(),
            type: 'text',
          }
        ]);
      } else {
        // Show error but keep confirmation card
        const errorMessage: ChatMessage = {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: result.message,
          timestamp: new Date(),
          type: 'text',
        };
        setMessages(prev => [...prev, errorMessage]);
      }
    } catch (error) {
      console.error('Confirmation error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (id: string) => {
    setEditingId(id);
  };

  const handleSaveEdit = (id: string, content: string) => {
    setMessages(prev => prev.map(m => m.id === id ? { ...m, content } : m));
    setEditingId(null);
  };

  const handleDelete = (id: string) => {
    setMessages(prev => prev.filter(m => m.id !== id));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSuggestedPrompt = (prompt: string) => {
    setInput(prompt);
    textareaRef.current?.focus();
  };

  const handleClearHistory = () => {
    if (confirm('Clear all chat history? This cannot be undone.')) {
      setMessages([]);
    }
  };

  return (
    <div className="flex flex-col h-full bg-bg-primary">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border-primary bg-bg-secondary">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-accent-green-bg flex items-center justify-center">
            <Dumbbell className="w-5 h-5 text-accent-green" />
          </div>
          <div>
            <h2 className="font-bold text-text-primary">FORGE Assistant</h2>
            <p className="text-xs text-text-muted">Local AI • No API keys • Private</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleClearHistory}
            className="p-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-tertiary transition-colors"
            title="Clear chat history"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2" role="log" aria-live="polite">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center py-12">
            <div className="w-16 h-16 rounded-2xl bg-accent-green-bg flex items-center justify-center mb-4">
              <Sparkles className="w-8 h-8 text-accent-green" />
            </div>
            <h3 className="text-lg font-semibold text-text-primary mb-2">Start a conversation</h3>
            <p className="text-text-muted max-w-xs">
              Ask me to log workouts, track nutrition, check progress, or get exercise guidance — all using natural language.
            </p>
            <SuggestedPrompts onSelect={handleSuggestedPrompt} />
          </div>
        )}

        {messages.map((message) => (
          <MessageBubble
            key={message.id}
            message={message}
            onConfirm={handleConfirm}
            onEdit={handleEdit}
            onDelete={handleDelete}
            isEditing={editingId ?? undefined}
            onSaveEdit={handleSaveEdit}
          />
        ))}

        {isLoading && <TypingIndicator />}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-border-primary bg-bg-secondary">
        <div className="flex items-end gap-3">
          {/* Voice Input Button */}
          <button
            onClick={handleMicClick}
            disabled={isLoading}
            className={cn(
              'p-3 rounded-xl transition-all duration-200 flex-shrink-0',
              isListening
                ? 'bg-red-500/20 border border-red-500/50 text-red-400'
                : 'bg-bg-tertiary border border-border-primary text-text-secondary hover:bg-border-primary',
              isLoading && 'opacity-50 cursor-not-allowed'
            )}
            aria-label={isListening ? 'Stop listening' : 'Start voice input'}
            title="Voice input (requires microphone permission)"
          >
            {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          <div className="relative flex-1">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask me anything... (Shift+Enter for new line)"
              className="w-full min-h-[48px] max-h-32 px-4 py-3 bg-bg-tertiary border border-border-primary rounded-xl text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-accent-green resize-none transition-all"
              rows={1}
              disabled={isLoading}
            />
            {input && (
              <div className="absolute bottom-10 right-2 flex gap-1">
                <span className="text-xs text-text-muted bg-bg-secondary px-2 py-1 rounded">
                  Enter to send • Shift+Enter for new line
                </span>
              </div>
            )}
          </div>
          <button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className={cn(
              'p-3 rounded-xl transition-all duration-200 flex-shrink-0',
              'bg-accent-green text-text-inverse hover:bg-accent-green/90 active:scale-95',
              (!input.trim() || isLoading) && 'opacity-50 cursor-not-allowed'
            )}
            aria-label="Send message"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>

        {messages.length > 0 && (
          <SuggestedPrompts onSelect={handleSuggestedPrompt} />
        )}
      </div>
    </div>
  );
}