'use client';

import { useEffect, useState } from 'react';
import { LogOut } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Shown only when owner login is enabled on this server. */
export function SignOutButton({ compact = false, className }: { compact?: boolean; className?: string }) {
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch('/api/auth/status', { cache: 'no-store' })
      .then((r) => r.json())
      .then((s: { mode: string }) => setEnabled(s.mode === 'enabled'))
      .catch(() => setEnabled(false));
  }, []);

  if (!enabled) return null;

  const signOut = async () => {
    setBusy(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      // Deliberate full page load (not router.push): drops every cached page
      // and in-memory state so no private data lingers after signing out.
      window.location.href = '/login';
    }
  };

  return (
    <button
      type="button"
      onClick={signOut}
      disabled={busy}
      title={compact ? 'Sign out' : undefined}
      aria-label="Sign out"
      className={cn(
        'flex h-9 items-center gap-3 rounded-lg text-[14px] font-medium text-text-secondary transition-colors hover:bg-white/[0.04] hover:text-text-primary disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-green/50',
        compact ? 'w-10 justify-center' : 'w-full px-2.5',
        className,
      )}
    >
      <LogOut className="h-[18px] w-[18px] shrink-0 text-text-muted" aria-hidden />
      {!compact && 'Sign out'}
    </button>
  );
}
