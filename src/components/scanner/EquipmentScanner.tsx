'use client';

import { useState, useCallback } from 'react';
import { Camera, Upload, Loader2, Info, Search, Dumbbell, Target, Zap, BookOpen, ExternalLink, ChevronRight, Activity, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui';
import { Card, CardContent, CardHeader } from '@/components/ui';
import { Input } from '@/components/ui';
import { Badge, type BadgeProps } from '@/components/ui';
import { cn } from '@/lib/utils';

interface ScannedEquipment {
  name: string;
  confidence: number;
  type: string;
  muscleGroups: string[];
  exercises: Array<{
    name: string;
    category: string;
    primaryMuscles: string[];
  }>;
  alternatives: string[];
}

interface EquipmentScannerProps {
  /** Open the exercise; reject with an Error to show a message inline. */
  onSelectExercise?: (exercise: { name: string; category: string; primaryMuscles: string[] }) => Promise<void> | void;
}

const equipmentTypes: Record<string, { label: string; icon: string; color: string }> = {
  free_weight: { label: 'Free Weight', icon: 'Dumbbell', color: 'orange' },
  machine: { label: 'Machine', icon: 'Zap', color: 'blue' },
  bodyweight: { label: 'Bodyweight', icon: 'Target', color: 'green' },
  band: { label: 'Resistance Band', icon: 'Zap', color: 'purple' },
  cardio: { label: 'Cardio', icon: 'Zap', color: 'red' },
};

const EquipmentTypeIcon = ({ type }: { type: string }) => {
  const info = equipmentTypes[type] || { label: 'Equipment', icon: 'Dumbbell', color: 'gray' };
  const icons: Record<string, React.ComponentType<{ className?: string; size?: number }>> = {
    Dumbbell: Dumbbell,
    Zap: Zap,
    Target: Target,
  };
  const Icon = icons[info.icon] || Dumbbell;
  return (
    <Badge variant={info.color as BadgeProps['variant']} size="sm" className="gap-1">
      <Icon className="w-3 h-3" />
      {info.label}
    </Badge>
  );
};

export function EquipmentScanner({ onSelectExercise }: EquipmentScannerProps) {
  const [selectedEquipment, setSelectedEquipment] = useState<ScannedEquipment | null>(null);
  const [manualQuery, setManualQuery] = useState('');
  const [searchResults, setSearchResults] = useState<ScannedEquipment[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exerciseError, setExerciseError] = useState<string | null>(null);
  const [openingExercise, setOpeningExercise] = useState<string | null>(null);

  const handleManualSearch = useCallback(async (query: string) => {
    if (!query.trim()) return;
    setLoading(true);
    setError(null);
    setSelectedEquipment(null);
    try {
      const res = await fetch('/api/scanner/equipment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: query.trim() }),
      });
      if (!res.ok) {
        let msg = `${res.status} ${res.statusText}`;
        try { const b = await res.json(); if (b?.error) msg = b.error; } catch { /* ignore */ }
        throw new Error(msg);
      }
      const result = await res.json();
      const data: ScannedEquipment[] = Array.isArray(result.data) ? result.data : [];
      setSearchResults(data);
      if (data.length === 1) setSelectedEquipment(data[0]);
    } catch (err) {
      setSearchResults(null);
      setError(err instanceof Error ? err.message : 'Search failed');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleSelectEquipment = useCallback((equipment: ScannedEquipment) => {
    setSelectedEquipment(equipment);
  }, []);

  const handleSelectExercise = useCallback(async (exercise: { name: string; category: string; primaryMuscles: string[] }) => {
    if (!onSelectExercise) return;
    setExerciseError(null);
    setOpeningExercise(exercise.name);
    try {
      await onSelectExercise(exercise);
    } catch (err) {
      setExerciseError(err instanceof Error ? err.message : 'Could not open exercise');
    } finally {
      setOpeningExercise(null);
    }
  }, [onSelectExercise]);

  return (
    <div className="space-y-6">
      <Card variant="default" className="border-accent-orange-border/50 bg-accent-orange-bg/10">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-accent-orange flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-text-primary">Photo scanning unavailable</p>
              <p className="text-sm text-text-muted mt-1">
                No on-device recognition model installed, so equipment can&apos;t be identified from photos.
                Search the built-in equipment reference list below instead.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <Card variant="default">
          <CardContent className="p-4">
            <div className="flex gap-2">
              <Input
                placeholder="Search equipment (barbell, dumbbells, cable machine, etc.)"
                value={manualQuery}
                onChange={(e) => setManualQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleManualSearch(manualQuery)}
                className="flex-1"
                aria-label="Equipment name or muscle"
              />
              <Button onClick={() => handleManualSearch(manualQuery)} disabled={loading || !manualQuery.trim()} aria-label="Search">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              </Button>
            </div>
            <p className="text-xs text-text-muted mt-2">
              Reference list of common gym equipment (static data, not detection). Search by equipment name, type or muscle group.
            </p>
          </CardContent>
        </Card>

        {error && (
          <div className="flex items-start gap-2 p-3 rounded-xl border border-accent-red/40 bg-accent-red/10 text-sm text-text-primary" role="alert">
            <Info className="w-4 h-4 text-accent-red flex-shrink-0 mt-0.5" />
            {error}
          </div>
        )}

        {searchResults && searchResults.length === 0 && (
          <p className="text-sm text-text-muted">No equipment in the reference list matches &quot;{manualQuery}&quot;.</p>
        )}

        {searchResults && searchResults.length > 0 && (
          <Card variant="default">
            <CardHeader>
              <h3 className="text-lg font-bold text-text-primary">Reference matches</h3>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {searchResults.map((eq) => (
                  <Button
                    key={eq.name}
                    variant={selectedEquipment?.name === eq.name ? 'primary' : 'ghost'}
                    className="w-full justify-start gap-3 p-3 h-auto"
                    onClick={() => handleSelectEquipment(eq)}
                  >
                    <div className="flex-1 text-left">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-medium text-text-primary">{eq.name}</h4>
                        <EquipmentTypeIcon type={eq.type} />
                      </div>
                      <p className="text-sm text-text-muted">
                        Muscles: {eq.muscleGroups.join(', ')} • {eq.exercises.length} exercises
                      </p>
                    </div>
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {exerciseError && (
          <div className="flex items-start gap-2 p-3 rounded-xl border border-accent-red/40 bg-accent-red/10 text-sm text-text-primary" role="alert">
            <Info className="w-4 h-4 text-accent-red flex-shrink-0 mt-0.5" />
            {exerciseError}
          </div>
        )}

        {selectedEquipment && (
          <ScannedEquipmentList
            equipment={[selectedEquipment]}
            selectedEquipment={selectedEquipment}
            onSelect={handleSelectEquipment}
            onSelectExercise={handleSelectExercise}
            openingExercise={openingExercise}
          />
        )}
      </div>
    </div>
  );
}

interface ScannedEquipmentListProps {
  equipment: ScannedEquipment[];
  selectedEquipment: ScannedEquipment | null;
  onSelect: (equipment: ScannedEquipment) => void;
  onSelectExercise: (exercise: { name: string; category: string; primaryMuscles: string[] }) => void;
  openingExercise?: string | null;
}

function ScannedEquipmentList({
  equipment,
  selectedEquipment,
  onSelect,
  onSelectExercise,
  openingExercise,
}: ScannedEquipmentListProps) {
  return (
    <Card variant="default">
      <CardHeader>
        <h3 className="text-lg font-bold text-text-primary flex items-center gap-2">
          <Dumbbell className="w-5 h-5" />
          Equipment details
        </h3>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {equipment.map((eq) => (
            <div
              key={eq.name}
              className={cn(
                'rounded-xl p-4 border-2 transition-all',
                selectedEquipment?.name === eq.name
                  ? 'border-accent-blue bg-accent-blue-bg/10'
                  : 'border-border-secondary hover:border-accent-blue/50'
              )}
              onClick={() => onSelect(eq)}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-3">
                    <h4 className="font-bold text-text-primary">{eq.name}</h4>
                    <EquipmentTypeIcon type={eq.type} />
                    <Badge variant="gray" size="xs">Reference list</Badge>
                  </div>

                  {/* Muscle Groups */}
                  <div className="mb-3">
                    <p className="text-xs font-medium text-text-muted uppercase tracking-wider mb-2">Target Muscles</p>
                    <div className="flex flex-wrap gap-1.5">
                      {eq.muscleGroups.map((muscle) => (
                        <Badge variant="gray" size="xs" key={muscle}>
                          <Activity className="w-2.5 h-2.5 mr-1" />
                          {muscle}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  {/* Exercises */}
                  <div className="pt-3 border-t border-border-secondary/50">
                    <p className="text-xs font-medium text-text-muted uppercase tracking-wider mb-2">Available Exercises</p>
                    <div className="space-y-2">
                      {eq.exercises.map((exercise, idx) => (
                        <Button
                          key={`${eq.name}-${idx}`}
                          variant="ghost"
                          size="sm"
                          className="w-full justify-start gap-3 p-2 text-left hover:bg-accent-blue-bg/20"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectExercise(exercise);
                          }}
                        >
                          <div className="flex-1 text-left">
                            <p className="font-medium text-text-primary text-sm">{exercise.name}</p>
                            <p className="text-xs text-text-muted">
                              {exercise.category} • {exercise.primaryMuscles.join(', ')}
                            </p>
                          </div>
                          <div className="flex items-center gap-1">
                            {openingExercise === exercise.name
                              ? <Loader2 className="w-4 h-4 animate-spin text-text-muted" />
                              : <><BookOpen className="w-4 h-4 text-text-muted" /><ExternalLink className="w-4 h-4 text-text-muted" /></>}
                          </div>
                        </Button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}