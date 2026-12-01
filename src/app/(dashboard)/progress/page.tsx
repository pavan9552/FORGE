'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Dumbbell, Target, Heart, TrendingUp, TrendingDown, Minus, Download, Plus, Pencil, Trash2, X, AlertCircle, Flame, Loader2,
} from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { Card, CardContent, CardHeader } from '@/components/ui';
import { Button } from '@/components/ui';
import { Badge } from '@/components/ui';
import { Input } from '@/components/ui';
import { cn } from '@/lib/utils';
import { toDateKey, parseDateKey } from '@/lib/dates';

// ---------- Types ----------

const FIELDS = [
  { key: 'weight', label: 'Weight', unit: 'kg', icon: Dumbbell, color: 'blue', lowerIsBetter: true },
  { key: 'bodyFat', label: 'Body Fat', unit: '%', icon: Target, color: 'orange', lowerIsBetter: true },
  { key: 'muscleMass', label: 'Muscle Mass', unit: 'kg', icon: Dumbbell, color: 'green', lowerIsBetter: false },
  { key: 'chest', label: 'Chest', unit: 'cm', icon: Heart, color: 'red', lowerIsBetter: null },
  { key: 'waist', label: 'Waist', unit: 'cm', icon: Heart, color: 'red', lowerIsBetter: true },
  { key: 'hips', label: 'Hips', unit: 'cm', icon: Heart, color: 'purple', lowerIsBetter: null },
  { key: 'shoulder', label: 'Shoulders', unit: 'cm', icon: Dumbbell, color: 'blue', lowerIsBetter: null },
  { key: 'neck', label: 'Neck', unit: 'cm', icon: Heart, color: 'purple', lowerIsBetter: null },
  { key: 'bicep', label: 'Bicep', unit: 'cm', icon: Dumbbell, color: 'blue', lowerIsBetter: false },
  { key: 'forearm', label: 'Forearm', unit: 'cm', icon: Dumbbell, color: 'blue', lowerIsBetter: null },
  { key: 'thigh', label: 'Thigh', unit: 'cm', icon: Dumbbell, color: 'green', lowerIsBetter: null },
  { key: 'calf', label: 'Calf', unit: 'cm', icon: Dumbbell, color: 'green', lowerIsBetter: null },
] as const;

type FieldKey = typeof FIELDS[number]['key'];

type Measurement = {
  id: string;
  date: string;
  notes: string | null;
  createdAt: string;
} & Record<FieldKey, number | null>;

interface FatLossDashboard {
  leanMass: number | null;
  fatMass: number | null;
  rollingAvg7: number | null;
  weeklyRate: number | null;
  compositionTrend: string | null;
  bmr: number | null;
  bmrNote: string | null;
  estimatedDailyExpenditure: number | null;
  avgDailyIntake: number | null;
  avgDailyDeficit: number | null;
  nutritionDaysLogged: number;
  weeklySteps: number | null;
  weeklyCardioSessions: number;
  weeklyCardioCalories: number;
  adherenceScore: number | null;
}

type FormState = { date: string; notes: string } & Record<FieldKey, string>;

const emptyForm = (): FormState => ({
  date: toDateKey(),
  notes: '',
  ...(Object.fromEntries(FIELDS.map(f => [f.key, ''])) as Record<FieldKey, string>),
});

// ---------- Helpers ----------

/** Day key of a stored measurement date (stored at local midnight → local day). */
const dayKey = (iso: string) => toDateKey(new Date(iso));
const fmtDay = (iso: string) =>
  (parseDateKey(dayKey(iso)) ?? new Date(iso)).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const fmtNum = (n: number, dp = 1) => (Number.isInteger(n) ? String(n) : n.toFixed(dp));

async function readError(res: Response) {
  try {
    const body = await res.json();
    if (body?.error) return String(body.error);
  } catch { /* ignore */ }
  return `Request failed (${res.status})`;
}

function csvEscape(v: string) {
  return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

// ---------- Components ----------

function TrendChart({ data, field, unit, color }: { data: Measurement[]; field: FieldKey; unit: string; color: string }) {
  const points = data
    .filter(m => m[field] != null)
    .map(m => ({ day: dayKey(m.date), label: fmtDay(m.date), value: m[field] as number }))
    .sort((a, b) => a.day.localeCompare(b.day));

  if (points.length < 2) {
    return (
      <div className="h-64 flex items-center justify-center text-sm text-text-muted">
        Not enough data — log at least two entries to see a trend.
      </div>
    );
  }

  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ top: 10, right: 16, bottom: 0, left: -8 }}>
          <CartesianGrid stroke="var(--color-border-primary)" strokeDasharray="4 4" vertical={false} />
          <XAxis
            dataKey="day"
            tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }}
            tickFormatter={(d: string) => (parseDateKey(d) ?? new Date()).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            stroke="var(--color-border-primary)"
          />
          <YAxis
            domain={['dataMin - 1', 'dataMax + 1']}
            tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }}
            tickFormatter={(v: number) => fmtNum(v)}
            stroke="var(--color-border-primary)"
            width={48}
          />
          <Tooltip
            contentStyle={{ background: 'var(--color-bg-secondary)', border: '1px solid var(--color-border-primary)', borderRadius: 8 }}
            labelFormatter={(d) => (parseDateKey(String(d)) ?? new Date()).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            formatter={(v) => [`${fmtNum(Number(v))} ${unit}`, '']}
          />
          <Line type="monotone" dataKey="value" stroke={`var(--color-accent-${color})`} strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function MeasurementModal({
  initial, editingId, onClose, onSaved,
}: {
  initial: FormState;
  editingId: string | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<FormState>(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const payload: Record<string, unknown> = { date: form.date, notes: form.notes.trim() || null };
    let hasValue = false;
    for (const f of FIELDS) {
      const raw = form[f.key].trim();
      if (raw === '') {
        if (editingId) payload[f.key] = null; // clear on edit
        continue;
      }
      const n = Number(raw);
      if (!Number.isFinite(n) || n <= 0) {
        setError(`${f.label} must be a positive number`);
        return;
      }
      payload[f.key] = n;
      hasValue = true;
    }
    if (!hasValue) {
      setError('Enter at least one measurement');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(editingId ? `/api/measurements/${editingId}` : '/api/measurements', {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        setError(await readError(res));
        return;
      }
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-bg-secondary border border-border-primary p-6"
        onClick={e => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-text-primary">{editingId ? 'Edit Measurement' : 'Log Measurement'}</h2>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close"><X className="w-5 h-5" /></Button>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <Input
            label="Date"
            type="date"
            value={form.date}
            max={toDateKey()}
            onChange={e => setForm({ ...form, date: e.target.value })}
            required
          />
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {FIELDS.map(f => (
              <Input
                key={f.key}
                id={`m-${f.key}`}
                label={`${f.label} (${f.unit})`}
                type="number"
                inputMode="decimal"
                step="0.1"
                min="0"
                value={form[f.key]}
                onChange={e => setForm({ ...form, [f.key]: e.target.value })}
              />
            ))}
          </div>
          <Input label="Notes" value={form.notes} maxLength={1000} onChange={e => setForm({ ...form, notes: e.target.value })} />
          {error && (
            <div className="flex items-center gap-2 text-sm text-accent-red">
              <AlertCircle className="w-4 h-4" /> {error}
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
              {editingId ? 'Save Changes' : 'Save Entry'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ---------- Page ----------

export default function ProgressPage() {
  const [measurements, setMeasurements] = useState<Measurement[]>([]); // newest first
  const [fatloss, setFatloss] = useState<FatLossDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fatlossError, setFatlossError] = useState<string | null>(null);
  const [modal, setModal] = useState<{ form: FormState; id: string | null } | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    setFatlossError(null);
    try {
      const [mRes, fRes] = await Promise.all([fetch('/api/measurements'), fetch('/api/fatloss')]);
      if (!mRes.ok) throw new Error(await readError(mRes));
      setMeasurements(await mRes.json());
      if (fRes.ok) setFatloss(await fRes.json());
      else setFatlossError(await readError(fRes));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load measurements');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Fields that have at least one value logged.
  const usedFields = useMemo(
    () => FIELDS.filter(f => measurements.some(m => m[f.key] != null)),
    [measurements]
  );

  // Latest value per field and change vs the previous value of that field.
  const summary = useMemo(() => usedFields.map(f => {
    const values = measurements.filter(m => m[f.key] != null); // newest first
    const current = values[0][f.key] as number;
    const previous = values.length > 1 ? (values[1][f.key] as number) : null;
    const first = values[values.length - 1][f.key] as number;
    return {
      ...f,
      current,
      currentDate: values[0].date,
      change: previous !== null ? Math.round((current - previous) * 10) / 10 : null,
      totalChange: values.length > 1 ? Math.round((current - first) * 10) / 10 : null,
    };
  }), [usedFields, measurements]);

  const openNew = () => setModal({ form: emptyForm(), id: null });
  const openEdit = (m: Measurement) => setModal({
    id: m.id,
    form: {
      date: dayKey(m.date),
      notes: m.notes ?? '',
      ...(Object.fromEntries(FIELDS.map(f => [f.key, m[f.key] != null ? String(m[f.key]) : ''])) as Record<FieldKey, string>),
    },
  });

  const remove = async (m: Measurement) => {
    if (!window.confirm(`Delete the measurement from ${fmtDay(m.date)}? This cannot be undone.`)) return;
    setDeletingId(m.id);
    setError(null);
    try {
      const res = await fetch(`/api/measurements/${m.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(await readError(res));
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete');
    } finally {
      setDeletingId(null);
    }
  };

  const exportCsv = () => {
    const cols = usedFields;
    const header = ['date', ...cols.map(f => `${f.key} (${f.unit})`), 'notes'];
    const rows = [...measurements].reverse().map(m => [
      dayKey(m.date),
      ...cols.map(f => (m[f.key] != null ? String(m[f.key]) : '')),
      m.notes ?? '',
    ]);
    const csv = [header, ...rows].map(r => r.map(csvEscape).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `measurements-${toDateKey()}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const weightSummary = summary.find(s => s.key === 'weight');
  const bodyFatSummary = summary.find(s => s.key === 'bodyFat');

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h1 className="text-3xl md:text-4xl font-bold text-text-primary">Progress</h1>
          <p className="mt-1 text-text-secondary">Track your body transformation over time</p>
        </div>
        <Button variant="secondary" size="lg" onClick={openNew}>
          <Plus className="w-5 h-5" />
          <span>Log Measurement</span>
        </Button>
      </motion.div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-accent-red/40 bg-accent-red/10 p-3 text-sm text-accent-red">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span className="flex-1">{error}</span>
          <Button variant="ghost" size="sm" onClick={() => { setLoading(true); load(); }}>Retry</Button>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-24 text-text-muted">
          <Loader2 className="w-6 h-6 animate-spin mr-2" /> Loading measurements…
        </div>
      ) : measurements.length === 0 && !error ? (
        <Card variant="default">
          <CardContent className="py-16 text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-accent-blue-bg flex items-center justify-center">
              <Dumbbell className="w-8 h-8 text-accent-blue" />
            </div>
            <h3 className="text-lg font-semibold text-text-primary mb-2">No measurements yet</h3>
            <p className="text-text-muted mb-6">Log your weight and body measurements to start tracking progress.</p>
            <Button onClick={openNew}><Plus className="w-4 h-4 mr-1" /> Log your first measurement</Button>
          </CardContent>
        </Card>
      ) : measurements.length > 0 && (
        <>
          {/* Key Metrics */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-6 [&>*]:min-w-0">
            {summary.map((metric, index) => {
              const good = metric.change === null || metric.change === 0 || metric.lowerIsBetter === null
                ? null
                : (metric.change < 0) === metric.lowerIsBetter;
              const Icon = metric.icon;
              return (
                <motion.div key={metric.key} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.05 * index }}>
                  <Card variant="hover">
                    <CardContent className="p-3.5 sm:p-5">
                      <div className="flex min-w-0 items-center gap-2">
                        <div className="hidden h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl min-[380px]:flex" style={{ backgroundColor: `var(--color-accent-${metric.color}-bg)` }}>
                          <Icon className="w-5 h-5" style={{ color: `var(--color-accent-${metric.color})` }} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-text-muted uppercase tracking-wider truncate">{metric.label}</p>
                          <div className="flex flex-wrap items-baseline gap-x-1">
                            <p className="text-[22px] font-semibold tabular-nums text-text-primary">{fmtNum(metric.current)}</p>
                            <span className="text-sm text-text-muted">{metric.unit}</span>
                          </div>
                        </div>
                      </div>
                      <div className="mt-3 flex items-center gap-2 text-sm">
                        {metric.change === null ? (
                          <span className="text-text-muted text-xs">First entry · {fmtDay(metric.currentDate)}</span>
                        ) : (
                          <span
                            className={cn(
                              'font-medium flex items-center gap-1',
                              good === null ? 'text-text-secondary' : good ? 'text-accent-green' : 'text-accent-red'
                            )}
                            title="Change vs previous entry"
                          >
                            {metric.change > 0 ? <TrendingUp className="w-3.5 h-3.5" /> : metric.change < 0 ? <TrendingDown className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
                            {metric.change > 0 ? '+' : ''}{fmtNum(metric.change)}{metric.unit}
                            <span className="text-xs text-text-muted font-normal">vs prev</span>
                          </span>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card variant="default">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-accent-blue-bg flex items-center justify-center">
                      <Dumbbell className="w-5 h-5 text-accent-blue" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-text-primary">Weight Trend</h3>
                      <p className="text-sm text-text-muted">
                        {weightSummary
                          ? `${fmtNum(weightSummary.current)} kg${weightSummary.totalChange !== null ? ` • ${weightSummary.totalChange > 0 ? '+' : ''}${fmtNum(weightSummary.totalChange)} kg overall` : ''}`
                          : 'No weight logged'}
                      </p>
                    </div>
                  </div>
                  {fatloss?.weeklyRate != null && (
                    <Badge variant={fatloss.weeklyRate < 0 ? 'green' : fatloss.weeklyRate > 0 ? 'orange' : 'gray'} size="sm" dot>
                      {fatloss.weeklyRate > 0 ? '+' : ''}{fatloss.weeklyRate} kg/wk
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <TrendChart data={measurements} field="weight" unit="kg" color="blue" />
              </CardContent>
            </Card>

            <Card variant="default">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-accent-orange-bg flex items-center justify-center">
                    <Target className="w-5 h-5 text-accent-orange" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-text-primary">Body Fat %</h3>
                    <p className="text-sm text-text-muted">
                      {bodyFatSummary
                        ? `${fmtNum(bodyFatSummary.current)}%${bodyFatSummary.totalChange !== null ? ` • ${bodyFatSummary.totalChange > 0 ? '+' : ''}${fmtNum(bodyFatSummary.totalChange)}% overall` : ''}`
                        : 'No body fat logged'}
                    </p>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <TrendChart data={measurements} field="bodyFat" unit="%" color="orange" />
              </CardContent>
            </Card>
          </div>

          {/* Body composition & energy balance (last 7 days) */}
          <Card variant="default">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-accent-red-bg flex items-center justify-center">
                  <Flame className="w-5 h-5 text-accent-red" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-text-primary">Body Composition & Energy Balance</h3>
                  <p className="text-sm text-text-muted">Estimates from your logged data, last 7 days</p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {fatlossError ? (
                <div className="flex items-center gap-2 text-sm text-accent-red"><AlertCircle className="w-4 h-4" /> {fatlossError}</div>
              ) : !fatloss ? (
                <p className="text-sm text-text-muted">Not enough data</p>
              ) : (
                <>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {[
                      { label: 'Lean mass', value: fatloss.leanMass != null ? `${fatloss.leanMass} kg` : null },
                      { label: 'Fat mass', value: fatloss.fatMass != null ? `${fatloss.fatMass} kg` : null },
                      { label: '7-entry avg weight', value: fatloss.rollingAvg7 != null ? `${fatloss.rollingAvg7} kg` : null },
                      { label: 'BMR (est.)', value: fatloss.bmr != null ? `${fatloss.bmr.toLocaleString()} kcal` : null },
                      { label: 'Daily expenditure (est.)', value: fatloss.estimatedDailyExpenditure != null ? `${fatloss.estimatedDailyExpenditure.toLocaleString()} kcal` : null },
                      { label: 'Avg daily intake', value: fatloss.avgDailyIntake != null ? `${fatloss.avgDailyIntake.toLocaleString()} kcal` : null },
                      {
                        label: 'Avg daily balance',
                        value: fatloss.avgDailyDeficit != null
                          ? `${fatloss.avgDailyDeficit >= 0 ? '−' : '+'}${Math.abs(fatloss.avgDailyDeficit).toLocaleString()} kcal`
                          : null,
                      },
                      { label: 'Adherence to targets', value: fatloss.adherenceScore != null ? `${fatloss.adherenceScore}/100` : null },
                    ].map(item => (
                      <div key={item.label} className="rounded-xl bg-bg-tertiary p-4">
                        <p className="text-xs text-text-muted uppercase tracking-wider">{item.label}</p>
                        <p className={cn('mt-1 font-bold', item.value ? 'text-lg text-text-primary' : 'text-sm text-text-muted')}>
                          {item.value ?? 'Not enough data'}
                        </p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 space-y-1 text-xs text-text-muted">
                    {fatloss.bmrNote && <p>BMR: {fatloss.bmrNote}.</p>}
                    {fatloss.avgDailyIntake == null && (
                      <p>Intake needs at least 3 days of logged meals in the last 7 days ({fatloss.nutritionDaysLogged} logged).</p>
                    )}
                    <p>Expenditure = BMR × 1.2 + steps + logged cardio; strength training is not included.</p>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Measurement History */}
          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-[20px] font-semibold text-text-primary">Measurement History</h2>
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="ghost" size="sm" onClick={exportCsv}>
                  <Download className="w-4 h-4 mr-1" />
                  Export CSV
                </Button>
                <Button variant="secondary" size="sm" onClick={openNew}>
                  <Plus className="w-4 h-4 mr-1" />
                  Add Entry
                </Button>
              </div>
            </div>
            <Card variant="default">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border-primary text-left text-sm font-medium text-text-secondary">
                      <th className="p-4">Date</th>
                      {usedFields.map(f => <th key={f.key} className="p-4 whitespace-nowrap">{f.label} ({f.unit})</th>)}
                      <th className="p-4">Notes</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {measurements.map(entry => (
                      <tr key={entry.id} className="border-b border-border-primary/50 hover:bg-bg-tertiary/50 transition-colors">
                        <td className="p-4 font-medium text-text-primary whitespace-nowrap">{fmtDay(entry.date)}</td>
                        {usedFields.map(f => (
                          <td key={f.key} className="p-4 text-text-secondary">{entry[f.key] != null ? fmtNum(entry[f.key] as number) : '—'}</td>
                        ))}
                        <td className="p-4 text-text-muted text-sm max-w-[200px] truncate" title={entry.notes ?? ''}>{entry.notes || ''}</td>
                        <td className="p-4">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon" onClick={() => openEdit(entry)} aria-label="Edit entry">
                              <Pencil className="w-4 h-4" />
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => remove(entry)} disabled={deletingId === entry.id} aria-label="Delete entry">
                              {deletingId === entry.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4 text-accent-red" />}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        </>
      )}

      {modal && (
        <MeasurementModal
          initial={modal.form}
          editingId={modal.id}
          onClose={() => setModal(null)}
          onSaved={() => { setModal(null); load(); }}
        />
      )}
    </div>
  );
}
