'use client';

import { useState, useCallback } from 'react';
import { Camera, Upload, Loader2, CheckCircle, AlertCircle, Info, Search, Plus, Minus, X, ChevronDown, ChevronUp, Utensils, Weight, Droplet, Flame, WheatOff, Tag, Star } from 'lucide-react';
import { Button } from '@/components/ui';
import { Card, CardContent, CardHeader } from '@/components/ui';
import { Input } from '@/components/ui';
import { Badge } from '@/components/ui';
import { cn } from '@/lib/utils';
import { CameraCapture } from './CameraCapture';
import { ImageUpload } from './ImageUpload';

interface ScannedFood {
  name: string;
  confidence: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number;
  portionGrams: number;
  portionDescription: string;
  alternatives: string[];
}

interface FoodScannerProps {
  onAddToMeal?: (food: ScannedFood) => void;
  mealType?: string;
  date?: string;
}

export function FoodScanner({ onAddToMeal, mealType, date }: FoodScannerProps) {
  const [mode, setMode] = useState<'camera' | 'upload' | 'manual'>('camera');
  const [scannedFoods, setScannedFoods] = useState<ScannedFood[]>([]);
  const [selectedFood, setSelectedFood] = useState<ScannedFood | null>(null);
  const [manualQuery, setManualQuery] = useState('');
  const [searchResults, setSearchResults] = useState<ScannedFood[]>([]);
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
      // Convert base64 to blob
      const response = await fetch(imageData);
      const blob = await response.blob();
      formData.append('image', blob, 'scan.jpg');

      const res = await fetch('/api/scanner/food', {
        method: 'POST',
        body: formData,
      });

      const result = await res.json();

      if (result.success && result.data && result.data.length > 0) {
        setScannedFoods(result.data);
        setSelectedFood(result.data[0]);
      } else if (result.fallbackUsed) {
        setError(result.error || 'No food recognized. Try manual search.');
        setShowManualSearch(true);
      } else {
        setError(result.error || 'Failed to scan food');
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
      const res = await fetch('/api/scanner/food', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: query.trim() }),
      });

      const result = await res.json();

      if (result.success && result.data) {
        setSearchResults(result.data);
        setShowManualSearch(true);
      } else {
        setError('No foods found');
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
    setScannedFoods([]);
    setSelectedFood(null);
  }, []);

  const adjustPortion = useCallback((food: ScannedFood, delta: number) => {
    const newPortion = Math.max(10, food.portionGrams + delta);
    // Calculate nutrition for new portion
    const ratio = newPortion / food.portionGrams;
    const updated: ScannedFood = {
      ...food,
      calories: Math.round(food.calories * ratio),
      protein: Math.round(food.protein * ratio * 10) / 10,
      carbs: Math.round(food.carbs * ratio * 10) / 10,
      fat: Math.round(food.fat * ratio * 10) / 10,
      fiber: food.fiber ? Math.round(food.fiber * ratio * 10) / 10 : undefined,
      portionGrams: newPortion,
      portionDescription: `${newPortion}g`,
    };
    setScannedFoods(prev => prev.map(f => f.name === food.name ? updated : f));
    if (selectedFood?.name === food.name) {
      setSelectedFood(updated);
    }
  }, [selectedFood]);

  const handleAddToMeal = useCallback(() => {
    if (selectedFood && onAddToMeal) {
      onAddToMeal(selectedFood);
    }
  }, [selectedFood, onAddToMeal]);

  const handleSelectFood = useCallback((food: ScannedFood) => {
    setSelectedFood(food);
  }, []);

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
          title="Food Item"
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
            title="Upload Food Photo"
            accept="image/*"
            maxSizeMB={10}
          />

          {scannedFoods.length > 0 && (
            <ScannedFoodsList
              foods={scannedFoods}
              selectedFood={selectedFood}
              onSelect={handleSelectFood}
              onAdjustPortion={adjustPortion}
              onAddToMeal={handleAddToMeal}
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
                  placeholder="Search food database..."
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
                Type a food name to search the local database (86+ foods including 40 Indian foods)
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
                  {searchResults.map((food) => (
                    <Button
                      key={food.name}
                      variant={selectedFood?.name === food.name ? 'primary' : 'ghost'}
                      className="w-full justify-start gap-3 p-3"
                      onClick={() => handleSelectFood(food)}
                    >
                      <div className="flex-1 text-left">
                        <p className="font-medium text-text-primary">{food.name}</p>
                        <p className="text-sm text-text-muted">
                          {food.calories} kcal • {food.protein}g P • {food.carbs}g C • {food.fat}g F
                          {food.fiber !== undefined ? ` • ${food.fiber}g Fiber` : ''}
                          per {food.portionDescription}
                        </p>
                      </div>
                      <Badge variant="blue" size="sm">DB</Badge>
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {selectedFood && (
            <ScannedFoodsList
              foods={[selectedFood]}
              selectedFood={selectedFood}
              onSelect={handleSelectFood}
              onAdjustPortion={adjustPortion}
              onAddToMeal={handleAddToMeal}
              mealType={mealType}
            />
          )}

          {error && !searchResults.length && !scannedFoods.length && (
            <Card variant="default" className="border-accent-orange-border/50 bg-accent-orange-bg/10">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <Info className="w-5 h-5 text-accent-orange flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-text-primary">No Local AI Model Available</p>
                    <p className="text-sm text-text-muted mt-1">
                      {error || 'Food recognition requires a local AI model. Use manual search to find foods in the database.'}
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

interface ScannedFoodsListProps {
  foods: ScannedFood[];
  selectedFood: ScannedFood | null;
  onSelect: (food: ScannedFood) => void;
  onAdjustPortion: (food: ScannedFood, delta: number) => void;
  onAddToMeal: () => void;
  mealType?: string;
}

function ScannedFoodsList({
  foods,
  selectedFood,
  onSelect,
  onAdjustPortion,
  onAddToMeal,
  mealType,
}: ScannedFoodsListProps) {
  return (
    <Card variant="default">
      <CardHeader>
        <h3 className="text-lg font-bold text-text-primary flex items-center gap-2">
          <Utensils className="w-5 h-5" />
          Identified Foods
        </h3>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {foods.map((food) => (
            <div
              key={food.name}
              className={cn(
                'rounded-xl p-4 border-2 transition-all',
                selectedFood?.name === food.name
                  ? 'border-accent-blue bg-accent-blue-bg/10'
                  : 'border-border-secondary hover:border-accent-blue/50'
              )}
              onClick={() => onSelect(food)}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-2">
                    <h4 className="font-bold text-text-primary">{food.name}</h4>
                    {food.confidence < 1 && (
                      <Badge variant="blue" size="xs">
                        {Math.round(food.confidence * 100)}% confidence
                      </Badge>
                    )}
                    {food.confidence === 1 && (
                      <Badge variant="green" size="xs">Database Match</Badge>
                    )}
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm mb-3">
                    <div className="flex items-center gap-1 text-text-secondary">
                      <Flame className="w-3.5 h-3.5 text-accent-orange" />
                      <span>{food.calories} kcal</span>
                    </div>
                    <div className="flex items-center gap-1 text-text-secondary">
                      <Tag className="w-3.5 h-3.5 text-accent-blue" />
                      <span>{food.protein}g P</span>
                    </div>
                    <div className="flex items-center gap-1 text-text-secondary">
                      <WheatOff className="w-3.5 h-3.5 text-accent-green" />
                      <span>{food.carbs}g C</span>
                    </div>
                    <div className="flex items-center gap-1 text-text-secondary">
                      <Droplet className="w-3.5 h-3.5 text-accent-purple" />
                      <span>{food.fat}g F</span>
                    </div>
                  </div>

                  {food.fiber !== undefined && (
                    <div className="flex items-center gap-1 text-sm text-text-muted mb-2">
                      <WheatOff className="w-3.5 h-3.5 text-accent-green" />
                      <span>{food.fiber}g Fiber</span>
                    </div>
                  )}

                  {/* Portion Control */}
                  <div className="flex items-center gap-3 pt-2 border-t border-border-secondary/50">
                    <Weight className="w-4 h-4 text-text-muted" />
                    <span className="text-sm font-medium text-text-secondary">Portion:</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 p-0"
                      onClick={(e) => { e.stopPropagation(); onAdjustPortion(food, -10); }}
                    >
                      <Minus className="w-4 h-4" />
                    </Button>
                    <span className="font-mono font-bold text-text-primary min-w-[60px] text-center">
                      {food.portionGrams}g
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 p-0"
                      onClick={(e) => { e.stopPropagation(); onAdjustPortion(food, 10); }}
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                    <span className="text-xs text-text-muted ml-2">{food.portionDescription}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {selectedFood && (
          <Button
            variant="primary"
            className="w-full mt-4 py-3"
            onClick={onAddToMeal}
            size="lg"
          >
            <Plus className="w-5 h-5 mr-2" />
            Add to {mealType || 'Meal'}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}