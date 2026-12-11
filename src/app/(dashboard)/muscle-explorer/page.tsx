'use client';

import { useMemo, useState } from 'react';
import { Search, Activity, Users, Award, Heart, Brain } from 'lucide-react';
import { Anatomy3DViewer } from '@/components/anatomy/Anatomy3DViewer';
import { MUSCLE_GROUPS_DATA, type DetailedMuscle } from '@/lib/anatomy/muscles';
import { cn } from '@/lib/utils';

const MUSCLE_GROUP_CONFIG = {
  chest: { icon: Heart, color: 'rose', name: 'Chest' },
  back: { icon: Users, color: 'cyan', name: 'Back' },
  shoulders: { icon: Award, color: 'yellow', name: 'Shoulders' },
  arms: { icon: Activity, color: 'lime', name: 'Arms' },
  legs: { icon: Activity, color: 'blue', name: 'Legs' },
  core: { icon: Brain, color: 'fuchsia', name: 'Core' },
} as const;

export default function MuscleExplorerPage() {
  const [search, setSearch] = useState('');
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [selectedMuscle, setSelectedMuscle] = useState<DetailedMuscle | null>(null);

  // Filter groups based on search
  const visibleGroups = useMemo(() => {
    return Object.entries(MUSCLE_GROUPS_DATA).filter((entry) => {
      const [, group] = entry;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const groupMatch = group.name.toLowerCase().includes(q);
        const muscleMatch = group.muscles.some((m) => m.name.toLowerCase().includes(q) || m.id.toLowerCase().includes(q));
        return groupMatch || muscleMatch;
      }
      return true;
    });
  }, [search]);

  // Muscle detail view - show first muscle of selected group or explicitly selected muscle
  const activeMuscle = useMemo(() => {
    if (selectedMuscle) return selectedMuscle;
    if (selectedGroupId && MUSCLE_GROUPS_DATA[selectedGroupId]) {
      return MUSCLE_GROUPS_DATA[selectedGroupId].muscles[0];
    }
    return null;
  }, [selectedMuscle, selectedGroupId]);

  // Camera view is derived by the viewer based on selection
  // Default to 'front' for initial render, viewer will adjust in effect
  const cameraView = 'front';

  const handleGroupSelect = (_groupId: string) => {
    setSelectedGroupId(_groupId);
    setSelectedMuscle(null);
  };

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-[28px] font-semibold tracking-tight text-white md:text-[32px]">3D Muscle Explorer</h1>
        <p className="text-sm text-white/55">
          Interactive 3D anatomy system. Click muscles to see attachments and the exercises that target them.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        {/* Sidebar */}
        <aside className="flex flex-col gap-4">
          {/* Search */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search muscles or groups..."
              aria-label="Search muscles"
              className="h-10 w-full rounded-xl border border-white/[0.08] bg-[#121317] pl-9 pr-3 text-sm text-white placeholder:text-white/35 focus:border-sky-500/50 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            />
          </div>

          {/* Muscle Groups */}
          <section>
            <h2 className="mb-3 text-sm font-semibold tracking-wider text-white/70 uppercase">Muscle Groups</h2>
            <div className="grid gap-1.5">
              {visibleGroups.map(([groupId, group]) => {
                const Config = MUSCLE_GROUP_CONFIG[groupId as keyof typeof MUSCLE_GROUP_CONFIG] || { icon: Activity, color: 'gray', name: group.name };
                const Icon = Config.icon;
                return (
                  <button
                    key={groupId}
                    type="button"
                    onClick={() => handleGroupSelect(groupId)}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors',
                      (selectedGroupId === groupId || selectedMuscle?.group === groupId) &&
                        'border-sky-500/40 bg-sky-500/[0.08]',
                    )}
                  >
                    <div
                      className={cn(
                        'flex h-10 w-10 items-center justify-center rounded-lg',
                        (selectedGroupId === groupId || selectedMuscle?.group === groupId)
                          ? 'bg-sky-500/20 text-sky-400'
                          : 'bg-white/[0.06] text-white/60'
                      )}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-white">{group.name}</div>
                      <div className="text-xs text-white/40">{group.muscles.length} muscle{group.muscles.length !== 1 ? 's' : ''}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Muscle Detail */}
          {activeMuscle && (
            <section className="rounded-2xl border border-white/[0.08] bg-[#121317] p-4">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
                <Award className="h-4 w-4 text-amber-400" />
                {activeMuscle.name}
              </h2>

              <div className="space-y-3 text-sm">
                <div className="grid grid-cols-1 gap-2">
                  <div className="flex gap-2 text-xs">
                    <span className="w-1/3 font-medium text-white/60">Origin:</span>
                    <span className="text-white/80 text-right">{activeMuscle.origin.join(', ')}</span>
                  </div>
                  <div className="flex gap-2 text-xs">
                    <span className="w-1/3 font-medium text-white/60">Insertion:</span>
                    <span className="text-white/80 text-right">{activeMuscle.insertion.join(', ')}</span>
                  </div>
                  <div className="flex gap-2 text-xs">
                    <span className="w-1/3 font-medium text-white/60">Function:</span>
                    <span className="text-white/80 text-right">{activeMuscle.function}</span>
                  </div>
                </div>

                {/* Primary Exercises */}
                {activeMuscle.primaryExercises.length > 0 && (
                  <div>
                    <h3 className="mb-2 text-xs font-semibold text-white/70 uppercase">Primary Exercises</h3>
                    <div className="flex flex-wrap gap-1.5">
                      {activeMuscle.primaryExercises.map((ex) => (
                        <span key={ex} className="rounded-full bg-sky-500/15 px-2.5 py-1 text-xs font-medium text-sky-300">
                          {ex}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Secondary Exercises */}
                {activeMuscle.secondaryExercises.length > 0 && (
                  <div>
                    <h3 className="mb-2 text-xs font-semibold text-white/70 uppercase">Also Worked In</h3>
                    <div className="flex flex-wrap gap-1.5">
                      {activeMuscle.secondaryExercises.map((ex) => (
                        <span key={ex} className="rounded-full bg-emerald-500/12 px-2.5 py-1 text-xs font-medium text-emerald-300">
                          {ex}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}
        </aside>

        {/* 3D Viewer */}
        <main>
          <div className="rounded-2xl border border-white/[0.08] bg-[#0d0e11] shadow-xl">
            <Anatomy3DViewer
              selectedMuscle={activeMuscle}
              selectedGroupKey={selectedGroupId}
              cameraView={cameraView}
            />
          </div>
        </main>
      </div>
    </div>
  );
}