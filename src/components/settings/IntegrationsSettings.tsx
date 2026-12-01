'use client';

import { useCallback, useEffect, useState } from 'react';
import { Copy, Heart, KeyRound, Loader2, Trash2 } from 'lucide-react';

interface Status {
  connected: boolean;
  createdAt?: string;
  lastUsedAt?: string | null;
  lastPayload?: Record<string, unknown> | null;
}

/** Settings → Integrations: Apple Health via an Apple Shortcut (no direct HealthKit access). */
export function IntegrationsSettings() {
  const [status, setStatus] = useState<Status | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [origin, setOrigin] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/integrations/apple-health/token', { cache: 'no-store' });
      if (!res.ok) throw new Error(`Failed to load (${res.status})`);
      setStatus(await res.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load');
    }
  }, []);

  useEffect(() => {
    setOrigin(window.location.origin);
    load();
  }, [load]);

  const act = async (method: 'POST' | 'DELETE') => {
    if (method === 'DELETE' && !window.confirm('Revoke the Apple Health token? Your Shortcut will stop working until you set a new token.')) return;
    if (method === 'POST' && status?.connected && !window.confirm('Create a new token? The current one stops working immediately.')) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/integrations/apple-health/token', { method });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
      setToken(method === 'POST' ? data.token : null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Request failed');
    } finally {
      setBusy(false);
    }
  };

  const copy = async (label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      setError('Clipboard is not available — select and copy the text manually.');
    }
  };

  const endpoint = `${origin}/api/integrations/apple-health`;

  return (
    <div className="flex flex-col gap-4" data-testid="integrations-settings">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-red-bg text-accent-red">
          <Heart className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="text-[15px] font-medium text-text-primary">Apple Health (via Shortcuts)</p>
          <p className="mt-0.5 text-[13px] leading-5 text-text-secondary">
            Web apps can’t read HealthKit directly. Instead, an iPhone Shortcut reads your steps, weight, sleep and water from Health and sends them
            to FORGE with a private token. Status:{' '}
            {status === null ? 'checking…' : status.connected ? (
              <span className="text-accent-green">
                token active{status.lastUsedAt ? ` · last sync ${new Date(status.lastUsedAt).toLocaleString()}` : ' · never used'}
              </span>
            ) : (
              <span>not connected</span>
            )}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => act('POST')}
          disabled={busy}
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-white px-3 text-sm font-medium text-black transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
          {status?.connected ? 'Create new token' : 'Create token'}
        </button>
        {status?.connected && (
          <button
            type="button"
            onClick={() => act('DELETE')}
            disabled={busy}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-border-secondary px-3 text-sm text-text-secondary transition-colors hover:border-accent-red-border hover:text-accent-red disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" /> Revoke
          </button>
        )}
      </div>

      {token && (
        <div className="space-y-2 rounded-xl border border-accent-green-border bg-accent-green-bg p-3">
          <p className="text-[13px] text-text-primary">Copy this token now — it won’t be shown again.</p>
          <div className="flex items-center gap-2">
            <code className="min-w-0 flex-1 break-all rounded-md bg-black/30 px-2 py-1.5 text-xs text-text-primary">{token}</code>
            <button type="button" onClick={() => copy('token', token)} className="inline-flex h-8 shrink-0 items-center gap-1 rounded-md bg-white/10 px-2 text-xs text-white hover:bg-white/15">
              <Copy className="h-3.5 w-3.5" /> {copied === 'token' ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>
      )}

      <details className="rounded-xl border border-border-primary p-3 text-[13px] leading-6 text-text-secondary">
        <summary className="cursor-pointer text-[14px] font-medium text-text-primary">Set up the Shortcut</summary>
        <ol className="mt-2 list-decimal space-y-1.5 pl-5">
          <li>Your phone must reach this computer: open FORGE on the phone using this computer’s network address (not “localhost”).</li>
          <li>
            Windows blocks incoming connections on networks marked <em>Public</em>. Only on your own home network: set it to <em>Private</em> and allow
            Node.js through Windows Firewall for private networks. FORGE’s other pages have no login, so never open it on public Wi-Fi.
          </li>
          <li>In the Shortcuts app create a shortcut with <em>Find Health Samples</em> actions for Steps (today, sum), Weight (latest), Sleep Analysis and Water.</li>
          <li>
            Add <em>Get Contents of URL</em>: method <strong>POST</strong>, URL{' '}
            <code className="break-all rounded bg-white/10 px-1">{endpoint}</code>{' '}
            <button type="button" onClick={() => copy('url', endpoint)} className="text-accent-green hover:underline">
              {copied === 'url' ? 'copied' : 'copy'}
            </button>
          </li>
          <li>
            Header <code className="rounded bg-white/10 px-1">Authorization</code> = <code className="rounded bg-white/10 px-1">Bearer YOUR_TOKEN</code>; request body JSON with
            any of <code className="rounded bg-white/10 px-1">steps</code>, <code className="rounded bg-white/10 px-1">weightKg</code>,{' '}
            <code className="rounded bg-white/10 px-1">sleepHours</code>, <code className="rounded bg-white/10 px-1">waterLiters</code> and optional{' '}
            <code className="rounded bg-white/10 px-1">date</code> (yyyy-mm-dd).
          </li>
          <li>Optionally run it daily with a Personal Automation (e.g. every evening).</li>
        </ol>
        <p className="mt-2 text-text-muted">Steps, sleep and water replace that day’s value; weight adds a new measurement.</p>
      </details>

      {error && <p className="text-sm text-accent-red" role="alert">{error}</p>}
    </div>
  );
}
