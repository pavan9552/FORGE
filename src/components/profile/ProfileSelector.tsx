'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useProfiles, type ProfileSummary } from './useProfiles';
import { ProfileFormModal } from './ProfileFormModal';

interface ProfileSelectorProps {
  /** Called after a successful switch/delete-of-active. If omitted, the page reloads once. */
  onProfileSwitch?: (profileId: string) => void;
}

function subtitle(p: ProfileSummary | null) {
  if (!p) return '';
  const workouts = (p._count?.workouts ?? 0) + (p._count?.workoutSessions ?? 0);
  const goal = p.fitnessGoal ? p.fitnessGoal.replace(/_/g, ' ') : null;
  return [goal, `${workouts} workout${workouts === 1 ? '' : 's'}`].filter(Boolean).join(' • ');
}

export function ProfileSelector({ onProfileSwitch }: ProfileSelectorProps) {
  const { profiles, activeProfileId, activeProfile, maxProfiles, loading, error, reload, switchTo, remove } = useProfiles();
  const [open, setOpen] = useState(false);
  const [modal, setModal] = useState<{ mode: 'create' | 'edit'; profile?: ProfileSummary } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<ProfileSummary | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  // Close on outside click / Escape.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const afterActiveChange = (id: string) => {
    // Exactly one reload: the parent's callback if provided, otherwise ours.
    if (onProfileSwitch) onProfileSwitch(id);
    else window.location.reload();
  };

  const handleSwitch = async (id: string) => {
    setActionError(null);
    setBusyId(id);
    try {
      await switchTo(id);
      afterActiveChange(id);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to switch profile');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (p: ProfileSummary) => {
    setActionError(null);
    setBusyId(p.id);
    try {
      const newActive = await remove(p.id);
      setConfirmDelete(null);
      if (p.id === activeProfileId && newActive) afterActiveChange(newActive);
      else await reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to delete profile');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 bg-slate-800/50 rounded-lg border border-slate-700">
        <div className="w-8 h-8 rounded-full bg-slate-700 animate-pulse"></div>
        <div className="w-24 h-4 rounded bg-slate-700 animate-pulse"></div>
      </div>
    );
  }

  if (error && profiles.length === 0) {
    return (
      <div className="px-3 py-2 bg-slate-800/50 rounded-lg border border-red-500/40 text-xs text-red-400">
        Profiles unavailable: {error}{' '}
        <button onClick={reload} className="underline">Retry</button>
      </div>
    );
  }

  const atLimit = profiles.length >= maxProfiles;

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="w-full flex items-center gap-3 px-3 py-2 bg-slate-800/50 rounded-lg border border-slate-700 hover:border-slate-600 transition-colors"
      >
        <span className="text-2xl" role="img" aria-label="profile avatar">
          {activeProfile?.avatar || '💪'}
        </span>
        <div className="flex-1 min-w-0 text-left">
          <p className="font-medium text-white truncate">{activeProfile?.name || 'Profile'}</p>
          <p className="text-xs text-slate-400 truncate capitalize">{subtitle(activeProfile)}</p>
        </div>
        <svg className={`w-5 h-5 text-slate-400 shrink-0 transition-transform ${open ? '' : 'rotate-180'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        // Opens upward: the selector sits at the bottom of the sidebar.
        <div role="menu" className="absolute bottom-full left-0 right-0 mb-2 z-50 bg-slate-900 rounded-lg border border-slate-700 shadow-xl overflow-hidden">
          <div className="max-h-[50vh] overflow-y-auto">
            {profiles.map((profile) => {
              const isActive = profile.id === activeProfileId;
              return (
                <div key={profile.id} className={`flex items-center gap-2 px-3 py-2.5 hover:bg-slate-800/50 transition-colors ${isActive ? 'bg-slate-800/50' : ''}`}>
                  <span className="text-2xl" role="img">{profile.avatar || '💪'}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-white truncate">{profile.name}</p>
                      {isActive && <span className="px-1.5 py-0.5 text-xs bg-emerald-500/20 text-emerald-400 rounded-full">Active</span>}
                    </div>
                    <p className="text-xs text-slate-400 truncate capitalize">{subtitle(profile)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setModal({ mode: 'edit', profile })}
                    className="px-2 py-1 text-xs text-slate-300 hover:text-white hover:bg-slate-700 rounded"
                    aria-label={`Edit ${profile.name}`}
                  >
                    Edit
                  </button>
                  {profiles.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(profile)}
                      className="px-2 py-1 text-xs text-red-400 hover:bg-red-500/10 rounded"
                      aria-label={`Delete ${profile.name}`}
                    >
                      Delete
                    </button>
                  )}
                  {!isActive && (
                    <button
                      type="button"
                      onClick={() => handleSwitch(profile.id)}
                      disabled={busyId !== null}
                      className="px-2.5 py-1 text-xs font-medium text-slate-100 bg-slate-700 hover:bg-slate-600 rounded-lg transition-colors disabled:opacity-50"
                    >
                      {busyId === profile.id ? '…' : 'Switch'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {confirmDelete && (
            <div className="border-t border-slate-700 p-3 bg-red-500/5 text-sm">
              <p className="text-white">
                Delete “{confirmDelete.name}” and ALL its data ({confirmDelete._count.workouts + confirmDelete._count.workoutSessions} workouts, {confirmDelete._count.meals} meals, {confirmDelete._count.measurements} measurements)? This cannot be undone.
              </p>
              <div className="flex gap-2 mt-2">
                <button type="button" onClick={() => setConfirmDelete(null)} className="flex-1 px-3 py-1.5 text-slate-300 bg-slate-800 rounded-lg">Cancel</button>
                <button type="button" onClick={() => handleDelete(confirmDelete)} disabled={busyId !== null} className="flex-1 px-3 py-1.5 text-white bg-red-600 hover:bg-red-500 rounded-lg disabled:opacity-50">
                  {busyId === confirmDelete.id ? 'Deleting…' : 'Delete'}
                </button>
              </div>
            </div>
          )}

          {actionError && <p className="px-3 py-2 text-xs text-red-400 border-t border-slate-700" role="alert">{actionError}</p>}

          <div className="border-t border-slate-700 p-2 space-y-1">
            <button
              type="button"
              onClick={() => setModal({ mode: 'create' })}
              disabled={atLimit}
              className="w-full flex items-center gap-2 px-3 py-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              <span>{atLimit ? `Maximum ${maxProfiles} profiles reached` : 'Create New Profile'}</span>
            </button>
            <Link
              href="/settings/profiles"
              onClick={() => setOpen(false)}
              className="w-full flex items-center gap-2 px-3 py-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
            >
              <span>Manage Profiles</span>
            </Link>
          </div>
        </div>
      )}

      {modal && (
        <ProfileFormModal
          mode={modal.mode}
          profile={modal.profile}
          onClose={() => setModal(null)}
          onSaved={async () => {
            setModal(null);
            await reload();
          }}
        />
      )}
    </div>
  );
}
