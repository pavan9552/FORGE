'use client';

import { useState, useCallback, useMemo } from 'react';
import { Exercise3DViewer } from '@/components/exercise/Exercise3DViewer';
import { getAllExerciseAnimations, ExerciseAnimation } from '@/lib/animations/exerciseAnimations';
import { Search, Download, Video, X } from 'lucide-react';
import { cn } from '@/lib/utils';

const MuscleIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7z" />
  </svg>
);

const CameraIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h1m4 0h1m-6 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const EquipmentIcon = () => (
  <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

const TimerIcon = () => (
  <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

function FeatureCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4 min-w-0 flex flex-col">
      <div className="text-emerald-400 mb-2 flex-shrink-0">{icon}</div>
      <h4 className="font-semibold text-white text-sm truncate">{title}</h4>
      <p className="text-xs text-slate-400 mt-1">{description}</p>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="w-full bg-slate-900/50 border border-slate-800 rounded-2xl p-8 sm:p-12 text-center">
      <div className="w-20 h-20 rounded-2xl bg-emerald-500/10 flex items-center justify-center mx-auto mb-6">
        <Video className="w-10 h-10 text-emerald-400" />
      </div>
      <h2 className="text-2xl font-bold text-white mb-2">Select an Exercise</h2>
      <p className="text-slate-400 max-w-lg mx-auto text-balance">
        Choose an exercise from the sidebar to generate a 3D animated video demonstration
        with procedural skeletal animation, muscle highlighting, and multiple camera angles.
      </p>
      <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl mx-auto text-left">
        <FeatureCard
          icon={<Video className="w-6 h-6" />}
          title="Procedural Animation"
          description="Skeletal keyframe animation for each exercise"
        />
        <FeatureCard
          icon={<MuscleIcon />}
          title="Muscle Highlighting"
          description="Toggle primary/secondary muscle visualization"
        />
        <FeatureCard
          icon={<CameraIcon />}
          title="Camera Controls"
          description="Multiple preset angles + free orbit"
        />
      </div>
    </div>
  );
}

function ExerciseDetails({ exercise }: { exercise: ExerciseAnimation }) {
  return (
    <div className="space-y-6">
      {/* Exercise Details */}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Video className="w-5 h-5 text-emerald-400" />
            Primary Muscles
          </h3>
          <div className="flex flex-wrap gap-2">
            {exercise.primaryMuscles.map((muscle, i) => (
              <span
                key={i}
                className="px-3 py-1.5 rounded-lg bg-accent-green/20 text-accent-green text-sm font-medium"
              >
                {muscle}
              </span>
            ))}
          </div>
        </div>

        <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Video className="w-5 h-5 text-amber-400" />
            Secondary Muscles
          </h3>
          <div className="flex flex-wrap gap-2">
            {exercise.secondaryMuscles.map((muscle, i) => (
              <span
                key={i}
                className="px-3 py-1.5 rounded-lg bg-amber-500/20 text-amber-400 text-sm font-medium"
              >
                {muscle}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Equipment & Duration */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 text-center">
          <div className="w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center mx-auto mb-3">
            <EquipmentIcon />
          </div>
          <p className="text-2xl font-bold text-white">{exercise.equipment || 'Bodyweight'}</p>
          <p className="text-sm text-slate-400 mt-1">Equipment</p>
        </div>

        <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 text-center">
          <div className="w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center mx-auto mb-3">
            <TimerIcon />
          </div>
          <p className="text-2xl font-bold text-white">{exercise.duration}s</p>
          <p className="text-sm text-slate-400 mt-1">Per Rep</p>
        </div>

        <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 text-center">
          <div className="w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center mx-auto mb-3">
            <Video className="w-6 h-6 text-slate-400" />
          </div>
          <p className="text-2xl font-bold text-white">WebM</p>
          <p className="text-sm text-slate-400 mt-1">Export Format</p>
        </div>
      </div>
    </div>
  );
}

function VideoPreview({
  videoUrl,
  generatedVideo,
  exercise,
  onDownload,
  onClose
}: {
  videoUrl: string;
  generatedVideo: Blob | null;
  exercise: ExerciseAnimation;
  onDownload: () => void;
  onClose: () => void;
}) {
  return (
    <div className="bg-slate-900/50 border border-slate-800 rounded-2xl overflow-hidden">
      <div className="relative aspect-video bg-black">
        <video
          src={videoUrl}
          controls
          autoPlay
          loop
          muted
          className="w-full h-full"
        />
        <div className="absolute top-4 right-4 flex gap-2">
          <button
            onClick={onDownload}
            className="p-2 rounded-lg bg-slate-900/80 text-white hover:bg-slate-700 backdrop-blur-sm transition-colors"
            title="Download Video"
          >
            <Download className="w-5 h-5" />
          </button>
          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-900/80 text-white hover:bg-slate-700 backdrop-blur-sm transition-colors"
            title="Close Preview"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>
      <div className="p-4 border-t border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-3 text-sm text-slate-300">
          <Video className="w-5 h-5 text-emerald-400" />
          <span>Generated: {exercise.name}</span>
          <span className="text-slate-600">•</span>
          <span className="font-mono">{Math.round((generatedVideo?.size || 0) / 1024)} KB</span>
        </div>
        <button
          onClick={onClose}
          className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-white transition-colors"
        >
          Generate Another
        </button>
      </div>
    </div>
  );
}

function ExerciseViewerContent({
  exercise,
  onVideoGenerated
}: {
  exercise: ExerciseAnimation;
  onVideoGenerated: (blob: Blob) => void;
}) {
  return (
    <div className="space-y-6">
      {/* 3D Viewer */}
      <div className="bg-slate-900/50 border border-slate-800 rounded-2xl overflow-hidden">
        <Exercise3DViewer
          exerciseName={exercise.id}
          onVideoGenerated={onVideoGenerated}
        />
      </div>

      <ExerciseDetails exercise={exercise} />
    </div>
  );
}

export default function ExerciseVideoPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedExercise, setSelectedExercise] = useState<ExerciseAnimation | null>(null);
  const [generatedVideo, setGeneratedVideo] = useState<Blob | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);

  // Get all animations and categories
  const allAnimations = useCallback(() => getAllExerciseAnimations(), []);
  const categories = useMemo(() => {
    const cats = new Set(allAnimations().map(a => a.category));
    return ['All', ...Array.from(cats)].sort();
  }, [allAnimations]);

  // Filter exercises
  const filteredExercises = useMemo(() => {
    let exercises = allAnimations();

    if (selectedCategory !== 'All') {
      exercises = exercises.filter(a => a.category === selectedCategory);
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      exercises = exercises.filter(a =>
        a.name.toLowerCase().includes(query) ||
        a.id.toLowerCase().includes(query) ||
        a.primaryMuscles.some(m => m.toLowerCase().includes(query)) ||
        a.secondaryMuscles.some(m => m.toLowerCase().includes(query))
      );
    }

    return exercises;
  }, [allAnimations, selectedCategory, searchQuery]);

  // Handle video generation
  const handleVideoGenerated = useCallback((blob: Blob) => {
    setGeneratedVideo(blob);
    const url = URL.createObjectURL(blob);
    setVideoUrl(url);
  }, []);

  const handleDownloadVideo = useCallback(() => {
    if (videoUrl && selectedExercise) {
      const a = document.createElement('a');
      a.href = videoUrl;
      a.download = `${selectedExercise.id}-${Date.now()}.webm`;
      a.click();
    }
  }, [videoUrl, selectedExercise]);

  const handleCloseVideo = useCallback(() => {
    if (videoUrl) {
      URL.revokeObjectURL(videoUrl);
    }
    setGeneratedVideo(null);
    setVideoUrl(null);
  }, [videoUrl]);

  const handleSelectExercise = useCallback((exercise: ExerciseAnimation) => {
    setSelectedExercise(exercise);
    setGeneratedVideo(null);
    if (videoUrl) {
      URL.revokeObjectURL(videoUrl);
      setVideoUrl(null);
    }
  }, [videoUrl]);

  return (
    <div className="min-h-screen bg-bg-primary">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-950/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center">
                <Video className="w-6 h-6 text-emerald-400" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">Exercise Video Generator</h1>
                <p className="text-sm text-slate-400">Create 3D animated exercise demonstrations with muscle highlighting</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid gap-8 grid-cols-1 lg:grid-cols-4">
          {/* Sidebar - Exercise List */}
          <aside className="lg:col-span-1">
            <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-4 sticky top-24 h-fit max-h-[calc(100vh-8rem)] overflow-y-auto">
              {/* Search */}
              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type="text"
                  placeholder="Search exercises..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-accent-green focus:border-transparent"
                />
              </div>

              {/* Category Filter */}
              <div className="mb-4">
                <label className="block text-xs font-medium text-slate-400 mb-2 uppercase tracking-wider">Category</label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-accent-green focus:border-transparent appearance-none cursor-pointer"
                >
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              {/* Exercise List */}
              <div className="space-y-2">
                {filteredExercises.length === 0 ? (
                  <div className="text-center py-8 text-slate-500">
                    <p>No exercises found</p>
                    <p className="text-sm mt-1">Try adjusting your search or category filter</p>
                  </div>
                ) : (
                  filteredExercises.map((exercise) => (
                    <button
                      key={exercise.id}
                      onClick={() => handleSelectExercise(exercise)}
                      className={cn(
                        'w-full text-left p-3 rounded-xl transition-all',
                        selectedExercise?.id === exercise.id
                          ? 'bg-accent-green-bg border border-accent-green-border'
                          : 'hover:bg-slate-800/50'
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-accent-green/20 flex items-center justify-center shrink-0">
                          <Video className="w-5 h-5 text-accent-green" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-white truncate">{exercise.name}</p>
                          <p className="text-xs text-slate-400 capitalize">{exercise.category}</p>
                        </div>
                        {selectedExercise?.id === exercise.id && (
                          <svg className="w-5 h-5 text-accent-green" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M20 6L9 17l-5-5" />
                          </svg>
                        )}
                      </div>

                      <div className="mt-2 flex flex-wrap gap-1">
                        {exercise.primaryMuscles.slice(0, 3).map((muscle, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 text-xs rounded-full bg-accent-green/20 text-accent-green"
                          >
                            {muscle}
                          </span>
                        ))}
                        {exercise.primaryMuscles.length > 3 && (
                          <span className="px-2 py-0.5 text-xs rounded-full bg-slate-700 text-slate-400">
                            +{exercise.primaryMuscles.length - 3}
                          </span>
                        )}
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          </aside>

          {/* Main Content - 3D Viewer */}
          <div className="lg:col-span-3 w-full">
            {selectedExercise ? (
              <>
                {(generatedVideo || videoUrl) && (
                  <VideoPreview
                    videoUrl={videoUrl!}
                    generatedVideo={generatedVideo}
                    exercise={selectedExercise}
                    onDownload={handleDownloadVideo}
                    onClose={handleCloseVideo}
                  />
                )}
                <ExerciseViewerContent
                  exercise={selectedExercise}
                  onVideoGenerated={handleVideoGenerated}
                />
              </>
            ) : (
              <EmptyState />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}