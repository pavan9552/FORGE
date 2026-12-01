'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  User, Scale, Target, Bell, Palette, Database, Info, Moon, Sun, RotateCcw, Apple, Flame, BarChart2,
  TrendingUp, Bot, Loader2, AlertCircle, FileJson, Dumbbell, CheckCircle2, Cpu, Plug, Users,
} from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui';
import { Button } from '@/components/ui';
import { Badge } from '@/components/ui';
import { Input } from '@/components/ui';
import { cn } from '@/lib/utils';
import { toDateKey } from '@/lib/dates';
import { useEffect, useRef, useState } from 'react';
import { useSettings, type ProfileFields, type SaveStatus, type AppPreferences, type UnitsPrefs, type NotificationPrefs } from '@/hooks/useSettings';
import { LocalAISettings } from '@/components/settings/LocalAISettings';
import { IntegrationsSettings } from '@/components/settings/IntegrationsSettings';

interface Section {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string; size?: number }>;
  color: string;
}

const sections: Section[] = [
  { id: 'profile', label: 'Profile', icon: User, color: 'blue' },
  { id: 'targets', label: 'Daily Targets', icon: Target, color: 'red' },
  { id: 'units', label: 'Units & Measures', icon: Scale, color: 'green' },
  { id: 'notifications', label: 'Notifications', icon: Bell, color: 'orange' },
  { id: 'appearance', label: 'Appearance', icon: Palette, color: 'purple' },
  { id: 'localai', label: 'Local AI', icon: Cpu, color: 'purple' },
  { id: 'integrations', label: 'Integrations', icon: Plug, color: 'blue' },
  { id: 'data', label: 'Data & Backup', icon: Database, color: 'blue' },
  { id: 'about', label: 'About', icon: Info, color: 'gray' },
];

const unitRows: Array<{ key: keyof UnitsPrefs; label: string; options: string[] }> = [
  { key: 'weight', label: 'Weight', options: ['kg', 'lbs'] },
  { key: 'height', label: 'Height', options: ['cm', 'ft/in'] },
  { key: 'distance', label: 'Distance', options: ['km', 'mi'] },
  { key: 'energy', label: 'Energy', options: ['kcal', 'kJ'] },
  { key: 'temperature', label: 'Temperature', options: ['°C', '°F'] },
];

const themes: Array<{ key: AppPreferences['appearance']['theme']; label: string; description: string; icon: React.ComponentType<{ className?: string; size?: number }> }> = [
  { key: 'system', label: 'System', description: 'Match OS preference', icon: RotateCcw },
  { key: 'dark', label: 'Dark', description: 'Always dark mode', icon: Moon },
  { key: 'light', label: 'Light', description: 'Always light mode', icon: Sun },
];

const accentColors: Array<{ key: AppPreferences['appearance']['accentColor']; label: string; color: string }> = [
  { key: 'green', label: 'Emerald', color: 'var(--color-accent-green)' },
  { key: 'blue', label: 'Blue', color: 'var(--color-accent-blue)' },
  { key: 'orange', label: 'Amber', color: 'var(--color-accent-orange)' },
  { key: 'red', label: 'Rose', color: 'var(--color-accent-red)' },
  { key: 'purple', label: 'Violet', color: '#A855F7' },
];

// Values match the Profile schema.
const ACTIVITY_LEVELS = [
  { value: 'sedentary', label: 'Sedentary (little/no exercise)', factor: 1.2 },
  { value: 'light', label: 'Light (1-3 days/week)', factor: 1.375 },
  { value: 'moderate', label: 'Moderate (3-5 days/week)', factor: 1.55 },
  { value: 'very_active', label: 'Very Active (6-7 days/week)', factor: 1.725 },
  { value: 'extra_active', label: 'Extra Active (athlete/physical job)', factor: 1.9 },
];
const FITNESS_GOALS = [
  { value: 'fat_loss', label: 'Fat Loss', factor: 0.85 },
  { value: 'muscle_gain', label: 'Muscle Gain', factor: 1.1 },
  { value: 'maintenance', label: 'Maintenance', factor: 1.0 },
  { value: 'strength', label: 'Strength', factor: 1.05 },
  { value: 'endurance', label: 'Endurance', factor: 1.1 },
];
const FITNESS_LEVELS = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

const SELECT_CLASS =
  'w-full px-4 py-3 bg-bg-tertiary border border-border-primary rounded-xl text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-blue focus:border-transparent';

function StatusPill({ status, idleText }: { status: SaveStatus; idleText?: string }) {
  if (status.state === 'saving') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-text-muted" role="status">
        <Loader2 className="w-4 h-4 animate-spin" /> Saving…
      </span>
    );
  }
  if (status.state === 'saved') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-accent-green" role="status">
        <CheckCircle2 className="w-4 h-4" /> Saved
      </span>
    );
  }
  if (status.state === 'error') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-accent-red" role="alert">
        <AlertCircle className="w-4 h-4" /> Error: {status.message}
      </span>
    );
  }
  return idleText ? <span className="text-sm text-text-muted">{idleText}</span> : null;
}

function NotAppliedNote({ children }: { children: React.ReactNode }) {
  return (
    <Card variant="default" className="border-accent-orange-border/50 bg-accent-orange-bg/10">
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-accent-orange-bg flex items-center justify-center flex-shrink-0">
            <Info className="w-4 h-4 text-accent-orange" />
          </div>
          <div>
            <p className="font-medium text-text-primary">Preference saved — not yet applied across the app</p>
            <p className="text-sm text-text-muted mt-1">{children}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/** Number input that keeps a local text draft so users can clear / type freely. */
function NumberField({
  value,
  onChange,
  step,
  placeholder,
  min,
  max,
  integer,
  label,
}: {
  value: number | null;
  onChange: (v: number | null) => void;
  step?: string;
  placeholder?: string;
  min?: number;
  max?: number;
  integer?: boolean;
  label: string;
}) {
  const [draft, setDraft] = useState(value == null ? '' : String(value));
  const [invalid, setInvalid] = useState<string | null>(null);
  const lastValue = useRef(value);

  // Sync when the value changes from outside (e.g. reload).
  useEffect(() => {
    if (value !== lastValue.current) {
      lastValue.current = value;
      setDraft(value == null ? '' : String(value));
    }
  }, [value]);

  return (
    <div>
      <label className="block text-sm font-medium text-text-secondary mb-2">{label}</label>
      <Input
        type="number"
        inputMode={integer ? 'numeric' : 'decimal'}
        step={step}
        min={min}
        max={max}
        value={draft}
        placeholder={placeholder}
        aria-invalid={!!invalid}
        onChange={(e) => {
          const text = e.target.value;
          setDraft(text);
          if (text.trim() === '') {
            setInvalid(null);
            lastValue.current = null;
            onChange(null);
            return;
          }
          const n = Number(text);
          if (!Number.isFinite(n)) {
            setInvalid('Not a number');
            return;
          }
          if ((min !== undefined && n < min) || (max !== undefined && n > max)) {
            setInvalid(`Must be between ${min} and ${max}`);
            return;
          }
          setInvalid(null);
          const v = integer ? Math.round(n) : n;
          lastValue.current = v;
          onChange(v);
        }}
      />
      {invalid && <p className="mt-1 text-xs text-accent-red">{invalid} — not saved</p>}
    </div>
  );
}

export default function SettingsPage() {
  const [activeSection, setActiveSection] = useState('profile');
  const s = useSettings();

  const renderSection = () => {
    if (s.loading) {
      return (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 text-accent-blue animate-spin" />
        </div>
      );
    }
    if (s.loadError || !s.profile || !s.prefs) {
      return (
        <Card variant="default">
          <CardContent className="p-6 text-center space-y-3">
            <p className="text-accent-red">Couldn&apos;t load settings: {s.loadError ?? 'Unknown error'}</p>
            <Button variant="secondary" onClick={s.reload}>Retry</Button>
          </CardContent>
        </Card>
      );
    }
    switch (activeSection) {
      case 'profile':
        return <ProfileSection profile={s.profile} update={s.updateProfile} status={s.profileStatus} />;
      case 'targets':
        return <TargetsSection profile={s.profile} update={s.updateProfile} status={s.profileStatus} />;
      case 'units':
        return <UnitsSection units={s.prefs.units} save={(u) => s.savePrefs({ units: u })} status={s.prefsStatus} />;
      case 'notifications':
        return <NotificationsSection notifications={s.prefs.notifications} save={(n) => s.savePrefs({ notifications: n })} status={s.prefsStatus} />;
      case 'appearance':
        return (
          <AppearanceSection
            prefs={s.prefs}
            setTheme={(theme) => s.savePrefs({ appearance: { theme } })}
            setAccentColor={(accentColor) => s.savePrefs({ appearance: { accentColor } })}
            reset={s.resetPrefs}
            status={s.prefsStatus}
          />
        );
      case 'localai':
        return (
          <Card variant="default">
            <CardHeader><h2 className="text-xl font-bold text-text-primary">Local AI</h2></CardHeader>
            <CardContent><LocalAISettings /></CardContent>
          </Card>
        );
      case 'integrations':
        return (
          <Card variant="default">
            <CardHeader><h2 className="text-xl font-bold text-text-primary">Integrations</h2></CardHeader>
            <CardContent><IntegrationsSettings /></CardContent>
          </Card>
        );
      case 'data':
        return <DataSection profileName={s.profile.name} />;
      case 'about':
        return <AboutSection />;
      default:
        return null;
    }
  };

  return (
    <div className="p-4 md:p-6 lg:p-8">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="mb-8">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-text-primary">Settings</h1>
            <p className="mt-1 text-text-secondary">
              {s.profile ? (
                <>Editing profile <span className="font-medium text-text-primary">{s.profile.name || 'Unnamed'}</span> · </>
              ) : null}
              <Link href="/settings/profiles" className="inline-flex min-h-[32px] items-center underline hover:text-text-primary">Manage profiles</Link>
            </p>
          </div>
        </div>
      </motion.div>

      <div className="flex flex-col lg:flex-row gap-6">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5 }} className="lg:w-64 flex-shrink-0">
          <Card variant="default">
            <CardContent className="p-3 space-y-1">
              {sections.map((section) => (
                <Button
                  key={section.id}
                  variant={activeSection === section.id ? 'primary' : 'ghost'}
                  size="sm"
                  className={cn('w-full justify-start gap-3', activeSection === section.id && 'shadow-lg')}
                  onClick={() => {
                    void s.flushProfile();
                    setActiveSection(section.id);
                  }}
                >
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: `var(--color-accent-${section.color}-bg)` }}>
                    <section.icon className={`w-4.5 h-4.5 text-[var(--color-accent-${section.color})]`} />
                  </div>
                  <span className="font-medium">{section.label}</span>
                </Button>
              ))}
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5 }} className="flex-1 min-w-0">
          {renderSection()}
        </motion.div>
      </div>
    </div>
  );
}

type Update = (changes: Partial<ProfileFields>) => void;

function ProfileSection({ profile, update, status }: { profile: ProfileFields; update: Update; status: SaveStatus }) {
  const activityKnown = !profile.activityLevel || ACTIVITY_LEVELS.some((a) => a.value === profile.activityLevel);
  const goalKnown = !profile.fitnessGoal || FITNESS_GOALS.some((g) => g.value === profile.fitnessGoal);

  // Calculated metrics only when all inputs are present (no invented defaults).
  const { height, weight, age, gender } = profile;
  const hasBody = height != null && weight != null && height > 0;
  const bmi = hasBody ? weight! / ((height! / 100) ** 2) : null;
  const canBmr = hasBody && age != null && (gender === 'male' || gender === 'female');
  // Mifflin-St Jeor
  const bmr = canBmr ? 10 * weight! + 6.25 * height! - 5 * age! + (gender === 'male' ? 5 : -161) : null;
  const activity = ACTIVITY_LEVELS.find((a) => a.value === profile.activityLevel);
  const tdee = bmr != null && activity ? bmr * activity.factor : null;
  const goal = FITNESS_GOALS.find((g) => g.value === profile.fitnessGoal);
  const suggested = tdee != null && goal ? tdee * goal.factor : null;

  return (
    <div className="space-y-6">
      <Card variant="default">
        <CardHeader>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-text-primary">Profile</h2>
              <p className="text-sm text-text-muted">Saved to this profile automatically as you type</p>
            </div>
            <StatusPill status={status} />
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-2">Name</label>
              <Input
                value={profile.name}
                maxLength={50}
                // An empty name is rejected by the server and the error is shown.
                onChange={(e) => update({ name: e.target.value })}
                placeholder="Profile name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-2">Gender</label>
              <select value={profile.gender ?? ''} onChange={(e) => update({ gender: e.target.value || null })} className={SELECT_CLASS}>
                <option value="">Not set</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <NumberField label="Age" value={profile.age} integer min={1} max={120} onChange={(v) => update({ age: v })} />
            <NumberField label="Height (cm)" value={profile.height} min={50} max={300} step="0.5" onChange={(v) => update({ height: v })} />
            <NumberField label="Weight (kg)" value={profile.weight} min={20} max={500} step="0.1" onChange={(v) => update({ weight: v })} />
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-2">Experience</label>
              <select value={profile.fitnessLevel ?? ''} onChange={(e) => update({ fitnessLevel: e.target.value || null })} className={SELECT_CLASS}>
                <option value="">Not set</option>
                {FITNESS_LEVELS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-2">Activity Level</label>
            <select value={profile.activityLevel ?? ''} onChange={(e) => update({ activityLevel: e.target.value || null })} className={SELECT_CLASS}>
              <option value="">Not set</option>
              {!activityKnown && <option value={profile.activityLevel!} disabled>{profile.activityLevel} (old value — please choose)</option>}
              {ACTIVITY_LEVELS.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-2">Primary Goal</label>
            <select value={profile.fitnessGoal ?? ''} onChange={(e) => update({ fitnessGoal: e.target.value || null })} className={SELECT_CLASS}>
              <option value="">Not set</option>
              {!goalKnown && <option value={profile.fitnessGoal!} disabled>{profile.fitnessGoal} (old value — please choose)</option>}
              {FITNESS_GOALS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
            </select>
          </div>
        </CardContent>
      </Card>

      <Card variant="default">
        <CardHeader>
          <h2 className="text-xl font-bold text-text-primary">Calculated Metrics</h2>
          <p className="text-sm text-text-muted">
            BMR uses Mifflin-St Jeor (needs height, weight, age and male/female). TDEE = BMR × activity factor. Suggested calories = TDEE × goal factor.
          </p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'BMI', value: bmi != null ? bmi.toFixed(1) : '—', unit: '', desc: bmi == null ? 'Needs height & weight' : bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal' : bmi < 30 ? 'Overweight' : 'Obese' },
              { label: 'BMR', value: bmr != null ? Math.round(bmr).toLocaleString() : '—', unit: bmr != null ? 'kcal' : '', desc: bmr != null ? 'Basal Metabolic Rate' : 'Needs age & male/female' },
              { label: 'TDEE', value: tdee != null ? Math.round(tdee).toLocaleString() : '—', unit: tdee != null ? 'kcal' : '', desc: tdee != null ? `× ${activity!.factor} activity` : 'Needs BMR & activity level' },
              { label: 'Suggested', value: suggested != null ? Math.round(suggested).toLocaleString() : '—', unit: suggested != null ? 'kcal' : '', desc: suggested != null ? `× ${goal!.factor} for ${goal!.label}` : 'Needs TDEE & goal' },
            ].map((metric) => (
              <div key={metric.label} className="p-4 bg-bg-tertiary/50 rounded-xl">
                <p className="text-xs font-medium text-text-muted uppercase tracking-wider">{metric.label}</p>
                <div className="mt-1 flex items-baseline gap-1"><p className="text-2xl font-bold text-text-primary">{metric.value}</p><span className="text-sm text-text-muted">{metric.unit}</span></div>
                <p className="mt-1 text-xs text-text-muted">{metric.desc}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function TargetsSection({ profile, update, status }: { profile: ProfileFields; update: Update; status: SaveStatus }) {
  return (
    <div className="space-y-6">
      <Card variant="default">
        <CardHeader>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-text-primary">Daily Targets</h2>
              <p className="text-sm text-text-muted">Used by the dashboard, nutrition and analytics. Leave empty for no target.</p>
            </div>
            <StatusPill status={status} />
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <NumberField label="Calories (kcal)" value={profile.targetCalories} integer min={0} max={20000} step="50" onChange={(v) => update({ targetCalories: v })} />
            <NumberField label="Protein (g)" value={profile.targetProtein} min={0} max={2000} step="5" onChange={(v) => update({ targetProtein: v })} />
            <NumberField label="Carbs (g)" value={profile.targetCarbs} min={0} max={3000} step="5" onChange={(v) => update({ targetCarbs: v })} />
            <NumberField label="Fat (g)" value={profile.targetFat} min={0} max={1000} step="5" onChange={(v) => update({ targetFat: v })} />
            <NumberField label="Fiber (g)" value={profile.targetFiber} min={0} max={500} step="1" onChange={(v) => update({ targetFiber: v })} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <NumberField label="Steps" value={profile.targetSteps} integer min={0} max={200000} step="500" onChange={(v) => update({ targetSteps: v })} />
            <NumberField label="Water (L)" value={profile.targetWater} min={0} max={20} step="0.25" onChange={(v) => update({ targetWater: v })} />
            <NumberField label="Sleep (h)" value={profile.targetSleep} min={0} max={24} step="0.5" onChange={(v) => update({ targetSleep: v })} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="relative inline-flex items-center cursor-pointer">
      <input type="checkbox" aria-label={label} checked={checked} onChange={(e) => onChange(e.target.checked)} className="sr-only peer" />
      <div className="w-11 h-6 bg-bg-tertiary peer-focus:ring-4 peer-focus:ring-accent-blue peer-checked:bg-accent-green rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all" />
    </label>
  );
}

function UnitsSection({ units, save, status }: { units: UnitsPrefs; save: (u: Partial<UnitsPrefs>) => void; status: SaveStatus }) {
  return (
    <div className="space-y-6">
      <Card variant="default">
        <CardHeader>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-text-primary">Units & Measurements</h2>
              <p className="text-sm text-text-muted">Your preferred display units</p>
            </div>
            <StatusPill status={status} />
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {unitRows.map((unit) => (
            <div key={unit.key} className="flex items-center justify-between p-4 bg-bg-tertiary/50 rounded-xl">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-accent-blue-bg flex items-center justify-center"><Scale className="w-5 h-5 text-accent-blue" /></div>
                <p className="font-medium text-text-primary">{unit.label}</p>
              </div>
              <select
                aria-label={`${unit.label} unit`}
                value={units[unit.key]}
                onChange={(e) => save({ [unit.key]: e.target.value } as Partial<UnitsPrefs>)}
                className="px-4 py-2 bg-bg-primary border border-border-primary rounded-lg text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-blue"
              >
                {unit.options.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
              </select>
            </div>
          ))}
        </CardContent>
      </Card>

      <NotAppliedNote>
        All data is stored in metric (kg, cm, km, kcal). Screens still display metric values; this preference is stored for upcoming unit conversion and does not change any recorded data.
      </NotAppliedNote>
    </div>
  );
}

function NotificationsSection({ notifications, save, status }: { notifications: NotificationPrefs; save: (n: Partial<NotificationPrefs>) => void; status: SaveStatus }) {
  const items: Array<{ key: keyof NotificationPrefs; label: string; desc: string; icon: React.ComponentType<{ className?: string }>; color: string }> = [
    { key: 'workoutReminders', label: 'Workout Reminders', desc: 'Remind me when it is time to train', icon: Dumbbell, color: 'red' },
    { key: 'mealReminders', label: 'Meal Reminders', desc: 'Notifications for scheduled meals', icon: Apple, color: 'green' },
    { key: 'progressUpdates', label: 'Progress Updates', desc: 'Weekly progress summaries', icon: TrendingUp, color: 'blue' },
    { key: 'weeklyReport', label: 'Weekly Report', desc: 'Weekly analytics summary', icon: BarChart2, color: 'purple' },
    { key: 'streakAlerts', label: 'Streak Alerts', desc: 'Notify when streaks are at risk', icon: Flame, color: 'orange' },
    { key: 'coachInsights', label: 'AI Coach Insights', desc: 'Personalized recommendations', icon: Bot, color: 'purple' },
  ];

  return (
    <div className="space-y-6">
      <Card variant="default">
        <CardHeader>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-text-primary">Notifications</h2>
              <p className="text-sm text-text-muted">Choose which notifications you want</p>
            </div>
            <StatusPill status={status} />
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {items.map((item) => (
            <div key={item.key} className="flex items-center justify-between p-4 bg-bg-tertiary/50 rounded-xl">
              <div className="flex items-center gap-4">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center bg-[var(--color-accent-${item.color}-bg)]`}><item.icon className={`w-5 h-5 text-[var(--color-accent-${item.color})]`} /></div>
                <div><p className="font-medium text-text-primary">{item.label}</p><p className="text-sm text-text-muted">{item.desc}</p></div>
              </div>
              <Toggle label={item.label} checked={notifications[item.key]} onChange={(v) => save({ [item.key]: v } as Partial<NotificationPrefs>)} />
            </div>
          ))}
        </CardContent>
      </Card>

      <NotAppliedNote>FORGE does not send notifications yet. Your choices are stored and will be used once local notifications ship.</NotAppliedNote>
    </div>
  );
}

function AppearanceSection({
  prefs,
  setTheme,
  setAccentColor,
  reset,
  status,
}: {
  prefs: AppPreferences;
  setTheme: (t: AppPreferences['appearance']['theme']) => void;
  setAccentColor: (c: AppPreferences['appearance']['accentColor']) => void;
  reset: () => Promise<boolean>;
  status: SaveStatus;
}) {
  const { theme, accentColor } = prefs.appearance;
  const [confirmReset, setConfirmReset] = useState(false);
  return (
    <div className="space-y-6">
      <Card variant="default">
        <CardHeader>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-text-primary">Theme</h2>
              <p className="text-sm text-text-muted">Choose your preferred color scheme</p>
            </div>
            <StatusPill status={status} />
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            {themes.map((t) => (
              <Button key={t.key} variant={theme === t.key ? 'primary' : 'ghost'} size="lg" className={cn('h-24 flex-col gap-3 p-6', theme === t.key && 'shadow-lg')} onClick={() => setTheme(t.key)} aria-pressed={theme === t.key}>
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${theme === t.key ? 'bg-[var(--color-accent-purple-bg)]' : 'bg-[var(--color-bg-tertiary)]'}`}><t.icon className={`w-6 h-6 ${theme === t.key ? 'text-[var(--color-accent-purple)]' : 'text-[var(--color-text-muted)]'}`} /></div>
                <span className="font-medium">{t.label}</span>
                <span className="text-xs text-text-muted">{t.description}</span>
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card variant="default">
        <CardHeader><h2 className="text-xl font-bold text-text-primary">Accent Color</h2><p className="text-sm text-text-muted">Primary color for highlights and actions</p></CardHeader>
        <CardContent>
          <div className="flex gap-3 flex-wrap">
            {accentColors.map((color) => (
              <Button
                key={color.key}
                aria-label={color.label}
                aria-pressed={accentColor === color.key}
                variant={accentColor === color.key ? 'primary' : 'ghost'}
                size="lg"
                className={cn('h-16 w-16 p-0 rounded-xl', accentColor === color.key && 'ring-2 ring-offset-2 ring-offset-bg-primary')}
                onClick={() => setAccentColor(color.key)}
                style={{ backgroundColor: accentColor === color.key ? color.color : 'var(--color-bg-tertiary)', borderColor: accentColor === color.key ? color.color : 'var(--color-border-primary)' } as React.CSSProperties}
              >
                <div className="w-8 h-8 rounded-lg" style={{ backgroundColor: color.color }} />
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      <NotAppliedNote>The app currently always uses its dark theme and default accent; your selection is stored for when theming ships.</NotAppliedNote>

      <Card variant="default">
        <CardHeader>
          <h2 className="text-xl font-bold text-text-primary">Reset Preferences</h2>
          <p className="text-sm text-text-muted">Resets units, notification and appearance preferences of this profile to defaults. Logged data and targets are not touched.</p>
        </CardHeader>
        <CardContent>
          {confirmReset ? (
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm text-text-primary">Reset preferences for this profile?</span>
              <Button variant="secondary" onClick={() => setConfirmReset(false)}>Cancel</Button>
              <Button
                variant="danger"
                onClick={async () => {
                  await reset();
                  setConfirmReset(false);
                }}
              >
                Reset
              </Button>
            </div>
          ) : (
            <Button variant="ghost" className="text-accent-red" onClick={() => setConfirmReset(true)}>Reset preferences…</Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

type BackupFile = Record<string, unknown> & { version: string; exportedAt: string; profileId: string };

interface RestoreResponse {
  success: boolean;
  dryRun: boolean;
  restored?: string[];
  errors?: string[];
  error?: string;
  stats?: Record<string, { created: number; skipped: number; failed: number; updated?: number }>;
}

const RESTORE_GROUPS = [
  { key: 'includeWorkouts', label: 'Workouts & routines' },
  { key: 'includeNutrition', label: 'Nutrition, recipes, favorites' },
  { key: 'includeMeasurements', label: 'Measurements' },
  { key: 'includeLifestyle', label: 'Cardio, steps, water, sleep, habits, check-ins' },
  { key: 'includeSettings', label: 'Preferences & targets' },
  { key: 'includePhotos', label: 'Progress photo records (metadata only — image files are not in the backup)' },
] as const;

type RestoreFlags = Record<(typeof RESTORE_GROUPS)[number]['key'], boolean>;

function DataSection({ profileName }: { profileName: string }) {
  const [exporting, setExporting] = useState<string | null>(null);
  const [exportMsg, setExportMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [exportPhotos, setExportPhotos] = useState(false);

  const [file, setFile] = useState<{ name: string; data: BackupFile } | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [flags, setFlags] = useState<RestoreFlags>({
    includeWorkouts: true,
    includeNutrition: true,
    includeMeasurements: true,
    includeLifestyle: true,
    includeSettings: true,
    includePhotos: false,
  });
  const [preview, setPreview] = useState<RestoreResponse | null>(null);
  const [result, setResult] = useState<RestoreResponse | null>(null);
  const [busy, setBusy] = useState<'preview' | 'restore' | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = async (type: string) => {
    setExporting(type);
    setExportMsg(null);
    try {
      const params = new URLSearchParams({ type });
      if (type === 'full' && exportPhotos) params.set('includePhotos', 'true');
      const response = await fetch(`/api/export?${params}`);
      if (!response.ok) {
        let msg = `Request failed (${response.status})`;
        try {
          const body = await response.json();
          if (body?.error) msg = body.error;
        } catch {
          /* non-JSON */
        }
        throw new Error(msg);
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const disposition = response.headers.get('Content-Disposition');
      a.download = disposition?.match(/filename="(.+)"/)?.[1] || `forge-${type}-${toDateKey()}.${type === 'full' ? 'json' : 'csv'}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      setExportMsg({ ok: true, text: `Downloaded ${a.download}` });
    } catch (error) {
      setExportMsg({ ok: false, text: `Export failed: ${error instanceof Error ? error.message : 'unknown error'}` });
    } finally {
      setExporting(null);
    }
  };

  const resetRestore = () => {
    setFile(null);
    setPreview(null);
    setResult(null);
    setFileError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    setPreview(null);
    setResult(null);
    setFileError(null);
    setFile(null);
    if (!f) return;
    const reader = new FileReader();
    reader.onerror = () => setFileError('Could not read the file');
    reader.onload = (event) => {
      try {
        const data = JSON.parse(String(event.target?.result ?? ''));
        // Matches the format produced by "Complete Export (JSON)".
        if (!data || typeof data !== 'object' || typeof data.version !== 'string' || typeof data.exportedAt !== 'string' || typeof data.profileId !== 'string') {
          setFileError('Not a FORGE backup file (expected version, exportedAt and profileId).');
          return;
        }
        setFile({ name: f.name, data });
      } catch {
        setFileError('File is not valid JSON.');
      }
    };
    reader.readAsText(f);
  };

  const postRestore = async (dryRun: boolean): Promise<RestoreResponse> => {
    const response = await fetch('/api/backup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: file!.data, options: { ...flags, dryRun } }),
    });
    let body: RestoreResponse;
    try {
      body = await response.json();
    } catch {
      body = { success: false, dryRun, error: `Request failed (${response.status})` };
    }
    if (!response.ok && body.success !== false) body = { ...body, success: false };
    if (!response.ok && !body.error) body.error = body.errors?.join(', ') || `Request failed (${response.status})`;
    return body;
  };

  const runPreview = async () => {
    if (!file) return;
    setBusy('preview');
    setResult(null);
    try {
      setPreview(await postRestore(true));
    } catch (err) {
      setPreview({ success: false, dryRun: true, error: err instanceof Error ? err.message : 'Network error' });
    } finally {
      setBusy(null);
    }
  };

  const runRestore = async () => {
    if (!file) return;
    setBusy('restore');
    try {
      setResult(await postRestore(false));
      setPreview(null);
    } catch (err) {
      setResult({ success: false, dryRun: false, error: err instanceof Error ? err.message : 'Network error' });
    } finally {
      setBusy(null);
    }
  };

  const totals = (r: RestoreResponse | null) => {
    const stats = Object.values(r?.stats ?? {});
    return {
      created: stats.reduce((a, s) => a + s.created, 0),
      skipped: stats.reduce((a, s) => a + s.skipped, 0),
      failed: stats.reduce((a, s) => a + s.failed, 0),
    };
  };

  const exportItems: Array<{ type: string; label: string; desc: string; icon: React.ComponentType<{ className?: string }>; color: 'green' | 'blue' | 'orange' | 'red' | 'purple'; format: string }> = [
    { type: 'full', label: 'Complete Backup (JSON)', desc: 'Everything in this profile — can be restored below', icon: FileJson, color: 'blue', format: 'JSON' },
    { type: 'workouts', label: 'Workouts (CSV)', desc: 'Completed sessions with sets, reps, weights', icon: Dumbbell, color: 'red', format: 'CSV' },
    { type: 'nutrition', label: 'Nutrition (CSV)', desc: 'Meals and foods with macros', icon: Apple, color: 'green', format: 'CSV' },
    { type: 'weight', label: 'Weight History (CSV)', desc: 'Body weight with body fat', icon: Scale, color: 'orange', format: 'CSV' },
    { type: 'measurements', label: 'All Measurements (CSV)', desc: 'Weight, body fat, tape measurements', icon: Target, color: 'purple', format: 'CSV' },
  ];

  const previewTotals = totals(preview);
  const resultTotals = totals(result);

  return (
    <div className="space-y-6">
      <Card variant="default">
        <CardHeader>
          <h2 className="text-xl font-bold text-text-primary">Export Data</h2>
          <p className="text-sm text-text-muted">Exports contain the active profile ({profileName || 'Unnamed'}) only</p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {exportItems.map((item) => (
              <Button
                key={item.type}
                variant="ghost"
                className="h-28 flex-col items-start gap-2 p-4 text-left"
                onClick={() => handleExport(item.type)}
                disabled={exporting !== null}
              >
                <div className="flex items-center justify-between w-full">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center bg-[var(--color-accent-${item.color}-bg)]`}>
                      <item.icon className={`w-5 h-5 text-[var(--color-accent-${item.color})]`} />
                    </div>
                    <div>
                      <p className="font-medium text-text-primary">{item.label}</p>
                      <p className="text-xs text-text-muted">{item.desc}</p>
                    </div>
                  </div>
                  <Badge variant={item.color} size="sm">{item.format}</Badge>
                </div>
                {exporting === item.type && <Loader2 className="w-5 h-5 text-accent-blue animate-spin" />}
              </Button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm text-text-secondary">
            <input type="checkbox" checked={exportPhotos} onChange={(e) => setExportPhotos(e.target.checked)} />
            Include progress photo records in the JSON backup (metadata only)
          </label>
          {exportMsg && <p className={cn('text-sm', exportMsg.ok ? 'text-accent-green' : 'text-accent-red')}>{exportMsg.text}</p>}
        </CardContent>
      </Card>

      <Card variant="default">
        <CardHeader>
          <h2 className="text-xl font-bold text-text-primary">Restore from Backup</h2>
          <p className="text-sm text-text-muted">
            Merges a FORGE JSON backup into the active profile ({profileName || 'Unnamed'}). Records already present are skipped; nothing is deleted or overwritten.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <input ref={fileInputRef} type="file" accept=".json,application/json" onChange={handleFileSelect} className="hidden" id="forge-restore-file" />
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" onClick={() => fileInputRef.current?.click()} disabled={busy !== null}>
              <FileJson className="w-4 h-4 mr-2" /> Choose backup file
            </Button>
            {file && <span className="text-sm text-text-secondary">{file.name} · exported {String(file.data.exportedAt).slice(0, 10)}</span>}
          </div>
          {fileError && <p className="text-sm text-accent-red">{fileError}</p>}

          {file && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {RESTORE_GROUPS.map((g) => (
                  <label key={g.key} className="flex items-center gap-2 text-sm text-text-secondary">
                    <input
                      type="checkbox"
                      checked={flags[g.key]}
                      onChange={(e) => {
                        setFlags((prev) => ({ ...prev, [g.key]: e.target.checked }));
                        setPreview(null);
                      }}
                    />
                    {g.label}
                  </label>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" onClick={runPreview} disabled={busy !== null}>
                  {busy === 'preview' ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Check backup (no changes)'}
                </Button>
                <Button variant="ghost" onClick={resetRestore} disabled={busy !== null}>Clear</Button>
              </div>
            </>
          )}

          {preview && (
            <div className={cn('p-4 rounded-xl text-sm space-y-2', preview.success ? 'bg-bg-tertiary/50' : 'bg-accent-red-bg/20 text-accent-red')}>
              {preview.success ? (
                <>
                  <p className="text-text-primary font-medium">
                    Would add {previewTotals.created} record(s), skip {previewTotals.skipped} already present
                    {previewTotals.failed ? `, ignore ${previewTotals.failed} invalid` : ''}.
                  </p>
                  {preview.errors && preview.errors.length > 0 && (
                    <ul className="list-disc pl-5 text-text-muted">{preview.errors.map((e) => <li key={e}>{e}</li>)}</ul>
                  )}
                  <div className="flex items-center gap-3 pt-2">
                    <AlertCircle className="w-4 h-4 text-accent-orange" />
                    <span className="text-text-muted">Restore writes to “{profileName || 'Unnamed'}”.</span>
                    <Button variant="primary" onClick={runRestore} disabled={busy !== null}>
                      {busy === 'restore' ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Confirm restore'}
                    </Button>
                  </div>
                </>
              ) : (
                <p>Backup check failed: {preview.error ?? preview.errors?.join(', ') ?? 'Unknown error'}</p>
              )}
            </div>
          )}

          {result && (
            <div className={cn('p-4 rounded-xl text-sm space-y-1', result.success ? 'bg-accent-green-bg/20 text-text-primary' : 'bg-accent-red-bg/20 text-accent-red')}>
              {result.success ? (
                <>
                  <p className="font-medium">Restore complete: {resultTotals.created} added, {resultTotals.skipped} already present{resultTotals.failed ? `, ${resultTotals.failed} invalid ignored` : ''}.</p>
                  {result.errors && result.errors.length > 0 && <ul className="list-disc pl-5 text-text-muted">{result.errors.map((e) => <li key={e}>{e}</li>)}</ul>}
                </>
              ) : (
                <p>Restore failed — nothing was written: {result.error ?? result.errors?.join(', ') ?? 'Unknown error'}</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function AboutSection() {
  return (
    <div className="space-y-6">
      <Card variant="default">
        <CardHeader><h2 className="text-xl font-bold text-text-primary">About</h2></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4 p-4 bg-bg-tertiary/50 rounded-xl">
            <div className="w-12 h-12 rounded-xl bg-accent-purple-bg flex items-center justify-center"><Dumbbell className="w-6 h-6 text-accent-purple" /></div>
            <div>
              <p className="font-bold text-text-primary">FORGE</p>
              <p className="text-sm text-text-muted">Local-first fitness tracker · your data stays in a local SQLite database</p>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div className="p-4 bg-bg-tertiary/50 rounded-xl"><p className="text-xl font-bold text-text-primary">SQLite</p><p className="text-xs text-text-muted">Database</p></div>
            <div className="p-4 bg-bg-tertiary/50 rounded-xl"><p className="text-xl font-bold text-text-primary">Prisma 5</p><p className="text-xs text-text-muted">ORM</p></div>
            <div className="p-4 bg-bg-tertiary/50 rounded-xl"><p className="text-xl font-bold text-text-primary">Next.js 16</p><p className="text-xs text-text-muted">Framework</p></div>
            <div className="p-4 bg-bg-tertiary/50 rounded-xl"><p className="text-xl font-bold text-text-primary">React 19</p><p className="text-xs text-text-muted">UI Library</p></div>
          </div>
          <Link href="/settings/profiles" className="inline-flex items-center gap-2 text-sm text-text-secondary hover:text-text-primary">
            <Users className="w-4 h-4" /> Manage profiles
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
