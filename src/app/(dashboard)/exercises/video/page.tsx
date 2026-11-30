'use client';

import { useMemo, useState } from 'react';
import { Search, Video, Dumbbell, AlertTriangle } from 'lucide-react';
import { Exercise3DViewer } from '@/components/exercise/Exercise3DViewer';
import { getAllExerciseAnimations, type ExerciseAnimation } from '@/lib/animations/exerciseAnimations';
import { cn } from '@/lib/utils';

function ExerciseCues({ exercise }: { exercise: ExerciseAnimation }) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <section className="rounded-2xl border border-white/[0.08] bg-[#121317] p-4">
        <h3 className="mb-3 text-[15px] font-semibold text-white">Setup</h3>
        <p className="text-sm leading-relaxed text-white/65">{exercise.setupDescription}</p>
        <h3 className="mb-2 mt-4 text-[15px] font-semibold text-white">Execution</h3>
        <p className="text-sm leading-relaxed text-white/65">{exercise.executionDescription}</p>
      </section>
      <section className="rounded-2xl border border-white/[0.08] bg-[#121317] p-4">
        <h3 className="mb-3 flex items-center gap-2 text-[15px] font-semibold text-white">
          <AlertTriangle className="h-4 w-4 text-amber-400" /> Common mistakes
        </h3>
        <ul className="space-y-2">
          {exercise.commonMistakes.map((m) => (
            <li key={m} className="flex gap-2 text-sm leading-relaxed text-white/65">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-white/40" />
              {m}
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {exercise.primaryMuscles.map((m) => (
            <span key={m} className="rounded-full bg-[#34c77b]/15 px-2.5 py-1 text-xs font-medium text-[#5fd99a]">
              {m}
            </span>
          ))}
          {exercise.secondaryMuscles.map((m) => (
            <span key={m} className="rounded-full bg-[#f5a524]/12 px-2.5 py-1 text-xs font-medium text-[#f5b84d]">
              {m}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}

export default function ExerciseVideoStudioPage() {
  const all = useMemo(() => getAllExerciseAnimations(), []);
  const categories = useMemo(() => ['All', ...Array.from(new Set(all.map((a) => a.category)))], [all]);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [selectedId, setSelectedId] = useState<string>(all[0]?.id ?? '');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all.filter(
      (a) =>
        (category === 'All' || a.category === category) &&
        (!q ||
          a.name.toLowerCase().includes(q) ||
          [...a.primaryMuscles, ...a.secondaryMuscles].some((m) => m.toLowerCase().includes(q))),
    );
  }, [all, category, query]);

  const selected = all.find((a) => a.id === selectedId) ?? null;

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-[28px] font-semibold tracking-tight text-white md:text-[32px]">Video Studio</h1>
        <p className="text-sm text-white/55">
          Real-time 3D form demonstrations rendered on your device. Export any lift as a video file.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="flex min-w-0 flex-col gap-3 lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:self-start">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search lifts or muscles"
              aria-label="Search exercises"
              className="h-10 w-full rounded-xl border border-white/[0.08] bg-[#121317] pl-9 pr-3 text-sm text-white placeholder:text-white/35 focus:border-accent-green/50 focus:outline-none focus:ring-2 focus:ring-accent-green/20"
            />
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Category">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                role="tab"
                aria-selected={category === c}
                onClick={() => setCategory(c)}
                className={cn(
                  'h-8 shrink-0 rounded-full px-3 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30',
                  category === c ? 'bg-white text-black' : 'bg-white/[0.06] text-white/70 hover:bg-white/[0.1] hover:text-white',
                )}
              >
                {c}
              </button>
            ))}
          </div>
          <ul className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-y-auto lg:overflow-x-visible lg:pb-0" aria-label="Exercises">
            {filtered.length === 0 && <li className="px-2 py-6 text-center text-sm text-white/45">No lifts match your search.</li>}
            {filtered.map((a) => (
              <li key={a.id} className="shrink-0 lg:shrink">
                <button
                  type="button"
                  onClick={() => setSelectedId(a.id)}
                  aria-current={a.id === selectedId}
                  className={cn(
                    'flex w-56 items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-green/40 lg:w-full',
                    a.id === selectedId
                      ? 'border-accent-green/40 bg-accent-green/[0.08]'
                      : 'border-transparent hover:bg-white/[0.04]',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg',
                      a.id === selectedId ? 'bg-accent-green/20 text-accent-green' : 'bg-white/[0.06] text-white/60',
                    )}
                  >
                    <Dumbbell className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-white">{a.name}</span>
                    <span className="block truncate text-xs text-white/45">
                      {a.category} · {a.primaryMuscles.join(', ')}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <main className="flex min-w-0 flex-col gap-4">
          {selected ? (
            <>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-xl font-semibold text-white">{selected.name}</h2>
                <span className="text-sm text-white/50">
                  {selected.equipment} · {selected.duration}s per rep
                </span>
              </div>
              <Exercise3DViewer exerciseName={selected.id} />
              <ExerciseCues exercise={selected} />
            </>
          ) : (
            <div className="flex min-h-[320px] flex-col items-center justify-center gap-2 rounded-2xl border border-white/[0.08] bg-[#121317]">
              <Video className="h-6 w-6 text-white/30" />
              <p className="text-sm text-white/55">Select a lift to preview it.</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
