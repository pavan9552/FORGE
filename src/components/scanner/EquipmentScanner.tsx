'use client';

import { useState, useCallback } from 'react';
import { Camera, Upload, Loader2, Info, Search, Dumbbell, Target, Zap, BookOpen, ExternalLink, ChevronRight, Activity, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui';
import { Card, CardContent, CardHeader } from '@/components/ui';
import { Input } from '@/components/ui';
import { Badge } from '@/components/ui';
import { cn } from '@/lib/utils';
import { CameraCapture } from './CameraCapture';
import { ImageUpload } from './ImageUpload';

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
  onSelectExercise?: (exercise: { name: string; category: string; primaryMuscles: string[] }) => void;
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
    <Badge variant={info.color as any} size="sm" className="gap-1">
      <Icon className="w-3 h-3" />
      {info.label}
    </Badge>
  );
};

export function EquipmentScanner({ onSelectExercise }: EquipmentScannerProps) {
  const [mode, setMode] = useState<'camera' | 'upload' | 'manual'>('camera');
  const [scannedEquipment, setScannedEquipment] = useState<ScannedEquipment[]>([]);
  const [selectedEquipment, setSelectedEquipment] = useState<ScannedEquipment | null>(null);
  const [manualQuery, setManualQuery] = useState('');
  const [searchResults, setSearchResults] = useState<ScannedEquipment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showManualSearch, setShowManualSearch] = useState(false);
  const [cameraImage, setCameraImage] = useState<string | null>(null);
  const [uploadImage, setUploadImage] = useState<string | null>(null);

  const handleScan = useCallback(async (imageData: string) => {
    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      const response = await fetch(imageData);
      const blob = await response.blob();
      formData.append('image', blob, 'scan.jpg');

      const res = await fetch('/api/scanner/equipment', {
        method: 'POST',
        body: formData,
      });

      const result = await res.json();

      if (result.success && result.data && result.data.length > 0) {
        setScannedEquipment(result.data);
        setSelectedEquipment(result.data[0]);
      } else if (result.fallbackUsed) {
        setError(result.error || 'No equipment recognized. Try manual search.');
        setShowManualSearch(true);
      } else {
        setError(result.error || 'Failed to scan equipment');
      }
    } catch (err) {
      console.error('Scan error:', err);
      setError('Failed to process scan');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleManualSearch = useCallback(async (query: string) => {
    if (!query.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/scanner/equipment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: query.trim() }),
      });

      const result = await res.json();

      if (result.success && result.data) {
        setSearchResults(result.data);
        setShowManualSearch(true);
      } else {
        setError('No equipment found');
      }
    } catch (err) {
      console.error('Search error:', err);
      setError('Failed to search');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleCameraCapture = useCallback((dataUrl: string) => {
    setCameraImage(dataUrl);
    handleScan(dataUrl);
  }, [handleScan]);

  const handleUploadSelect = useCallback((file: File, preview: string) => {
    setUploadImage(preview);
    handleScan(preview);
  }, [handleScan]);

  const handleUploadRemove = useCallback(() => {
    setUploadImage(null);
    setScannedEquipment([]);
    setSelectedEquipment(null);
  }, []);

  const handleSelectEquipment = useCallback((equipment: ScannedEquipment) => {
    setSelectedEquipment(equipment);
  }, []);

  const handleSelectExercise = useCallback((exercise: { name: string; category: string; primaryMuscles: string[] }) => {
    if (onSelectExercise) {
      onSelectExercise(exercise);
    }
  }, [onSelectExercise]);

  return (
    <div className="space-y-6">
      {/* Mode Selector */}
      <Card variant="default">
        <CardContent className="p-4">
          <div className="flex gap-2" role="tablist">
            <Button
              role="tab"
              variant={mode === 'camera' ? 'primary' : 'ghost'}
              className="flex-1 flex items-center justify-center gap-2"
              onClick={() => setMode('camera')}
            >
              <Camera className="w-4 h-4" />
              Camera
            </Button>
            <Button
              role="tab"
              variant={mode === 'upload' ? 'primary' : 'ghost'}
              className="flex-1 flex items-center justify-center gap-2"
              onClick={() => setMode('upload')}
            >
              <Upload className="w-4 h-4" />
              Upload
            </Button>
            <Button
              role="tab"
              variant={mode === 'manual' ? 'primary' : 'ghost'}
              className="flex-1 flex items-center justify-center gap-2"
              onClick={() => { setMode('manual'); setShowManualSearch(true); }}
            >
              <Search className="w-4 h-4" />
              Manual
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Camera Mode */}
      {mode === 'camera' && (
        <CameraCapture
          onCapture={handleCameraCapture}
          onClose={() => setMode('manual')}
          title="Gym Equipment"
          facingMode="environment"
        />
      )}

      {/* Upload Mode */}
      {mode === 'upload' && (
        <div className="space-y-4">
          <ImageUpload
            onImageSelect={handleUploadSelect}
            onRemove={handleUploadRemove}
            currentImage={uploadImage}
            title="Upload Equipment Photo"
            accept="image/*"
            maxSizeMB={10}
          />

          {scannedEquipment.length > 0 && (
            <ScannedEquipmentList
              equipment={scannedEquipment}
              selectedEquipment={selectedEquipment}
              onSelect={handleSelectEquipment}
              onSelectExercise={handleSelectExercise}
            />
          )}
        </div>
      )}

      {/* Manual Search Mode */}
      {mode === 'manual' && (
        <div className="space-y-4">
          <Card variant="default">
            <CardContent className="p-4">
              <div className="flex gap-2">
                <Input
                  placeholder="Search equipment (barbell, dumbbells, cable machine, etc.)"
                  value={manualQuery}
                  onChange={(e) => setManualQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleManualSearch(e.currentTarget.value)}
                  className="flex-1"
                />
                <Button
                  onClick={() => handleManualSearch(manualQuery)}
                  disabled={loading || !manualQuery.trim()}
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                </Button>
              </div>
              <p className="text-xs text-text-muted mt-2">
                Search the equipment database for exercises and muscle targets
              </p>
            </CardContent>
          </Card>

          {searchResults.length > 0 && (
            <Card variant="default">
              <CardHeader>
                <h3 className="text-lg font-bold text-text-primary">Search Results</h3>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {searchResults.map((eq) => (
                    <Button
                      key={eq.name}
                      variant={selectedEquipment?.name === eq.name ? 'primary' : 'ghost'}
                      className="w-full justify-start gap-3 p-3"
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
                      <Badge variant="blue" size="sm">DB</Badge>
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {selectedEquipment && (
            <ScannedEquipmentList
              equipment={[selectedEquipment]}
              selectedEquipment={selectedEquipment}
              onSelect={handleSelectEquipment}
              onSelectExercise={handleSelectExercise}
            />
          )}

          {error && !searchResults.length && !scannedEquipment.length && (
            <Card variant="default" className="border-accent-orange-border/50 bg-accent-orange-bg/10">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-accent-orange flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-text-primary">No Local AI Model Available</p>
                    <p className="text-sm text-text-muted mt-1">
                      {error || 'Equipment recognition requires a local AI model. Use manual search to find equipment in the database.'}
                    </p>
                    <Button variant="secondary" size="sm" className="mt-2" onClick={() => setShowManualSearch(true)}>
                      <Search className="w-4 h-4 mr-1" /> Search Database
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

interface ScannedEquipmentListProps {
  equipment: ScannedEquipment[];
  selectedEquipment: ScannedEquipment | null;
  onSelect: (equipment: ScannedEquipment) => void;
  onSelectExercise: (exercise: { name: string; category: string; primaryMuscles: string[] }) => void;
}

function ScannedEquipmentList({
  equipment,
  selectedEquipment,
  onSelect,
  onSelectExercise,
}: ScannedEquipmentListProps) {
  return (
    <Card variant="default">
      <CardHeader>
        <h3 className="text-lg font-bold text-text-primary flex items-center gap-2">
          <Dumbbell className="w-5 h-5" />
          Identified Equipment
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
                    {eq.confidence < 1 && (
                      <Badge variant="blue" size="xs">
                        {Math.round(eq.confidence * 100)}% confidence
                      </Badge>
                    )}
                    {eq.confidence === 1 && (
                      <Badge variant="green" size="xs">Database Match</Badge>
                    )}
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
                      {eq.exercises.slice(0, 5).map((exercise, idx) => (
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
                            <BookOpen className="w-4 h-4 text-text-muted" />
                            <ExternalLink className="w-4 h-4 text-text-muted" />
                          </div>
                        </Button>
                      ))}
                      {eq.exercises.length > 5 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="w-full justify-center text-text-muted"
                        >
                          +{eq.exercises.length - 5} more exercises
                        </Button>
                      )}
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