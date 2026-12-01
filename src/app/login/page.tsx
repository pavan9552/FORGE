'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Dumbbell, Loader2, Lock } from 'lucide-react';

function safeNext(raw: string | null): string {
  // Only same-site relative paths — never redirect to another origin.
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/\\')) return '/dashboard';
  return raw;
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get('next'));
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'enabled' | 'disabled-dev' | 'locked' | null>(null);

  useEffect(() => {
    fetch('/api/auth/status', { cache: 'no-store' })
      .then((r) => r.json())
      .then((s: { mode: typeof mode; signedIn: boolean }) => {
        if (s.signedIn) router.replace(next);
        else setMode(s.mode);
      })
      .catch(() => setError('Could not reach the server.'));
  }, [next, router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || `Sign-in failed (${res.status})`);
      router.replace(next);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed');
      setPassword('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="w-full max-w-sm">
      <div className="mb-8 flex flex-col items-center gap-3 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-green text-text-inverse">
          <Dumbbell className="h-6 w-6" />
        </span>
        <h1 className="text-[28px] font-semibold tracking-tight text-text-primary">FORGE</h1>
        <p className="text-[14px] text-text-secondary">Sign in to your training data.</p>
      </div>

      {mode === 'locked' ? (
        <div className="rounded-2xl border border-accent-orange-border bg-accent-orange-bg p-4 text-[14px] leading-6 text-text-primary" role="alert">
          <p className="font-medium">Login isn’t configured on this server.</p>
          <p className="mt-1 text-text-secondary">
            Set <code className="rounded bg-white/10 px-1">FORGE_PASSWORD_HASH</code> and{' '}
            <code className="rounded bg-white/10 px-1">FORGE_SESSION_SECRET</code>, then restart. FORGE stays locked until then. See DEPLOYMENT.md.
          </p>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-3 rounded-2xl border border-border-primary bg-bg-card p-5">
          <label htmlFor="password" className="block text-[13px] font-medium text-text-secondary">
            Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={!!error}
              aria-describedby={error ? 'login-error' : undefined}
              className="h-11 w-full rounded-lg border border-border-primary bg-bg-tertiary pl-9 pr-3 text-[15px] text-text-primary placeholder-text-muted focus:border-accent-green focus:outline-none focus:ring-2 focus:ring-accent-green/20"
            />
          </div>
          {error && (
            <p id="login-error" className="text-[13px] text-accent-red" role="alert">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={busy || !password || mode === null}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-accent-green text-[15px] font-medium text-text-inverse transition-opacity hover:opacity-90 disabled:opacity-45"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} Sign in
          </button>
        </form>
      )}
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-bg-primary px-4 py-10">
      <Suspense fallback={<Loader2 className="h-5 w-5 animate-spin text-text-muted" />}>
        <LoginForm />
      </Suspense>
    </main>
  );
}
