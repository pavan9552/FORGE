'use client';

import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, CircleAlert, Loader2, RefreshCw, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AIStatus {
  enabled: boolean;
  baseUrl: string;
  reachable: boolean;
  version: string | null;
  models: { name: string; sizeBytes: number | null; parameterSize: string | null }[];
  selectedModel: string | null;
  selectedModelInstalled: boolean;
  activeModel: string | null;
  error: string | null;
  checkedAt: string;
  serverless?: boolean;
}

type TestResult = { ok: true; model: string; reply: string; latencyMs: number } | { ok: false; error: string; latencyMs: number };

const gb = (b: number | null) => (b ? `${(b / 1e9).toFixed(1)} GB` : '');

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <span className="shrink-0 text-sm text-white/55">{label}</span>
      <span className="min-w-0 text-right text-sm text-white">{children}</span>
    </div>
  );
}

/** Settings → Local AI. Shows the REAL state of the local Ollama runtime. */
export function LocalAISettings() {
  const [status, setStatus] = useState<AIStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [test, setTest] = useState<TestResult | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/status', { cache: 'no-store' });
      if (!res.ok) throw new Error(`Status check failed (${res.status})`);
      setStatus(await res.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Status check failed');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const save = async (patch: { enabled?: boolean; model?: string | null }) => {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/config', {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Save failed (${res.status})`);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const runTest = async () => {
    setTesting(true);
    setTest(null);
    try {
      const res = await fetch('/api/ai/test', { method: 'POST' });
      setTest(await res.json());
    } catch (e) {
      setTest({ ok: false, error: e instanceof Error ? e.message : 'Request failed', latencyMs: 0 });
    } finally {
      setTesting(false);
    }
  };

  const ready = !!status && status.enabled && status.reachable && !!status.activeModel;

  return (
    <div id="local-ai" className="flex flex-col gap-5" data-testid="local-ai-settings">
      <div
        className={cn(
          'flex items-start gap-3 rounded-xl border p-3',
          ready ? 'border-accent-green/30 bg-accent-green/[0.06]' : 'border-amber-400/25 bg-amber-400/[0.06]',
        )}
      >
        {loading ? (
          <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-white/50" />
        ) : ready ? (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent-green" />
        ) : (
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
        )}
        <div className="min-w-0 text-sm">
          <p className="font-medium text-white">
            {loading ? 'Checking local AI…' : ready ? `Local AI is ready (${status!.activeModel})` : 'Local AI is not available'}
          </p>
          <p className="mt-0.5 text-white/55">
            {ready
              ? 'Open-ended questions are answered by your local model. Logging and data questions still use FORGE’s deterministic engine.'
              : status?.error ?? error ?? 'The assistant runs in rules mode: logging, your-data questions and built-in coaching answers still work.'}
          </p>
        </div>
      </div>

      {status && (
        <div className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] px-3">
          <Row label="Runtime">Ollama</Row>
          <Row label="Address">
            <code className="text-xs text-white/80">{status.baseUrl}</code>
          </Row>
          <Row label="Status">
            <span className={status.reachable ? 'text-accent-green' : 'text-amber-400'}>
              {status.reachable ? `Running${status.version ? ` (v${status.version})` : ''}` : 'Not reachable'}
            </span>
          </Row>
          <Row label="Installed models">{status.reachable ? status.models.length : '—'}</Row>
          <Row label="Use local AI">
            <button
              type="button"
              role="switch"
              aria-checked={status.enabled}
              disabled={saving}
              onClick={() => save({ enabled: !status.enabled })}
              className={cn(
                'relative inline-flex h-6 w-10 items-center rounded-full transition-colors disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-green/50',
                status.enabled ? 'bg-accent-green' : 'bg-white/15',
              )}
            >
              <span className={cn('inline-block h-5 w-5 rounded-full bg-white shadow transition-transform', status.enabled ? 'translate-x-[18px]' : 'translate-x-0.5')} />
            </button>
          </Row>
          {status.reachable && status.models.length > 0 && (
            <Row label="Model">
              <select
                value={status.selectedModelInstalled ? status.selectedModel ?? '' : ''}
                disabled={saving}
                onChange={(e) => save({ model: e.target.value || null })}
                className="h-8 max-w-[14rem] rounded-lg border border-white/[0.1] bg-white/[0.04] px-2 text-sm text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-green/50"
              >
                <option value="" className="bg-[#121317]">
                  Automatic ({status.models[0]?.name})
                </option>
                {status.models.map((m) => (
                  <option key={m.name} value={m.name} className="bg-[#121317]">
                    {m.name} {m.parameterSize ? `· ${m.parameterSize}` : ''} {gb(m.sizeBytes)}
                  </option>
                ))}
              </select>
            </Row>
          )}
          {status.selectedModel && !status.selectedModelInstalled && status.reachable && (
            <Row label="Selected model">
              <span className="text-amber-400">{status.selectedModel} is not installed</span>
            </Row>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={refresh}
          disabled={loading}
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/[0.12] px-3 text-sm text-white/85 transition-colors hover:bg-white/[0.06] disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
        >
          <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} /> Refresh
        </button>
        <button
          type="button"
          onClick={runTest}
          disabled={testing || !status?.reachable || !status?.activeModel}
          title={!status?.reachable ? 'Start Ollama first' : undefined}
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-white px-3 text-sm font-medium text-black transition-opacity hover:opacity-90 disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
        >
          {testing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />} Test connection
        </button>
      </div>

      {test && (
        <p className={cn('text-sm', test.ok ? 'text-accent-green' : 'text-red-400')} role="status">
          {test.ok ? `✓ ${test.model} replied “${test.reply}” in ${(test.latencyMs / 1000).toFixed(1)} s.` : `✗ ${test.error}`}
        </p>
      )}

      {status?.serverless && !status.reachable && (
        <p className="rounded-xl border border-white/[0.08] p-3 text-sm text-white/70">
          FORGE is running on Vercel, which can’t run a local AI model. Logging, your-data questions and built-in coaching answers work as normal.
          To use local AI, self-host FORGE with Docker (see DEPLOYMENT.md).
        </p>
      )}

      {!status?.serverless && (!status?.reachable || (status && status.models.length === 0)) && (
        <div className="space-y-3 rounded-xl border border-white/[0.08] p-3 text-sm text-white/70">
          <p className="font-medium text-white">Set up local AI (optional)</p>
          <ol className="list-decimal space-y-1.5 pl-5">
            <li>
              Install Ollama from <span className="text-white">ollama.com/download</span> and start it.
            </li>
            <li>
              Download a model in a terminal, e.g. <code className="rounded bg-white/10 px-1">ollama pull llama3.2:3b</code> (≈2 GB) or{' '}
              <code className="rounded bg-white/10 px-1">ollama pull qwen2.5:7b</code> (≈4.7 GB).
            </li>
            <li>Press Refresh, then Test connection.</li>
          </ol>
          <p className="font-medium text-white">Troubleshooting</p>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>“Connection refused”: Ollama isn’t running — open the Ollama app or run <code className="rounded bg-white/10 px-1">ollama serve</code>.</li>
            <li>“No models installed”: run <code className="rounded bg-white/10 px-1">ollama list</code>; pull a model if it’s empty.</li>
            <li>Slow first reply: the model loads into memory on first use; later replies are faster.</li>
          </ul>
          <p className="text-white/45">FORGE never downloads models automatically. Nothing leaves your computer: Ollama runs locally.</p>
        </div>
      )}
    </div>
  );
}
