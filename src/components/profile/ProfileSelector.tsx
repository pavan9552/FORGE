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
  isActive: boolean;
  sortOrder: number;
  _count: {
    workouts: number;
    meals: number;
    measurements: number;
    workoutSessions: number;
  };
}

interface ProfileSelectorProps {
  activeProfileId?: string;
  onProfileSwitch?: (profileId: string) => void;
}

export function ProfileSelector({ activeProfileId: propActiveProfileId, onProfileSwitch }: ProfileSelectorProps) {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingProfile, setEditingProfile] = useState<Profile | null>(null);
  const router = useRouter();
  const [activeProfileId, setActiveProfileId] = useState<string>(propActiveProfileId || '');

  useEffect(() => {
    fetchProfiles();
  }, []);

  useEffect(() => {
    if (propActiveProfileId) {
      setActiveProfileId(propActiveProfileId);
    }
  }, [propActiveProfileId]);

  const fetchProfiles = async () => {
    try {
      const res = await fetch('/api/profiles');
      const data = await res.json();
      if (data.profiles) {
        setProfiles(data.profiles);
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
        onProfileSwitch?.(profileId);
        router.refresh();
        // Reload page to reflect new profile data
        window.location.reload();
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

  const activeProfile = profiles.find(p => p.id === activeProfileId);

  if (loading) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 bg-slate-800/50 rounded-lg border border-slate-700">
        <div className="w-8 h-8 rounded-full bg-slate-700 animate-pulse"></div>
        <div className="w-24 h-4 rounded bg-slate-700 animate-pulse"></div>
      </div>
    );
  }

  return (
    <div className="relative">
      {/* Current Profile Button */}
      <button
        onClick={() => setShowCreateModal(false)}
        className="w-full flex items-center gap-3 px-3 py-2 bg-slate-800/50 rounded-lg border border-slate-700 hover:border-slate-600 transition-colors"
      >
        <span className="text-2xl" role="img" aria-label="profile avatar">
          {activeProfile?.avatar || '💪'}
        </span>
        <div className="flex-1 min-w-0 text-left">
          <p className="font-medium text-white truncate">{activeProfile?.name || 'Profile'}</p>
          <p className="text-xs text-slate-400">
            {activeProfile?.fitnessGoal?.replace('_', ' ')} • {activeProfile?._count.workouts} workouts
          </p>
        </div>
        <svg className="w-5 h-5 text-slate-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Dropdown Menu */}
      <div className="absolute top-full left-0 right-0 mt-2 z-50 bg-slate-900 rounded-lg border border-slate-700 shadow-xl overflow-hidden">
        {/* Profile List */}
        <div className="max-h-96 overflow-y-auto">
          {profiles.map((profile) => (
            <div
              key={profile.id}
              className={`flex items-center gap-3 px-3 py-2.5 hover:bg-slate-800/50 transition-colors ${
                profile.id === activeProfileId ? 'bg-slate-800/50' : ''
              }`}
            >
              <span className="text-2xl" role="img">{profile.avatar || '💪'}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-medium text-white truncate">{profile.name}</p>
                  {profile.isActive && (
                    <span className="px-1.5 py-0.5 text-xs bg-emerald-500/20 text-emerald-400 rounded-full">
                      Active
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 truncate">
                  {profile.fitnessGoal?.replace('_', ' ')} • {profile._count.workouts} workouts
                </p>
              </div>
              {profile.id !== activeProfileId && (
                <button
                  onClick={() => handleSwitch(profile.id)}
                  className="px-3 py-1.5 text-sm font-medium text-slate-100 bg-slate-700 hover:bg-slate-600 rounded-lg transition-colors"
                >
                  Switch
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="border-t border-slate-700 p-3 space-y-2">
          {/* Create New Profile */}
          <button
            onClick={() => setShowCreateModal(true)}
            className="w-full flex items-center gap-2 px-3 py-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            <span>Create New Profile</span>
            {profiles.length >= 10 && <span className="text-xs text-slate-500">(Max 10)</span>}
          </button>

          {/* Manage Profiles Link */}
          <Link
            href="/settings/profiles"
            className="w-full flex items-center gap-2 px-3 py-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span>Manage Profiles</span>
          </Link>
        </div>
      </div>

      {/* Create Profile Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md bg-slate-900 rounded-xl border border-slate-700 p-6">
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
          <div className="w-full max-w-md bg-slate-900 rounded-xl border border-slate-700 p-6">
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
                      <option value="muscle_gain">Musble Gain</option>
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