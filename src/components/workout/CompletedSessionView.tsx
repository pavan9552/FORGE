'use client';

import Link from 'next/link';
import { ArrowLeft, Edit, Repeat, Trash2, Trophy, Clock, BarChart2, TrendingUp, Check, AlertCircle, X } from 'lucide-react';
import { Card, CardContent } from '@/components/ui';
import { Button } from '@/components/ui';
import { Badge } from '@/components/ui';
import { cn, formatDate } from '@/lib/utils';
import type { SessionData } from './WorkoutSession';

export interface NewRecord {
  exerciseId: string;
  type: string;
  value: number;
  unit: string;
}

const RECORD_LABELS: Record<string, string> = {
  max_weight: 'Heaviest weight',
  max_reps: 'Most reps',
  max_volume: 'Best single-set volume',
};

interface CompletedSessionViewProps {
  session: SessionData;
  newRecords: NewRecord[] | null;
  error: string | null;
  onDismissError: () => void;
  onEdit: () => void;
  onRepeat: () => void;
  onDelete: () => void;
  busy: boolean;
}

/** Read-only summary of a finished session. Editing is an explicit action. */
export function CompletedSessionView({ session, newRecords, error, onDismissError, onEdit, onRepeat, onDelete, busy }: CompletedSessionViewProps) {
  const sets = session.exercises.flatMap(e => e.sets);
  const working = sets.filter(s => s.completed && !s.isWarmup);
  const volume = working.reduce((sum, s) => sum + s.weight * s.reps, 0);
  const rpeSets = working.filter(s => s.rpe !== null);
  const avgRpe = rpeSets.length ? rpeSets.reduce((sum, s) => sum + (s.rpe ?? 0), 0) / rpeSets.length : null;
  const exerciseName = (id: string) => session.exercises.find(e => e.exerciseId === id)?.exercise.name ?? 'Exercise';

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/workouts" className="w-10 h-10 rounded-xl flex items-center justify-center hover:bg-bg-tertiary transition-colors" aria-label="Back to workouts">
            <ArrowLeft className="w-5 h-5 text-text-secondary" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl md:text-3xl font-bold text-text-primary">{session.name}</h1>
              <Badge variant="green" size="sm" dot>Completed</Badge>
            </div>
            <p className="text-sm text-text-muted mt-1">{formatDate(session.date)}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={onEdit} disabled={busy}>
            <Edit className="w-4 h-4 mr-1" />
            Edit
          </Button>
          <Button variant="secondary" onClick={onRepeat} disabled={busy} title="Start a new workout with the same exercises and targets">
            <Repeat className="w-4 h-4 mr-1" />
            Repeat
          </Button>
          <Button
            variant="ghost"
            className="text-accent-red"
            disabled={busy}
            onClick={() => {
              if (confirm('Delete this completed workout permanently? This cannot be undone.')) onDelete();
            }}
            aria-label="Delete workout"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 p-3 rounded-xl border border-accent-red/40 bg-accent-red-bg/20 text-sm text-accent-red">
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span className="flex-1">{error}</span>
          <button onClick={onDismissError} aria-label="Dismiss error"><X className="w-4 h-4" /></button>
        </div>
      )}

      {newRecords && (
        <Card variant="default" className={cn(newRecords.length > 0 && 'ring-2 ring-accent-orange/40')}>
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-2">
              <Trophy className="w-5 h-5 text-accent-orange" />
              <h2 className="font-bold text-text-primary">
                {newRecords.length > 0 ? `${newRecords.length} new personal record${newRecords.length > 1 ? 's' : ''}!` : 'Workout saved'}
              </h2>
            </div>
            {newRecords.length === 0 ? (
              <p className="text-sm text-text-secondary">No new personal records this time.</p>
            ) : (
              <ul className="space-y-1 text-sm text-text-secondary">
                {newRecords.map((r, i) => (
                  <li key={i}>
                    <span className="text-text-primary font-medium">{exerciseName(r.exerciseId)}</span>
                    {' — '}{RECORD_LABELS[r.type] ?? r.type}: <span className="font-mono">{r.value}{r.unit === 'kg' || r.unit === 'kg_total' ? ' kg' : ` ${r.unit}`}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Duration', value: session.duration != null ? `${session.duration} min` : '—', icon: Clock },
          { label: 'Volume', value: `${Math.round(volume).toLocaleString()} kg`, icon: BarChart2 },
          { label: 'Avg RPE', value: avgRpe !== null ? avgRpe.toFixed(1) : '—', icon: TrendingUp },
          { label: 'Sets done', value: `${working.length}`, icon: Check },
        ].map(stat => (
          <Card key={stat.label} variant="default">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-text-muted text-sm"><stat.icon className="w-4 h-4" />{stat.label}</div>
              <p className="mt-1 text-xl font-bold text-text-primary">{stat.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {session.notes && (
        <Card variant="default">
          <CardContent className="p-4 text-sm text-text-secondary whitespace-pre-wrap">{session.notes}</CardContent>
        </Card>
      )}

      {session.exercises.length === 0 ? (
        <p className="text-text-muted text-center py-8">No exercises were logged in this session.</p>
      ) : (
        <div className="space-y-4">
          {session.exercises.map((ex, i) => (
            <Card key={ex.id} variant="default" className="overflow-hidden">
              <div className="p-4 border-b border-border-primary flex items-center gap-3">
                <span className="w-7 h-7 rounded-lg bg-bg-tertiary flex items-center justify-center text-text-muted text-sm">{i + 1}</span>
                <div className="flex-1 min-w-0">
                  <Link href={`/exercises/${ex.exerciseId}`} className="font-bold text-text-primary hover:underline">{ex.exercise.name}</Link>
                  <p className="text-xs text-text-muted capitalize">{ex.exercise.category} • {ex.exercise.equipment ?? 'bodyweight'}</p>
                </div>
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-text-muted uppercase">
                    <th className="text-left px-4 py-2 font-medium">Set</th>
                    <th className="text-right px-4 py-2 font-medium">kg</th>
                    <th className="text-right px-4 py-2 font-medium">Reps</th>
                    <th className="text-right px-4 py-2 font-medium">RIR</th>
                    <th className="text-right px-4 py-2 font-medium">RPE</th>
                    <th className="text-right px-4 py-2 font-medium">Done</th>
                  </tr>
                </thead>
                <tbody>
                  {ex.sets.map(s => (
                    <tr key={s.id} className={cn('border-t border-border-primary', !s.completed && 'text-text-muted')}>
                      <td className="px-4 py-2">{s.isWarmup ? 'W' : s.setNumber}</td>
                      <td className="px-4 py-2 text-right font-mono">{s.weight}</td>
                      <td className="px-4 py-2 text-right font-mono">{s.reps}</td>
                      <td className="px-4 py-2 text-right font-mono">{s.rir ?? '—'}</td>
                      <td className="px-4 py-2 text-right font-mono">{s.rpe ?? '—'}</td>
                      <td className="px-4 py-2 text-right">{s.completed ? <Check className="w-4 h-4 inline text-accent-green" /> : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {ex.notes && <p className="px-4 py-3 text-xs text-text-secondary border-t border-border-primary">{ex.notes}</p>}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
