'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useProfiles, type ProfileSummary } from '@/components/profile/useProfiles';
import { ProfileFormModal } from '@/components/profile/ProfileFormModal';

export default function ProfilesPage() {
  const { profiles, activeProfileId, maxProfiles, loading, error, reload, switchTo, remove } = useProfiles();
  const [modal, setModal] = useState<{ mode: 'create' | 'edit'; profile?: ProfileSummary } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<ProfileSummary | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const handleSwitch = async (id: string) => {
    setActionError(null);
    setBusyId(id);
    try {
      await switchTo(id);
      // Single full reload so every screen (and the sidebar) picks up the new profile.
      window.location.reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to switch profile');
      setBusyId(null);
    }
  };

  const handleDelete = async (p: ProfileSummary) => {
    setActionError(null);
    setBusyId(p.id);
    try {
      await remove(p.id);
      setConfirmDelete(null);
      if (p.id === activeProfileId) {
        window.location.reload();
        return;
      }
      await reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to delete profile');
    } finally {
      setBusyId(null);
    }
  };

  const atLimit = profiles.length >= maxProfiles;

  return (
    <div className="min-h-screen bg-slate-950 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-4 mb-8">
          <Link href="/settings" className="text-slate-400 hover:text-white transition-colors" aria-label="Back to settings">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-white">Manage Profiles</h1>
            <p className="text-slate-400">Each profile has its own workouts, nutrition, measurements and targets (max {maxProfiles})</p>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-lg text-sm text-red-400">
            Couldn&apos;t load profiles: {error} <button onClick={reload} className="underline ml-2">Retry</button>
          </div>
        )}
        {actionError && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-lg text-sm text-red-400" role="alert">{actionError}</div>
        )}
        {atLimit && (
          <div className="mb-6 p-4 bg-amber-500/10 border border-amber-500/30 rounded-lg">
            <p className="text-amber-400 text-sm">You&apos;ve reached the maximum of {maxProfiles} profiles. Delete a profile to create a new one.</p>
          </div>
        )}

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-slate-900/50 rounded-xl border border-slate-800 p-6 animate-pulse h-32" />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {profiles.map((profile) => {
              const isActive = profile.id === activeProfileId;
              const workouts = profile._count.workouts + profile._count.workoutSessions;
              return (
                <div
                  key={profile.id}
                  className={`bg-slate-900/50 rounded-xl border p-6 transition-all ${isActive ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-slate-800 hover:border-slate-700'}`}
                >
                  <div className="flex items-center gap-3 mb-4">
                    <span className="text-4xl" role="img">{profile.avatar || '💪'}</span>
                    <div className="min-w-0">
                      <h3 className="text-lg font-semibold text-white truncate">{profile.name}</h3>
                      {isActive && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs bg-emerald-500/20 text-emerald-400 rounded-full">
                          <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full"></span>
                          Active Profile
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1 mb-4 text-sm text-slate-300">
                    {profile.fitnessGoal && <p className="capitalize">Goal: {profile.fitnessGoal.replace(/_/g, ' ')}</p>}
                    {profile.fitnessLevel && <p className="capitalize">Level: {profile.fitnessLevel}</p>}
                    <p>
                      {profile.targetCalories != null ? `${profile.targetCalories} kcal` : 'No calorie target'}
                      {' • '}
                      {profile.targetProtein != null ? `${profile.targetProtein}g protein` : 'no protein target'}
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-4 mb-4 p-3 bg-slate-800/50 rounded-lg">
                    <div className="text-center">
                      <p className="text-2xl font-bold text-white">{workouts}</p>
                      <p className="text-xs text-slate-400">Workouts</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-white">{profile._count.meals}</p>
                      <p className="text-xs text-slate-400">Meals</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-white">{profile._count.measurements}</p>
                      <p className="text-xs text-slate-400">Measurements</p>
                    </div>
                  </div>

                  {confirmDelete?.id === profile.id ? (
                    <div className="space-y-2 text-sm">
                      <p className="text-red-300">Delete this profile and ALL its data? This cannot be undone.</p>
                      <div className="flex gap-2">
                        <button onClick={() => setConfirmDelete(null)} className="flex-1 px-3 py-2 text-slate-300 bg-slate-800 border border-slate-700 rounded-lg">Cancel</button>
                        <button onClick={() => handleDelete(profile)} disabled={busyId !== null} className="flex-1 px-3 py-2 text-white bg-red-600 hover:bg-red-500 rounded-lg disabled:opacity-50">
                          {busyId === profile.id ? 'Deleting…' : 'Delete'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      {!isActive && (
                        <button
                          onClick={() => handleSwitch(profile.id)}
                          disabled={busyId !== null}
                          className="flex-1 px-4 py-2 text-sm font-medium text-slate-900 bg-emerald-500 border border-emerald-500 rounded-lg hover:bg-emerald-400 transition-colors disabled:opacity-50"
                        >
                          {busyId === profile.id ? 'Switching…' : 'Switch'}
                        </button>
                      )}
                      <button
                        onClick={() => setModal({ mode: 'edit', profile })}
                        className="flex-1 px-4 py-2 text-sm font-medium text-slate-300 bg-slate-800 border border-slate-700 rounded-lg hover:bg-slate-700 transition-colors"
                      >
                        Edit
                      </button>
                      {profiles.length > 1 && (
                        <button
                          onClick={() => setConfirmDelete(profile)}
                          className="px-4 py-2 text-sm font-medium text-red-400 bg-slate-800 border border-red-500/30 rounded-lg hover:bg-red-500/10 transition-colors"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            <button
              onClick={() => setModal({ mode: 'create' })}
              disabled={atLimit}
              className="bg-slate-900/50 border-2 border-dashed border-slate-700 rounded-xl p-6 flex flex-col items-center justify-center gap-4 min-h-[280px] hover:border-emerald-500/50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg className="w-12 h-12 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              <span className="text-lg font-medium text-slate-300">Create New Profile</span>
              <p className="text-sm text-slate-500 text-center">{profiles.length}/{maxProfiles} profiles used</p>
            </button>
          </div>
        )}
      </div>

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
