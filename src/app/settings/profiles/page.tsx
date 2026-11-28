'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface Profile {
  id: string;
  name: string;
  avatar?: string | null;
  age?: number | null;
  height?: number | null;
  weight?: number | null;
  fitnessGoal?: string | null;
  fitnessLevel?: string | null;
  activityLevel?: string | null;
  targetCalories?: number | null;
  targetProtein?: number | null;
  targetCarbs?: number | null;
  targetFat?: number | null;
  targetFiber?: number | null;
  targetSteps?: number | null;
  targetWater?: number | null;
  targetSleep?: number | null;
  isActive: boolean;
  sortOrder: number;
  _count: {
    workouts: number;
    meals: number;
    measurements: number;
    workoutSessions: number;
  };
}

export default function ProfilesPage() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [activeProfileId, setActiveProfileId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingProfile, setEditingProfile] = useState<Profile | null>(null);
  const router = useRouter();

  useEffect(() => {
    fetchProfiles();
  }, []);

  const fetchProfiles = async () => {
    try {
      const res = await fetch('/api/profiles');
      const data = await res.json();
      if (data.profiles) {
        setProfiles(data.profiles);
        setActiveProfileId(data.activeProfileId);
      }
    } catch (error) {
      console.error('Failed to fetch profiles:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSwitch = async (profileId: string) => {
    try {
      const res = await fetch(`/api/profiles/${profileId}/switch`, { method: 'POST' });
      const data = await res.json();
      if (data.profile) {
        setActiveProfileId(profileId);
        router.refresh();
        fetchProfiles();
      }
    } catch (error) {
      console.error('Failed to switch profile:', error);
    }
  };

  const handleCreate = async (formData: FormData) => {
    try {
      const data = {
        name: formData.get('name') as string,
        avatar: (formData.get('avatar') as string) || '💪',
        age: formData.get('age') ? parseInt(formData.get('age') as string) : undefined,
        height: formData.get('height') ? parseFloat(formData.get('height') as string) : undefined,
        weight: formData.get('weight') ? parseFloat(formData.get('weight') as string) : undefined,
        fitnessGoal: formData.get('fitnessGoal') as string || undefined,
        fitnessLevel: formData.get('fitnessLevel') as string || undefined,
        activityLevel: formData.get('activityLevel') as string || 'moderate',
        targetCalories: formData.get('targetCalories') ? parseInt(formData.get('targetCalories') as string) : undefined,
        targetProtein: formData.get('targetProtein') ? parseFloat(formData.get('targetProtein') as string) : undefined,
        targetCarbs: formData.get('targetCarbs') ? parseFloat(formData.get('targetCarbs') as string) : undefined,
        targetFat: formData.get('targetFat') ? parseFloat(formData.get('targetFat') as string) : undefined,
        targetFiber: formData.get('targetFiber') ? parseFloat(formData.get('targetFiber') as string) : undefined,
        targetSteps: formData.get('targetSteps') ? parseInt(formData.get('targetSteps') as string) : undefined,
        targetWater: formData.get('targetWater') ? parseFloat(formData.get('targetWater') as string) : undefined,
        targetSleep: formData.get('targetSleep') ? parseFloat(formData.get('targetSleep') as string) : undefined,
      };

      const res = await fetch('/api/profiles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (res.ok) {
        setShowCreateModal(false);
        fetchProfiles();
      }
    } catch (error) {
      console.error('Failed to create profile:', error);
    }
  };

  const handleUpdate = async (profileId: string, formData: FormData) => {
    try {
      const data = {
        name: formData.get('name') as string,
        avatar: formData.get('avatar') as string || undefined,
        age: formData.get('age') ? parseInt(formData.get('age') as string) : undefined,
        height: formData.get('height') ? parseFloat(formData.get('height') as string) : undefined,
        weight: formData.get('weight') ? parseFloat(formData.get('weight') as string) : undefined,
        fitnessGoal: formData.get('fitnessGoal') as string || undefined,
        fitnessLevel: formData.get('fitnessLevel') as string || undefined,
        activityLevel: formData.get('activityLevel') as string || undefined,
        targetCalories: formData.get('targetCalories') ? parseInt(formData.get('targetCalories') as string) : undefined,
        targetProtein: formData.get('targetProtein') ? parseFloat(formData.get('targetProtein') as string) : undefined,
        targetCarbs: formData.get('targetCarbs') ? parseFloat(formData.get('targetCarbs') as string) : undefined,
        targetFat: formData.get('targetFat') ? parseFloat(formData.get('targetFat') as string) : undefined,
        targetFiber: formData.get('targetFiber') ? parseFloat(formData.get('targetFiber') as string) : undefined,
        targetSteps: formData.get('targetSteps') ? parseInt(formData.get('targetSteps') as string) : undefined,
        targetWater: formData.get('targetWater') ? parseFloat(formData.get('targetWater') as string) : undefined,
        targetSleep: formData.get('targetSleep') ? parseFloat(formData.get('targetSleep') as string) : undefined,
      };

      const res = await fetch(`/api/profiles/${profileId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (res.ok) {
        setEditingProfile(null);
        fetchProfiles();
      }
    } catch (error) {
      console.error('Failed to update profile:', error);
    }
  };

  const handleDelete = async (profileId: string) => {
    if (!confirm('Are you sure you want to delete this profile? All data will be permanently lost.')) {
      return;
    }

    try {
      const res = await fetch(`/api/profiles/${profileId}`, { method: 'DELETE' });
      if (res.ok) {
        fetchProfiles();
      }
    } catch (error) {
      console.error('Failed to delete profile:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 py-12 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-4 mb-8">
            <Link href="/settings" className="text-slate-400 hover:text-white transition-colors">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </Link>
            <h1 className="text-3xl font-bold text-white">Manage Profiles</h1>
          </div>
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-slate-900/50 rounded-xl border border-slate-800 p-6 animate-pulse">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-slate-800"></div>
                  <div className="flex-1">
                    <div className="h-4 w-48 bg-slate-800 rounded mb-2"></div>
                    <div className="h-3 w-64 bg-slate-800 rounded"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-4 mb-8">
          <Link href="/settings" className="text-slate-400 hover:text-white transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-white">Manage Profiles</h1>
            <p className="text-slate-400">Create and manage multiple fitness profiles (max 10)</p>
          </div>
        </div>

        {/* Profile Limit Warning */}
        {profiles.length >= 10 && (
          <div className="mb-6 p-4 bg-amber-500/10 border border-amber-500/30 rounded-lg">
            <p className="text-amber-400 text-sm">
              ⚠️ You've reached the maximum of 10 profiles. Delete a profile to create a new one.
            </p>
          </div>
        )}

        {/* Profiles Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {profiles.map((profile) => (
            <div
              key={profile.id}
              className={`bg-slate-900/50 rounded-xl border p-6 transition-all ${
                profile.id === activeProfileId
                  ? 'border-emerald-500/50 bg-emerald-500/5'
                  : 'border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <span className="text-4xl" role="img">{profile.avatar || '💪'}</span>
                  <div>
                    <h3 className="text-lg font-semibold text-white">{profile.name}</h3>
                    {profile.id === activeProfileId && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs bg-emerald-500/20 text-emerald-400 rounded-full">
                        <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse"></span>
                        Active Profile
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-3 mb-4">
                {profile.fitnessGoal && (
                  <div className="flex items-center gap-2 text-sm text-slate-300">
                    <svg className="w-4 h-4 text-slate-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                    </svg>
                    <span className="capitalize">{profile.fitnessGoal.replace('_', ' ')}</span>
                  </div>
                )}
                {profile.fitnessLevel && (
                  <div className="flex items-center gap-2 text-sm text-slate-300">
                    <svg className="w-4 h-4 text-slate-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                    <span className="capitalize">{profile.fitnessLevel}</span>
                  </div>
                )}
                <div className="flex items-center gap-2 text-sm text-slate-300">
                  <svg className="w-4 h-4 text-slate-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>{profile.targetCalories || 2500} kcal • {profile.targetProtein || 180}g protein</span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 mb-4 p-3 bg-slate-800/50 rounded-lg">
                <div className="text-center">
                  <p className="text-2xl font-bold text-white">{profile._count.workouts}</p>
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

              <div className="flex gap-2">
                {profile.id !== activeProfileId && (
                  <button
                    onClick={() => handleSwitch(profile.id)}
                    className="flex-1 px-4 py-2 text-sm font-medium text-slate-900 bg-emerald-500 border border-emerald-500 rounded-lg hover:bg-emerald-400 transition-colors"
                  >
                    Switch
                  </button>
                )}
                <button
                  onClick={() => setEditingProfile(profile)}
                  className="flex-1 px-4 py-2 text-sm font-medium text-slate-300 bg-slate-800 border border-slate-700 rounded-lg hover:bg-slate-700 transition-colors"
                >
                  Edit
                </button>
                {profiles.length > 1 && profile.id !== activeProfileId && (
                  <button
                    onClick={() => handleDelete(profile.id)}
                    className="px-4 py-2 text-sm font-medium text-red-400 bg-slate-800 border border-red-500/30 rounded-lg hover:bg-red-500/10 transition-colors"
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          ))}

          {/* Add Profile Card */}
          <button
            onClick={() => setShowCreateModal(true)}
            disabled={profiles.length >= 10}
            className="bg-slate-900/50 border-2 border-dashed border-slate-700 rounded-xl p-6 flex flex-col items-center justify-center gap-4 min-h-[280px] hover:border-emerald-500/50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <svg className="w-12 h-12 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            <span className="text-lg font-medium text-slate-300">Create New Profile</span>
            <p className="text-sm text-slate-500 text-center">
              {profiles.length}/10 profiles used
            </p>
          </button>
        </div>
      </div>

      {/* Create Profile Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md bg-slate-900 rounded-xl border border-slate-700 p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-semibold text-white mb-6">Create New Profile</h2>
            <form onSubmit={(e) => { e.preventDefault(); handleCreate(new FormData(e.currentTarget)); }}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Name *</label>
                  <input
                    name="name"
                    type="text"
                    required
                    placeholder="e.g., Main, Cutting, Bulking"
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Avatar</label>
                  <input
                    name="avatar"
                    type="text"
                    placeholder="💪"
                    maxLength={2}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Age</label>
                    <input name="age" type="number" min="13" max="100" className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Height (cm)</label>
                    <input name="height" type="number" step="0.1" className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Weight (kg)</label>
                    <input name="weight" type="number" step="0.1" className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Fitness Goal</label>
                    <select name="fitnessGoal" className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500">
                      <option value="">Select goal</option>
                      <option value="muscle_gain">Muscle Gain</option>
                      <option value="fat_loss">Fat Loss</option>
                      <option value="maintenance">Maintenance</option>
                      <option value="strength">Strength</option>
                      <option value="endurance">Endurance</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Fitness Level</label>
                  <select name="fitnessLevel" className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500">
                    <option value="">Select level</option>
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Activity Level</label>
                  <select name="activityLevel" className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500">
                    <option value="sedentary">Sedentary</option>
                    <option value="light">Light</option>
                    <option value="moderate" selected>Moderate</option>
                    <option value="very_active">Very Active</option>
                    <option value="extra_active">Extra Active</option>
                  </select>
                </div>
                <div className="pt-4 border-t border-slate-700">
                  <p className="text-xs text-slate-400 mb-3">Nutrition Targets (Optional - will auto-calculate if left empty)</p>
                  <div className="grid grid-cols-3 gap-2">
                    <input name="targetCalories" type="number" placeholder="Calories" className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500" />
                    <input name="targetProtein" type="number" step="0.1" placeholder="Protein (g)" className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500" />
                    <input name="targetCarbs" type="number" step="0.1" placeholder="Carbs (g)" className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500" />
                    <input name="targetFat" type="number" step="0.1" placeholder="Fat (g)" className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500" />
                    <input name="targetFiber" type="number" step="0.1" placeholder="Fiber (g)" className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500" />
                    <input name="targetSteps" type="number" placeholder="Steps" className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500" />
                    <input name="targetWater" type="number" step="0.1" placeholder="Water (L)" className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500" />
                    <input name="targetSleep" type="number" step="0.1" placeholder="Sleep (h)" className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500" />
                  </div>
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 px-4 py-2 text-slate-300 bg-slate-800 border border-slate-700 rounded-lg hover:bg-slate-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={profiles.length >= 10}
                  className="flex-1 px-4 py-2 text-slate-900 bg-emerald-500 border border-emerald-500 rounded-lg hover:bg-emerald-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {profiles.length >= 10 ? 'Max Profiles (10)' : 'Create Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Profile Modal */}
      {editingProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md bg-slate-900 rounded-xl border border-slate-700 p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-semibold text-white mb-6">Edit Profile</h2>
            <form onSubmit={(e) => { e.preventDefault(); handleUpdate(editingProfile.id, new FormData(e.currentTarget)); }}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Name *</label>
                  <input
                    name="name"
                    type="text"
                    required
                    defaultValue={editingProfile.name}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Avatar</label>
                  <input
                    name="avatar"
                    type="text"
                    defaultValue={editingProfile.avatar || ''}
                    maxLength={2}
                    className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Age</label>
                    <input name="age" type="number" min="13" max="100" defaultValue={editingProfile.age || ''} className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Height (cm)</label>
                    <input name="height" type="number" step="0.1" defaultValue={editingProfile.height || ''} className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Weight (kg)</label>
                    <input name="weight" type="number" step="0.1" defaultValue={editingProfile.weight || ''} className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Fitness Goal</label>
                    <select name="fitnessGoal" defaultValue={editingProfile.fitnessGoal || ''} className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500">
                      <option value="">Select goal</option>
                      <option value="muscle_gain">Muscle Gain</option>
                      <option value="fat_loss">Fat Loss</option>
                      <option value="maintenance">Maintenance</option>
                      <option value="strength">Strength</option>
                      <option value="endurance">Endurance</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Fitness Level</label>
                  <select name="fitnessLevel" defaultValue={editingProfile.fitnessLevel || ''} className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500">
                    <option value="">Select level</option>
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Activity Level</label>
                  <select name="activityLevel" defaultValue={editingProfile.activityLevel || ''} className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500">
                    <option value="sedentary">Sedentary</option>
                    <option value="light">Light</option>
                    <option value="moderate">Moderate</option>
                    <option value="very_active">Very Active</option>
                    <option value="extra_active">Extra Active</option>
                  </select>
                </div>
                <div className="pt-4 border-t border-slate-700">
                  <p className="text-xs text-slate-400 mb-3">Nutrition Targets</p>
                  <div className="grid grid-cols-3 gap-2">
                    <input name="targetCalories" type="number" defaultValue={editingProfile.targetCalories || ''} placeholder="Calories" className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500" />
                    <input name="targetProtein" type="number" step="0.1" defaultValue={editingProfile.targetProtein || ''} placeholder="Protein (g)" className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500" />
                    <input name="targetCarbs" type="number" step="0.1" defaultValue={editingProfile.targetCarbs || ''} placeholder="Carbs (g)" className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500" />
                    <input name="targetFat" type="number" step="0.1" defaultValue={editingProfile.targetFat || ''} placeholder="Fat (g)" className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500" />
                    <input name="targetFiber" type="number" step="0.1" defaultValue={editingProfile.targetFiber || ''} placeholder="Fiber (g)" className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500" />
                    <input name="targetSteps" type="number" defaultValue={editingProfile.targetSteps || ''} placeholder="Steps" className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500" />
                    <input name="targetWater" type="number" step="0.1" defaultValue={editingProfile.targetWater || ''} placeholder="Water (L)" className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500" />
                    <input name="targetSleep" type="number" step="0.1" defaultValue={editingProfile.targetSleep || ''} placeholder="Sleep (h)" className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500" />
                  </div>
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setEditingProfile(null)}
                  className="flex-1 px-4 py-2 text-slate-300 bg-slate-800 border border-slate-700 rounded-lg hover:bg-slate-700 transition-colors"
                >
                  Cancel
                </button>
                <button type="submit" className="flex-1 px-4 py-2 text-slate-900 bg-emerald-500 border border-emerald-500 rounded-lg hover:bg-emerald-400 transition-colors">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}