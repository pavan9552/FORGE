'use client';

import { motion } from 'framer-motion';
import { User, Scale, Dumbbell, Bell, Palette, Database, Download, Upload, Trash2, Shield, Moon, Sun, RotateCcw, Key, Globe, HelpCircle, Info, ChevronRight, Apple, Flame, BarChart2, TrendingUp, Bot, Image, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui';
import { Button } from '@/components/ui';
import { Badge } from '@/components/ui';
import { Input } from '@/components/ui';
import { cn } from '@/lib/utils';
import { useState } from 'react';
import { useSettings } from '@/hooks/useSettings';

interface Section {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string; size?: number }>;
  color: string;
}

const sections: Section[] = [
  { id: 'profile', label: 'Profile', icon: User, color: 'blue' },
  { id: 'units', label: 'Units & Measures', icon: Scale, color: 'green' },
  { id: 'training', label: 'Training', icon: Dumbbell, color: 'red' },
  { id: 'notifications', label: 'Notifications', icon: Bell, color: 'orange' },
  { id: 'appearance', label: 'Appearance', icon: Palette, color: 'purple' },
  { id: 'data', label: 'Data & Privacy', icon: Database, color: 'blue' },
  { id: 'advanced', label: 'Advanced', icon: Shield, color: 'gray' },
];

const units: Array<{ key: keyof UnitsState; label: string; options: string[]; default: string }> = [
  { key: 'weight', label: 'Weight', options: ['kg', 'lbs'], default: 'kg' },
  { key: 'height', label: 'Height', options: ['cm', 'ft/in'], default: 'cm' },
  { key: 'distance', label: 'Distance', options: ['km', 'mi'], default: 'km' },
  { key: 'energy', label: 'Energy', options: ['kcal', 'kJ'], default: 'kcal' },
  { key: 'temperature', label: 'Temperature', options: ['°C', '°F'], default: '°C' },
];

const themes: Array<{ key: string; label: string; description: string; icon: React.ComponentType<{ className?: string; size?: number }> }> = [
  { key: 'system', label: 'System', description: 'Match OS preference', icon: RotateCcw },
  { key: 'dark', label: 'Dark', description: 'Always dark mode', icon: Moon },
  { key: 'light', label: 'Light', description: 'Always light mode', icon: Sun },
];

const accentColors = [
  { key: 'green', label: 'Emerald', color: 'var(--color-accent-green)' },
  { key: 'blue', label: 'Blue', color: 'var(--color-accent-blue)' },
  { key: 'orange', label: 'Amber', color: 'var(--color-accent-orange)' },
  { key: 'red', label: 'Rose', color: 'var(--color-accent-red)' },
  { key: 'purple', label: 'Violet', color: '#A855F7' },
];

export default function SettingsPage() {
  const [activeSection, setActiveSection] = useState('profile');
  const { settings, loading, saving, error, saveProfile, saveUnits, saveNotifications, saveAppearance, refetch } = useSettings();

  const profile = settings.profile;
  const selectedUnits = settings.units;
  const theme = settings.appearance.theme;
  const accentColor = settings.appearance.accentColor;
  const notifications = settings.notifications;

  const setProfile = (updater: React.SetStateAction<typeof profile>) => {
    const newProfile = typeof updater === 'function' ? updater(profile) : updater;
    saveProfile(newProfile);
  };

  const setSelectedUnits = (updater: React.SetStateAction<typeof selectedUnits>) => {
    const newUnits = typeof updater === 'function' ? updater(selectedUnits) : updater;
    saveUnits(newUnits);
  };

  const setTheme = (newTheme: string) => {
    saveAppearance({ theme: newTheme });
  };

  const setAccentColor = (newColor: string) => {
    saveAppearance({ accentColor: newColor });
  };

  const setNotifications = (updater: React.SetStateAction<typeof notifications>) => {
    const newNotifications = typeof updater === 'function' ? updater(notifications) : updater;
    saveNotifications(newNotifications);
  };

  const renderSection = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 text-accent-blue animate-spin" />
        </div>
      );
    }
    switch (activeSection) {
      case 'profile':
        return <ProfileSection profile={profile} setProfile={setProfile} />;
      case 'units':
        return <UnitsSection units={units} selectedUnits={selectedUnits} setSelectedUnits={setSelectedUnits} />;
      case 'training':
        return <TrainingSection />;
      case 'notifications':
        return <NotificationsSection notifications={notifications} setNotifications={setNotifications} />;
      case 'appearance':
        return <AppearanceSection theme={theme} setTheme={setTheme} accentColor={accentColor} setAccentColor={setAccentColor} themes={themes} accentColors={accentColors} />;
      case 'data':
        return <DataSection />;
      case 'advanced':
        return <AdvancedSection />;
      default:
        return null;
    }
  };

  return (
    <div className="p-4 md:p-6 lg:p-8">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-text-primary">Settings</h1>
            <p className="mt-1 text-text-secondary">Customize your FORGE experience</p>
          </div>
          {saving && (
            <Loader2 className="w-6 h-6 text-accent-blue animate-spin" />
          )}
        </div>
        {error && (
          <div className="mt-3 p-3 bg-accent-red-bg/20 border border-accent-red-border/50 rounded-lg text-accent-red text-sm">
            {error}
          </div>
        )}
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
                  onClick={() => setActiveSection(section.id)}
                  style={activeSection === section.id ? { boxShadow: `0 4px 20px var(--color-accent-${section.color})/30` } : undefined}
                >
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: `var(--color-accent-${section.color}-bg)` }}>
                    <section.icon className={`w-4.5 h-4.5 text-[var(--color-accent-${section.color})]`} />
                  </div>
                  <span className="font-medium">{section.label}</span>
                </Button>
              ))}
            </CardContent>
          </Card>

          <Card variant="default" className="mt-4">
            <CardContent className="p-4 text-center">
              <p className="text-xs text-text-muted">FORGE v1.0.0-beta</p>
              <p className="text-xs text-text-muted mt-1">Phase 2 • Local-first</p>
              <div className="mt-3 flex items-center justify-center gap-2 text-xs text-text-muted">
                <Info className="w-3.5 h-3.5" />
                <span>No cloud • No auth • Your data</span>
              </div>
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

interface Profile {
  name: string;
  email: string;
  height: number;
  weight: number;
  age: number;
  gender: string;
  activityLevel: string;
  goal: string;
}

function ProfileSection({ profile, setProfile }: { profile: Profile; setProfile: React.Dispatch<React.SetStateAction<Profile>> }) {
  const handleInputChange = (field: keyof Profile, value: string | number) => {
    setProfile(prev => ({ ...prev, [field]: value }));
  };

  const handleSelectChange = (field: keyof Profile, value: string) => {
    setProfile(prev => ({ ...prev, [field]: value }));
  };

  // Calculate metrics based on profile
  const heightM = profile.height / 100;
  const bmi = profile.weight / (heightM * heightM);
  const bmr = profile.gender === 'male'
    ? 88.362 + (13.397 * profile.weight) + (4.799 * profile.height) - (5.677 * profile.age)
    : 447.593 + (9.247 * profile.weight) + (3.098 * profile.height) - (4.330 * profile.age);
  const activityMultipliers: Record<string, number> = {
    sedentary: 1.2,
    lightly_active: 1.375,
    moderately_active: 1.55,
    very_active: 1.725,
    extra_active: 1.9,
  };
  const tdee = bmr * (activityMultipliers[profile.activityLevel] || 1.55);
  const goalMultipliers: Record<string, number> = {
    lose_fat: 0.85,
    build_muscle: 1.1,
    recomp: 1.0,
    maintain: 1.0,
    strength: 1.05,
    endurance: 1.1,
  };
  const target = tdee * (goalMultipliers[profile.goal] || 1.0);

  return (
    <div className="space-y-6">
      <Card variant="default">
        <CardHeader>
          <h2 className="text-xl font-bold text-text-primary">Profile</h2>
          <p className="text-sm text-text-muted">Your personal information and fitness profile</p>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-2">Name</label>
              <Input
                value={profile.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                placeholder="Your name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-2">Email</label>
              <Input
                type="email"
                value={profile.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
                placeholder="your@email.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-2">Age</label>
              <Input
                type="number"
                value={profile.age}
                onChange={(e) => handleInputChange('age', parseInt(e.target.value) || 0)}
                placeholder="28"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-2">Gender</label>
              <select
                value={profile.gender}
                onChange={(e) => handleSelectChange('gender', e.target.value)}
                className="w-full px-4 py-3 bg-bg-tertiary border border-border-primary rounded-xl text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-blue focus:border-transparent"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
                <option value="prefer_not">Prefer not to say</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-2">Height (cm)</label>
              <Input
                type="number"
                value={profile.height}
                onChange={(e) => handleInputChange('height', parseInt(e.target.value) || 0)}
                placeholder="178"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-2">Weight (kg)</label>
              <Input
                type="number"
                step="0.1"
                value={profile.weight}
                onChange={(e) => handleInputChange('weight', parseFloat(e.target.value) || 0)}
                placeholder="82.5"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-2">Activity Level</label>
            <select
              value={profile.activityLevel}
              onChange={(e) => handleSelectChange('activityLevel', e.target.value)}
              className="w-full px-4 py-3 bg-bg-tertiary border border-border-primary rounded-xl text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-blue focus:border-transparent"
            >
              <option value="sedentary">Sedentary (little/no exercise)</option>
              <option value="lightly_active">Lightly Active (1-3 days/week)</option>
              <option value="moderately_active">Moderately Active (3-5 days/week)</option>
              <option value="very_active">Very Active (6-7 days/week)</option>
              <option value="extra_active">Extra Active (athlete/physical job)</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-text-secondary mb-2">Primary Goal</label>
            <select
              value={profile.goal}
              onChange={(e) => handleSelectChange('goal', e.target.value)}
              className="w-full px-4 py-3 bg-bg-tertiary border border-border-primary rounded-xl text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-blue focus:border-transparent"
            >
              <option value="lose_fat">Lose Fat</option>
              <option value="build_muscle">Build Muscle</option>
              <option value="recomp">Body Recomposition</option>
              <option value="maintain">Maintain</option>
              <option value="strength">Strength Focus</option>
              <option value="endurance">Endurance Focus</option>
            </select>
          </div>
          <div className="pt-4 border-t border-border-primary">
            <Button variant="secondary" onClick={() => {}}>Saved</Button>
          </div>
        </CardContent>
      </Card>

      <Card variant="default">
        <CardHeader><h2 className="text-xl font-bold text-text-primary">Calculated Metrics</h2><p className="text-sm text-text-muted">Auto-calculated from your profile</p></CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'BMI', value: bmi.toFixed(1), unit: '', desc: bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal' : bmi < 30 ? 'Overweight' : 'Obese' },
              { label: 'BMR', value: Math.round(bmr).toLocaleString(), unit: 'kcal', desc: 'Basal Metabolic Rate' },
              { label: 'TDEE', value: Math.round(tdee).toLocaleString(), unit: 'kcal', desc: 'Total Daily Energy Exp.' },
              { label: 'Target', value: Math.round(target).toLocaleString(), unit: 'kcal', desc: 'Goal calories' },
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

interface UnitsState {
  weight: string;
  height: string;
  distance: string;
  energy: string;
  temperature: string;
}

function UnitsSection({ units, selectedUnits, setSelectedUnits }: { units: Array<{ key: keyof UnitsState; label: string; options: string[] }>; selectedUnits: UnitsState; setSelectedUnits: React.Dispatch<React.SetStateAction<UnitsState>> }) {
  return (
    <div className="space-y-6">
      <Card variant="default">
        <CardHeader><h2 className="text-xl font-bold text-text-primary">Units & Measurements</h2><p className="text-sm text-text-muted">Choose your preferred measurement system</p></CardHeader>
        <CardContent className="space-y-4">
          {units.map((unit) => (
            <div key={unit.key} className="flex items-center justify-between p-4 bg-bg-tertiary/50 rounded-xl">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-accent-blue-bg flex items-center justify-center"><Scale className="w-5 h-5 text-accent-blue" /></div>
                <div><p className="font-medium text-text-primary">{unit.label}</p><p className="text-sm text-text-muted">Current: {selectedUnits[unit.key]}</p></div>
              </div>
              <select
                value={selectedUnits[unit.key]}
                onChange={(e) => setSelectedUnits({ ...selectedUnits, [unit.key]: e.target.value })}
                className="px-4 py-2 bg-bg-primary border border-border-primary rounded-lg text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-blue"
              >
                {unit.options?.map((opt: string) => <option key={opt} value={opt}>{opt}</option>)}
              </select>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card variant="default" className="border-accent-orange-border/50 bg-accent-orange-bg/10">
        <CardContent className="p-4"><div className="flex items-start gap-3"><div className="w-8 h-8 rounded-lg bg-accent-orange-bg flex items-center justify-center flex-shrink-0"><Info className="w-4 h-4 text-accent-orange" /></div><div><p className="font-medium text-text-primary">Unit changes apply globally</p><p className="text-sm text-text-muted mt-1">Changing units will convert all existing data. Your historical data remains intact but displays in the new units.</p></div></div></CardContent>
      </Card>
    </div>
  );
}

interface TrainingPref {
  label: string;
  value: string | boolean;
  type?: string;
  options?: string[];
}

function TrainingSection() {
  const prefs: TrainingPref[] = [
    { label: 'Default Rest Timer', value: '90 sec', options: ['30 sec', '60 sec', '90 sec', '120 sec', '180 sec', 'Custom'] },
    { label: 'Auto-start Rest Timer', value: true, type: 'toggle' },
    { label: 'Haptic Feedback on Timer', value: true, type: 'toggle' },
    { label: 'Show RPE After Sets', value: true, type: 'toggle' },
    { label: 'Auto-progress Weight', value: false, type: 'toggle' },
    { label: 'Plate Calculator', value: true, type: 'toggle' },
    { label: 'Warm-up Calculator', value: true, type: 'toggle' },
    { label: 'Default Workout View', value: 'List', options: ['List', 'Cards', 'Compact'] },
  ];

  return (
    <div className="space-y-6">
      <Card variant="default">
        <CardHeader><h2 className="text-xl font-bold text-text-primary">Training Preferences</h2><p className="text-sm text-text-muted">Customize your workout experience</p></CardHeader>
        <CardContent className="space-y-4">
          {prefs.map((pref, i: number) => (
            <div key={i} className="flex items-center justify-between p-4 bg-bg-tertiary/50 rounded-xl">
              <div><p className="font-medium text-text-primary">{pref.label}</p>{pref.type !== 'toggle' && <p className="text-sm text-text-muted">Current: {pref.value}</p>}</div>
              {pref.type === 'toggle' ? (
                <label className="relative inline-flex items-center cursor-pointer"><input type="checkbox" defaultChecked={pref.value as boolean} className="sr-only peer" /><div className="w-11 h-6 bg-bg-tertiary peer-focus:ring-4 peer-focus:ring-accent-blue peer-checked:bg-accent-green rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all" /></label>
              ) : (
                <select defaultValue={pref.value as string} className="px-3 py-2 bg-bg-primary border border-border-primary rounded-lg text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-accent-blue">{pref.options?.map((opt: string) => <option key={opt} value={opt}>{opt}</option>)}</select>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      <Card variant="default">
        <CardHeader><h2 className="text-xl font-bold text-text-primary">Exercise Defaults</h2><p className="text-sm text-text-muted">Default settings for new exercises</p></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label className="block text-sm font-medium text-text-secondary mb-2">Default Sets</label><Input type="number" defaultValue="3" /></div>
            <div><label className="block text-sm font-medium text-text-secondary mb-2">Default Reps</label><Input defaultValue="8-12" /></div>
            <div><label className="block text-sm font-medium text-text-secondary mb-2">Default Rest (sec)</label><Input type="number" defaultValue="90" /></div>
            <div><label className="block text-sm font-medium text-text-secondary mb-2">Default RPE Target</label><Input type="number" step="0.5" defaultValue="8" /></div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

interface NotificationsState {
  workoutReminders: boolean;
  mealReminders: boolean;
  progressUpdates: boolean;
  weeklyReport: boolean;
  streakAlerts: boolean;
  coachInsights: boolean;
}

function NotificationsSection({ notifications, setNotifications }: { notifications: NotificationsState; setNotifications: React.Dispatch<React.SetStateAction<NotificationsState>> }) {
  const notificationItems = [
    { key: 'workoutReminders', label: 'Workout Reminders', desc: 'Remind me when it is time to train', icon: Dumbbell, color: 'red' },
    { key: 'mealReminders', label: 'Meal Reminders', desc: 'Notifications for scheduled meals', icon: Apple, color: 'green' },
    { key: 'progressUpdates', label: 'Progress Updates', desc: 'Weekly progress summaries', icon: TrendingUp, color: 'blue' },
    { key: 'weeklyReport', label: 'Weekly Report', desc: 'Comprehensive weekly analytics', icon: BarChart2, color: 'purple' },
    { key: 'streakAlerts', label: 'Streak Alerts', desc: 'Notify when streaks are at risk', icon: Flame, color: 'orange' },
    { key: 'coachInsights', label: 'AI Coach Insights', desc: 'Daily personalized recommendations', icon: Bot, color: 'purple' },
  ];

  return (
    <div className="space-y-6">
      <Card variant="default">
        <CardHeader><h2 className="text-xl font-bold text-text-primary">Notifications</h2><p className="text-sm text-text-muted">Choose what notifications you receive</p></CardHeader>
        <CardContent className="space-y-4">
          {notificationItems.map((item) => (
            <div key={item.key} className="flex items-center justify-between p-4 bg-bg-tertiary/50 rounded-xl">
              <div className="flex items-center gap-4">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center bg-[var(--color-accent-${item.color}-bg)]`}><item.icon className={`w-5 h-5 text-[var(--color-accent-${item.color})]`} /></div>
                <div><p className="font-medium text-text-primary">{item.label}</p><p className="text-sm text-text-muted">{item.desc}</p></div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer"><input type="checkbox" defaultChecked={notifications[item.key as keyof NotificationsState]} onChange={(e) => setNotifications({ ...notifications, [item.key]: e.target.checked })} className="sr-only peer" /><div className="w-11 h-6 bg-bg-tertiary peer-focus:ring-4 peer-focus:ring-accent-blue peer-checked:bg-accent-green rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all" /></label>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card variant="default" className="border-accent-orange-border/50 bg-accent-orange-bg/10">
        <CardContent className="p-4"><div className="flex items-start gap-3"><div className="w-8 h-8 rounded-lg bg-accent-orange-bg flex items-center justify-center flex-shrink-0"><Info className="w-4 h-4 text-accent-orange" /></div><div><p className="font-medium text-text-primary">Local notifications only</p><p className="text-sm text-text-muted mt-1">FORGE uses browser/local notifications. No push server, no cloud, no data leaves your device.</p></div></div></CardContent>
      </Card>
    </div>
  );
}

function AppearanceSection({ theme, setTheme, accentColor, setAccentColor, themes, accentColors }: { theme: string; setTheme: (theme: string) => void; accentColor: string; setAccentColor: (color: string) => void; themes: Array<{ key: string; label: string; description: string; icon: React.ComponentType<{ className?: string; size?: number }> }>; accentColors: Array<{ key: string; label: string; color: string }> }) {
  return (
    <div className="space-y-6">
      <Card variant="default">
        <CardHeader><h2 className="text-xl font-bold text-text-primary">Theme</h2><p className="text-sm text-text-muted">Choose your preferred color scheme</p></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            {themes.map((t) => (
              <Button key={t.key} variant={theme === t.key ? 'primary' : 'ghost'} size="lg" className={cn('h-24 flex-col gap-3 p-6', theme === t.key && 'shadow-lg')} onClick={() => setTheme(t.key)} style={theme === t.key ? { boxShadow: '0 4px 20px var(--color-accent-purple)/30' } as React.CSSProperties : undefined}>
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
            {accentColors.map((color: { key: string; color: string }) => (
              <Button key={color.key} variant={accentColor === color.key ? 'primary' : 'ghost'} size="lg" className={cn('h-16 w-16 p-0 rounded-xl', accentColor === color.key && 'ring-2 ring-offset-2 ring-offset-bg-primary')} onClick={() => setAccentColor(color.key)} style={{ backgroundColor: accentColor === color.key ? color.color : 'var(--color-bg-tertiary)', borderColor: accentColor === color.key ? color.color : 'var(--color-border-primary)', boxShadow: accentColor === color.key ? `0 0 0 2px ${color.color}40, 0 4px 20px ${color.color}30` : undefined } as React.CSSProperties}>
                <div className="w-8 h-8 rounded-lg" style={{ backgroundColor: color.color }} />
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card variant="default">
        <CardHeader><h2 className="text-xl font-bold text-text-primary">Density</h2><p className="text-sm text-text-muted">Adjust spacing and information density</p></CardHeader>
        <CardContent>
          <div className="flex gap-4">
            {['Comfortable', 'Compact', 'Spacious'].map((density) => (
              <Button key={density} variant="ghost" className="flex-1 py-4">{density}</Button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function DataSection() {
  const exportItems: Array<{ label: string; desc: string; icon: React.ComponentType<{ className?: string; size?: number }>; color: 'default' | 'green' | 'blue' | 'orange' | 'red' | 'gray' | 'purple'; format: string }> = [
    { label: 'Complete Export (JSON)', desc: 'All data: workouts, nutrition, measurements, photos', icon: Database, color: 'blue', format: 'JSON' },
    { label: 'Workouts Only (CSV)', desc: 'Training sessions with sets, reps, weights', icon: Dumbbell, color: 'red', format: 'CSV' },
    { label: 'Nutrition Only (CSV)', desc: 'Meals, macros, calories, timestamps', icon: Apple, color: 'green', format: 'CSV' },
    { label: 'Measurements (CSV)', desc: 'Body weight, body fat, tape measurements', icon: Scale, color: 'orange', format: 'CSV' },
    { label: 'Progress Photos (ZIP)', desc: 'All photos with metadata', icon: Image, color: 'purple', format: 'ZIP' },
    { label: 'Settings & Preferences', desc: 'Units, theme, notification prefs', icon: Key, color: 'gray', format: 'JSON' },
  ];

  return (
    <div className="space-y-6">
      <Card variant="default">
        <CardHeader><h2 className="text-xl font-bold text-text-primary">Export Data</h2><p className="text-sm text-text-muted">Download all your data in various formats</p></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {exportItems.map((item) => (
              <Button key={item.label} variant="ghost" className="h-28 flex-col items-start gap-2 p-4 text-left">
                <div className="flex items-center justify-between w-full">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center bg-[var(--color-accent-${item.color}-bg)]`}><item.icon className={`w-5 h-5 text-[var(--color-accent-${item.color})]`} /></div>
                    <div><p className="font-medium text-text-primary">{item.label}</p><p className="text-xs text-text-muted">{item.desc}</p></div>
                  </div>
                  <Badge variant={item.color} size="sm">{item.format}</Badge>
                </div>
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card variant="default">
        <CardHeader><h2 className="text-xl font-bold text-text-primary">Import Data</h2><p className="text-sm text-text-muted">Restore data from previous exports</p></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4 p-4 bg-bg-tertiary/50 rounded-xl"><div className="w-12 h-12 rounded-xl bg-accent-green-bg flex items-center justify-center flex-shrink-0"><Upload className="w-6 h-6 text-accent-green" /></div><div className="flex-1"><p className="font-medium text-text-primary">Import from FORGE Export</p><p className="text-sm text-text-muted">Select a JSON export file to restore all data</p></div><Button variant="secondary">Choose File</Button></div>
          <div className="flex items-center gap-4 p-4 bg-bg-tertiary/50 rounded-xl"><div className="w-12 h-12 rounded-xl bg-accent-blue-bg flex items-center justify-center flex-shrink-0"><Upload className="w-6 h-6 text-accent-blue" /></div><div className="flex-1"><p className="font-medium text-text-primary">Import from CSV</p><p className="text-sm text-text-muted">Import workouts, nutrition, or measurements from CSV</p></div><Button variant="secondary">Choose File</Button></div>
          <div className="flex items-center gap-4 p-4 bg-bg-tertiary/50 rounded-xl"><div className="w-12 h-12 rounded-xl bg-accent-orange-bg flex items-center justify-center flex-shrink-0"><Upload className="w-6 h-6 text-accent-orange" /></div><div className="flex-1"><p className="font-medium text-text-primary">Migrate from Other Apps</p><p className="text-sm text-text-muted">Strong, Hevy, MyFitnessPal, Cronometer, Google Fit</p></div><Button variant="secondary">Browse Integrations</Button></div>
        </CardContent>
      </Card>

      <Card variant="default" className="border-accent-red-border/50 bg-accent-red-bg/10">
        <CardHeader><h2 className="text-xl font-bold text-text-primary">Danger Zone</h2></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-bg-tertiary/50 rounded-xl"><div><p className="font-medium text-text-primary">Clear All Workout Data</p><p className="text-sm text-text-muted">Permanently delete all workout history</p></div><Button variant="ghost" className="text-accent-red">Delete</Button></div>
          <div className="flex items-center justify-between p-4 bg-bg-tertiary/50 rounded-xl"><div><p className="font-medium text-text-primary">Clear All Nutrition Data</p><p className="text-sm text-text-muted">Permanently delete all meal history</p></div><Button variant="ghost" className="text-accent-red">Delete</Button></div>
          <div className="flex items-center justify-between p-4 bg-bg-tertiary/50 rounded-xl"><div><p className="font-medium text-text-primary">Reset All Settings</p><p className="text-sm text-text-muted">Restore all preferences to defaults</p></div><Button variant="ghost" className="text-accent-red">Reset</Button></div>
          <div className="flex items-center justify-between p-4 bg-bg-tertiary/50 rounded-xl"><div><p className="font-medium text-accent-red">Delete All Data</p><p className="text-sm text-text-muted">Irreversible: removes everything</p></div><Button variant="danger">Delete Everything</Button></div>
        </CardContent>
      </Card>
    </div>
  );
}

function AdvancedSection() {
  const experimentalFeatures: Array<{ label: string; desc: string; enabled: boolean }> = [
    { label: '3D Body Visualization', desc: 'React Three Fiber body model (Phase 3)', enabled: false },
    { label: 'AI Form Analysis', desc: 'Pose estimation from video (Phase 3)', enabled: false },
    { label: 'Adaptive Periodization', desc: 'Auto-adjust program based on readiness (Phase 3)', enabled: false },
    { label: 'Offline-First PWA', desc: 'Service worker + IndexedDB sync', enabled: false },
    { label: 'Advanced Charts', desc: 'Additional Recharts visualizations', enabled: false },
    { label: 'Keyboard Shortcuts', desc: 'Global hotkeys for quick logging', enabled: true },
  ];

  return (
    <div className="space-y-6">
      <Card variant="default">
        <CardHeader><h2 className="text-xl font-bold text-text-primary">Experimental Features</h2><p className="text-sm text-text-muted">Enable features under development</p></CardHeader>
        <CardContent className="space-y-4">
          {experimentalFeatures.map((feature) => (
            <div key={feature.label} className="flex items-center justify-between p-4 bg-bg-tertiary/50 rounded-xl">
              <div><p className="font-medium text-text-primary">{feature.label}</p><p className="text-sm text-text-muted">{feature.desc}</p></div>
              <label className="relative inline-flex items-center cursor-pointer"><input type="checkbox" defaultChecked={feature.enabled} className="sr-only peer" /><div className="w-11 h-6 bg-bg-tertiary peer-focus:ring-4 peer-focus:ring-accent-blue peer-checked:bg-accent-green rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all" /></label>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card variant="default">
        <CardHeader><h2 className="text-xl font-bold text-text-primary">Developer</h2><p className="text-sm text-text-muted">Debug and development options</p></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-bg-tertiary/50 rounded-xl"><div><p className="font-medium text-text-primary">Debug Mode</p><p className="text-sm text-text-muted">Show debug overlays and console logging</p></div><label className="relative inline-flex items-center cursor-pointer"><input type="checkbox" className="sr-only peer" /><div className="w-11 h-6 bg-bg-tertiary peer-focus:ring-4 peer-focus:ring-accent-blue peer-checked:bg-accent-green rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all" /></label></div>
          <div className="flex items-center justify-between p-4 bg-bg-tertiary/50 rounded-xl"><div><p className="font-medium text-text-primary">Mock Data</p><p className="text-sm text-text-muted">Use seeded demo data instead of database</p></div><label className="relative inline-flex items-center cursor-pointer"><input type="checkbox" defaultChecked className="sr-only peer" /><div className="w-11 h-6 bg-bg-tertiary peer-focus:ring-4 peer-focus:ring-accent-blue peer-checked:bg-accent-green rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all" /></label></div>
          <div className="flex items-center justify-between p-4 bg-bg-tertiary/50 rounded-xl"><div><p className="font-medium text-text-primary">Performance Monitor</p><p className="text-sm text-text-muted">Show render times and memory usage</p></div><label className="relative inline-flex items-center cursor-pointer"><input type="checkbox" className="sr-only peer" /><div className="w-11 h-6 bg-bg-tertiary peer-focus:ring-4 peer-focus:ring-accent-blue peer-checked:bg-accent-green rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all" /></label></div>
        </CardContent>
      </Card>

      <Card variant="default">
        <CardHeader><h2 className="text-xl font-bold text-text-primary">About</h2></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-bg-tertiary/50 rounded-xl">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-accent-purple-bg flex items-center justify-center"><Dumbbell className="w-6 h-6 text-accent-purple" /></div>
              <div><p className="font-bold text-text-primary">FORGE</p><p className="text-sm text-text-muted">Version 1.0.0-beta</p></div>
            </div>
            <Badge variant="purple" size="sm">Phase 2</Badge>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div className="p-4 bg-bg-tertiary/50 rounded-xl"><p className="text-2xl font-bold text-text-primary">SQLite</p><p className="text-xs text-text-muted">Database</p></div>
            <div className="p-4 bg-bg-tertiary/50 rounded-xl"><p className="text-2xl font-bold text-text-primary">Prisma</p><p className="text-xs text-text-muted">ORM</p></div>
            <div className="p-4 bg-bg-tertiary/50 rounded-xl"><p className="text-2xl font-bold text-text-primary">Next.js 15</p><p className="text-xs text-text-muted">Framework</p></div>
            <div className="p-4 bg-bg-tertiary/50 rounded-xl"><p className="text-2xl font-bold text-text-primary">React 19</p><p className="text-xs text-text-muted">UI Library</p></div>
          </div>
          <div className="pt-4 border-t border-border-primary flex flex-wrap gap-4">
            <Button variant="ghost" size="sm"><HelpCircle className="w-4 h-4 mr-1" />Documentation</Button>
            <Button variant="ghost" size="sm"><Info className="w-4 h-4 mr-1" />License (MIT)</Button>
            <Button variant="ghost" size="sm"><Globe className="w-4 h-4 mr-1" />GitHub</Button>
            <Button variant="ghost" size="sm"><Key className="w-4 h-4 mr-1" />Privacy Policy</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

