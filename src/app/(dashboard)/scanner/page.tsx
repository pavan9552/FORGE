'use client';

import { useState } from 'react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui';
import { Utensils, Dumbbell } from 'lucide-react';
import { FoodScanner } from '@/components/scanner/FoodScanner';
import { EquipmentScanner } from '@/components/scanner/EquipmentScanner';
import { Card, CardContent } from '@/components/ui';

export default function ScannerPage() {
  const [activeTab, setActiveTab] = useState<'food' | 'equipment'>('food');

  return (
    <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'food' | 'equipment')}>
      <div className="space-y-6 pt-6 pb-24 md:pb-6">
        {/* Page Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-text-primary">Scanner</h1>
            <p className="text-text-muted mt-1">
              Scan food or gym equipment using camera, upload, or manual search
            </p>
          </div>
        </div>

        {/* Tab Navigation */}
        <TabsList className="grid grid-cols-2 w-full md:w-auto">
          <TabsTrigger value="food" className="flex items-center justify-center gap-2">
            <Utensils className="w-4 h-4" />
            Food Scanner
          </TabsTrigger>
          <TabsTrigger value="equipment" className="flex items-center justify-center gap-2">
            <Dumbbell className="w-4 h-4" />
            Equipment Scanner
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
              <EquipmentScanner />
            </CardContent>
          </Card>
        </TabsContent>
      </div>
    </Tabs>
  );
}