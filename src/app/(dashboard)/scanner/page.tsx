'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui';
import { Utensils, Dumbbell } from 'lucide-react';
import { FoodScanner } from '@/components/scanner/FoodScanner';
import { EquipmentScanner } from '@/components/scanner/EquipmentScanner';
import { Card, CardContent } from '@/components/ui';

interface ExerciseRow {
  id: string;
  name: string;
}

export default function ScannerPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'food' | 'equipment'>('food');

  /** Find the exercise in the library by name and open its detail page. */
  const handleSelectExercise = useCallback(async (exercise: { name: string }) => {
    const res = await fetch(`/api/exercises?search=${encodeURIComponent(exercise.name)}&limit=20`);
    if (!res.ok) {
      let msg = `${res.status} ${res.statusText}`;
      try { const b = await res.json(); if (b?.error) msg = b.error; } catch { /* ignore */ }
      throw new Error(`Could not look up "${exercise.name}": ${msg}`);
    }
    const rows: ExerciseRow[] = await res.json();
    const wanted = exercise.name.toLowerCase();
    const match = rows.find(r => r.name.toLowerCase() === wanted) ?? rows[0];
    if (!match) throw new Error(`"${exercise.name}" is not in your exercise library yet.`);
    router.push(`/exercises/${match.id}`);
  }, [router]);

  return (
    <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'food' | 'equipment')}>
      <div className="space-y-6 pt-6 pb-24 md:pb-6">
        {/* Page Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-text-primary">Scanner</h1>
            <p className="text-text-muted mt-1">
              Look up foods by name or barcode number and log them, or browse the gym equipment reference list
            </p>
          </div>
        </div>

        {/* Tab Navigation */}
        <TabsList className="grid grid-cols-2 w-full md:w-auto">
          <TabsTrigger value="food" className="flex items-center justify-center gap-2">
            <Utensils className="w-4 h-4" />
            Food
          </TabsTrigger>
          <TabsTrigger value="equipment" className="flex items-center justify-center gap-2">
            <Dumbbell className="w-4 h-4" />
            Equipment
          </TabsTrigger>
        </TabsList>

        <TabsContent value="food">
          <Card variant="default">
            <CardContent className="p-4 md:p-6">
              <FoodScanner />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="equipment">
          <Card variant="default">
            <CardContent className="p-4 md:p-6">
              <EquipmentScanner onSelectExercise={handleSelectExercise} />
            </CardContent>
          </Card>
        </TabsContent>
      </div>
    </Tabs>
  );
}
