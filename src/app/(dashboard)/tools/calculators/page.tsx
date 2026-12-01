import { Metadata } from 'next';
import { PlateCalculator } from '@/components/calculators/PlateCalculator';
import { OneRMEstimator } from '@/components/calculators/OneRMEstimator';
import { Dumbbell, Calculator, Target, BarChart2 } from 'lucide-react';
import {
  calculatePlates,
  STANDARD_PLATES_KG,
  STANDARD_PLATES_LBS,
  BARBELL_WEIGHT_KG,
  BARBELL_WEIGHT_LBS,
} from '@/lib/utils/calculators';

/** Builds a reference line from the same plate algorithm the calculator uses (never hardcoded). */
function plateCombo(target: number, unit: 'kg' | 'lbs'): string {
  const bar = unit === 'kg' ? BARBELL_WEIGHT_KG : BARBELL_WEIGHT_LBS;
  const plates = unit === 'kg' ? STANDARD_PLATES_KG : STANDARD_PLATES_LBS;
  const r = calculatePlates(target, bar, plates);
  const parts = r.platesPerSide.map((pl) => `${pl.count * 2}×${pl.weight}${unit}`);
  const exact = r.difference === 0 ? '' : ` (loads ${r.actualWeight}${unit})`;
  return `${target}${unit} = ${bar}${unit} bar${parts.length ? ' + ' + parts.join(' + ') : ''}${exact}`;
}

export const metadata: Metadata = {
  title: 'Calculators - FORGE',
  description: 'Plate calculator and 1RM estimator for workout planning',
};

const tools = [
  {
    id: 'plate-calculator',
    name: 'Plate Calculator',
    description: 'Calculate which plates to load for your target weight. Supports kg/lbs, custom plates, and visual plate display.',
    icon: Dumbbell,
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/30',
  },
  {
    id: 'one-rm-estimator',
    name: '1RM Estimator',
    description: 'Estimate your one-rep max using 7 industry-standard formulas. Includes training zones and RPE-based targets.',
    icon: Target,
    color: 'text-amber-400',
    bg: 'bg-amber-500/10',
    border: 'border-amber-500/30',
  },
];

export default function CalculatorsPage() {
  return (
    <div className="min-h-screen bg-bg-primary">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-950/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center">
                <Calculator className="w-6 h-6 text-emerald-400" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">Calculators</h1>
                <p className="text-sm text-slate-400">Plate calculator & 1RM estimator for workout planning</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 [&>*]:min-w-0">
          {tools.map((tool, index) => (
            <article
              key={tool.id}
              className={`rounded-2xl border p-6 transition-all hover:shadow-xl ${tool.bg} ${tool.border}`}
            >
              <div className="flex items-start gap-4 mb-6">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${tool.bg} ${tool.border}`}>
                  <tool.icon className={`w-6 h-6 ${tool.color}`} />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-white">{tool.name}</h2>
                  <p className="text-sm text-slate-400 mt-1">{tool.description}</p>
                </div>
              </div>

              {index === 0 && <PlateCalculator defaultWeight={100} defaultUnit="kg" />}
              {index === 1 && <OneRMEstimator defaultWeight={100} defaultReps={5} defaultUnit="kg" />}
            </article>
          ))}
        </div>

        {/* Quick Access Cards */}
        <section className="mt-12">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <BarChart2 className="w-5 h-5 text-emerald-400" />
            Quick Reference
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 [&>*]:min-w-0">
            <QuickReferenceCard
              title="Common Plate Combos (kg)"
              items={[60, 80, 100, 120, 140].map((w) => plateCombo(w, 'kg'))}
            />
            <QuickReferenceCard
              title="Common Plate Combos (lbs)"
              items={[135, 185, 225, 275, 315].map((w) => plateCombo(w, 'lbs'))}
            />
            <QuickReferenceCard
              title="RPE Quick Guide"
              items={[
                'RPE 10 = Failure (0 reps in reserve)',
                'RPE 9.5 = Could do 1 more rep',
                'RPE 9 = 1 rep in reserve',
                'RPE 8 = 2 reps in reserve',
                'RPE 7 = 3 reps in reserve',
                'RPE 6 = 4 reps in reserve (warm-up)',
              ]}
            />
            <QuickReferenceCard
              title="Training % Zones"
              items={[
                '50-60% = Warm-up / Technique',
                '65-75% = Hypertrophy / Volume',
                '75-85% = Strength / Power',
                '85-95% = Peaking / Max Strength',
                '95-100% = Testing / Competition',
              ]}
            />
          </div>
        </section>
      </main>
    </div>
  );
}

function QuickReferenceCard({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="bg-slate-900/50 border border-slate-800 rounded-xl p-5">
      <h3 className="font-medium text-white mb-3">{title}</h3>
      <ul className="space-y-2 text-sm text-slate-300">
        {items.map((item, i) => (
          <li key={i} className="flex items-start gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-2 shrink-0" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}