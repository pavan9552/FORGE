'use client';

import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Image, Plus, Calendar, Search, Filter, ChevronDown, ChevronUp, RotateCcw, Trash2, Download, Eye, Grid, Layout, TrendingUp, Camera, Upload, X, RefreshCw, Save } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui';
import { Button } from '@/components/ui';
import { Badge } from '@/components/ui';
import { Input } from '@/components/ui';
import { cn, formatDate } from '@/lib/utils';

interface ProgressPhoto {
  id: string;
  type: string;
  date: string;
  label: string;
  notes: string;
  tags: string | string[];
  url: string;
  thumbnailUrl?: string;
}

const photoTypes = ['All', 'Front', 'Side', 'Back', 'Progress', 'Custom'];

const typeColors: Record<string, string> = {
  front: 'blue',
  side: 'green',
  back: 'orange',
  progress: 'purple',
  custom: 'red',
};

const typeIcons: Record<string, React.ReactNode> = {
  front: <Layout className="w-5 h-5" />,
  side: <Layout className="w-5 h-5" />,
  back: <Layout className="w-5 h-5" />,
  progress: <TrendingUp className="w-5 h-5" />,
  custom: <Image className="w-5 h-5" />,
};

const typeLabels: Record<string, string> = {
  front: 'Front',
  side: 'Side',
  back: 'Back',
  progress: 'Progress',
  custom: 'Custom',
};

function PhotoCard({ photo, index, onDelete, onView }: { photo: ProgressPhoto; index: number; onDelete: (id: string) => void; onView: (photo: ProgressPhoto) => void }) {
  const gradientColors = {
    front: 'from-accent-blue-bg/30 to-accent-blue-bg/10',
    side: 'from-accent-green-bg/30 to-accent-green-bg/10',
    back: 'from-accent-orange-bg/30 to-accent-orange-bg/10',
    progress: 'from-accent-purple-bg/30 to-accent-purple-bg/10',
    custom: 'from-accent-red-bg/30 to-accent-red-bg/10',
  };

  return (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.3, delay: 0.2 + index * 0.03 }}>
      <Card variant="hover" className="p-0 overflow-hidden group">
        <div className="aspect-square relative bg-gradient-to-br" style={{ background: `var(--color-${gradientColors[photo.type as keyof typeof gradientColors] || 'accent-blue-bg'})` }}>
          {photo.thumbnailUrl ? (
            <img
              src={photo.thumbnailUrl}
              alt={photo.label}
              className="absolute inset-0 w-full h-full object-cover opacity-80"
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-4">
              <div className="w-16 h-16 rounded-xl bg-bg-primary/50 flex items-center justify-center mb-3">{typeIcons[photo.type as keyof typeof typeIcons]}</div>
              <span className="text-xs font-medium text-text-muted uppercase tracking-wider">{photo.type}</span>
            </div>
          )}
          <div className="absolute top-3 right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button variant="ghost" size="sm" className="bg-bg-primary/80 backdrop-blur-sm" onClick={() => onView(photo)}><Eye className="w-4 h-4" /></Button>
            <Button variant="ghost" size="sm" className="bg-bg-primary/80 backdrop-blur-sm" onClick={() => window.open(photo.url, '_blank')}>
              <Download className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" className="bg-bg-primary/80 backdrop-blur-sm text-accent-red" onClick={() => onDelete(photo.id)}>
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
          <div className="absolute bottom-3 left-3 bg-bg-primary/90 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-medium text-text-secondary">{formatDate(photo.date)}</div>
          <div className="absolute top-3 left-3 bg-bg-primary/80 backdrop-blur-sm px-2 py-1 rounded-full text-xs font-medium text-text-secondary capitalize">{typeLabels[photo.type] || photo.type}</div>
        </div>
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-text-primary">{photo.label}</h3>
              {photo.notes && <p className="mt-1 text-sm text-text-secondary">{photo.notes}</p>}
              <div className="mt-2 flex flex-wrap gap-1">
            {(typeof photo.tags === 'string' ? photo.tags.split(',').map(t => t.trim()) : photo.tags).map((tag: string) => (
              <Badge key={tag} variant="gray" size="xs">{tag}</Badge>
            ))}
          </div>
            </div>
            <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: `var(--color-accent-${typeColors[photo.type]}-bg)` }}>{typeIcons[photo.type]}</div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function PhotoModal({ photo, onClose }: { photo: ProgressPhoto | null; onClose: () => void }) {
  if (!photo) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative max-w-4xl w-full max-h-[90vh] bg-bg-primary rounded-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="absolute top-3 right-3 z-10">
          <Button variant="ghost" size="icon" className="bg-bg-primary/80 backdrop-blur-sm" onClick={onClose}>
            <X className="w-5 h-5" />
          </Button>
        </div>
        <div className="aspect-square relative">
          <img src={photo.url} alt={photo.label} className="w-full h-full object-contain" />
        </div>
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-xl font-bold text-text-primary">{photo.label}</h3>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant={typeColors[photo.type] as any} size="sm">{typeLabels[photo.type] || photo.type}</Badge>
                <span className="text-text-muted">{formatDate(photo.date)}</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => window.open(photo.url, '_blank')}>
                <Download className="w-4 h-4 mr-1" />
                Download
              </Button>
            </div>
          </div>
          {photo.notes && <p className="text-text-secondary mb-4">{photo.notes}</p>}
          <div className="flex flex-wrap gap-1">
            {(typeof photo.tags === 'string' ? photo.tags.split(',').map(t => t.trim()) : photo.tags).map((tag: string) => (
              <Badge key={tag} variant="gray" size="sm">{tag}</Badge>
            ))}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

function UploadModal({ isOpen, onClose, onUpload }: { isOpen: boolean; onClose: () => void; onUpload: (files: FileList, type: string, label: string, notes: string, tags: string) => void }) {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [photoType, setPhotoType] = useState('front');
  const [label, setLabel] = useState('');
  const [notes, setNotes] = useState('');
  const [tags, setTags] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      // Reset form
      setSelectedFiles([]);
      setPreviewUrls([]);
      setPhotoType('front');
      setLabel('');
      setNotes('');
      setTags('');
      setShowCamera(false);
      setCapturedImage(null);
    } else {
      // Clean up camera stream
      if (cameraStreamRef.current) {
        cameraStreamRef.current.getTracks().forEach(track => track.stop());
        cameraStreamRef.current = null;
      }
      // Revoke preview URLs
      previewUrls.forEach(url => URL.revokeObjectURL(url));
    }
  }, [isOpen]);

  const handleFileSelect = (files: FileList) => {
    const newFiles = Array.from(files);
    const validFiles = newFiles.filter(f => f.type.startsWith('image/'));
    const allFiles = [...selectedFiles, ...validFiles].slice(0, 10);
    setSelectedFiles(allFiles);
    setPreviewUrls(prev => [...prev, ...validFiles.map(f => URL.createObjectURL(f))].slice(0, 10));
  };

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
    setPreviewUrls(prev => {
      const url = prev[index];
      if (url) URL.revokeObjectURL(url);
      return prev.filter((_, i) => i !== index);
    });
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false
      });
      cameraStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setShowCamera(true);
    } catch (error) {
      console.error('Camera access denied:', error);
      alert('Camera access denied. Please enable camera permissions in your browser settings.');
    }
  };

  const stopCamera = () => {
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach(track => track.stop());
      cameraStreamRef.current = null;
    }
    setShowCamera(false);
  };

  const capturePhoto = () => {
    if (!videoRef.current) return;

    const canvas = document.createElement('canvas');
    const video = videoRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
      setCapturedImage(dataUrl);

      // Convert to file
      fetch(dataUrl)
        .then(res => res.blob())
        .then(blob => {
          const file = new File([blob], `camera-${Date.now()}.jpg`, { type: 'image/jpeg' });
          handleFileSelect({ length: 1, item: () => file, [0]: file } as any);
        });
    }
    stopCamera();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedFiles.length === 0 && !capturedImage) return;

    setIsUploading(true);
    try {
      await onUpload(
        { length: selectedFiles.length, item: (i: number) => selectedFiles[i], [Symbol.iterator]: () => selectedFiles[Symbol.iterator]() } as any,
        photoType,
        label || `Progress Photo - ${formatDate(new Date().toISOString())}`,
        notes,
        tags
      );
      onClose();
    } catch (error) {
      console.error('Upload failed:', error);
      alert('Failed to upload photos. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative w-full max-w-2xl max-h-[90vh] bg-bg-primary rounded-xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-4 border-b border-border-secondary">
          <h2 className="text-xl font-bold text-text-primary">Add Progress Photos</h2>
          <Button variant="ghost" size="icon" onClick={onClose}><X className="w-5 h-5" /></Button>
        </div>

        <div className="p-4 overflow-y-auto flex-1">
          {/* Photo Type Selection */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-text-secondary mb-2">Photo Type</label>
            <div className="flex gap-2 overflow-x-auto pb-2">
              {Object.entries(typeLabels).map(([key, value]) => (
                <Button
                  key={key}
                  variant={photoType === key ? 'primary' : 'ghost'}
                  size="sm"
                  className="whitespace-nowrap"
                  onClick={() => setPhotoType(key)}
                >
                  {typeIcons[key as keyof typeof typeIcons]}
                  <span className="ml-1">{value}</span>
                </Button>
              ))}
            </div>
          </div>

          {/* Camera Capture */}
          {showCamera && (
            <div className="mb-4 relative rounded-xl overflow-hidden bg-bg-tertiary aspect-square">
              <video
                ref={videoRef}
                className="w-full h-full object-cover"
                autoPlay
                playsInline
              />
              <div className="absolute bottom-4 left-4 right-4 flex justify-center gap-3">
                <Button variant="secondary" size="lg" onClick={capturePhoto}>
                  <Camera className="w-5 h-5 mr-2" />
                  Capture
                </Button>
                <Button variant="ghost" size="lg" onClick={stopCamera}>
                  <X className="w-5 h-5 mr-2" />
                  Cancel
                </Button>
              </div>
            </div>
          )}

          {/* Captured Image Preview */}
          {capturedImage && !showCamera && (
            <div className="mb-4 relative rounded-xl overflow-hidden bg-bg-tertiary aspect-square">
              <img src={capturedImage} alt="Captured" className="w-full h-full object-cover" />
              <div className="absolute top-2 right-2">
                <Button variant="ghost" size="icon" className="bg-bg-primary/80 backdrop-blur-sm" onClick={() => setCapturedImage(null)}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
              <div className="absolute bottom-2 left-2 right-2 text-center text-xs text-text-muted bg-black/50 px-2 py-1 rounded">
                Captured from camera
              </div>
            </div>
          )}

          {/* File Upload */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-text-secondary mb-2">
              Upload Photos ({selectedFiles.length}/10)
            </label>
            <div
              className="border-2 border-dashed rounded-xl p-6 text-center transition-colors hover:border-accent-green/50"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('border-accent-green'); }}
              onDragLeave={(e) => { e.currentTarget.classList.remove('border-accent-green'); }}
              onDrop={(e) => {
                e.preventDefault();
                e.currentTarget.classList.remove('border-accent-green');
                if (e.dataTransfer.files.length > 0) handleFileSelect(e.dataTransfer.files);
              }}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => e.target.files && handleFileSelect(e.target.files)}
                className="hidden"
              />
              <div className="flex flex-col items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-accent-green-bg flex items-center justify-center">
                  <Upload className="w-6 h-6 text-accent-green" />
                </div>
                <div>
                  <p className="font-medium text-text-primary">Drag & drop photos here</p>
                  <p className="text-sm text-text-muted">or click to browse (max 10 photos)</p>
                </div>
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()}>
                    <Upload className="w-4 h-4 mr-1" />
                    Browse
                  </Button>
                  <Button variant="ghost" size="sm" onClick={startCamera}>
                    <Camera className="w-4 h-4 mr-1" />
                    Camera
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* Preview Grid */}
          {(selectedFiles.length > 0 || capturedImage) && (
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-text-secondary">Previews ({previewUrls.length})</span>
                {selectedFiles.length < 10 && (
                  <Button variant="ghost" size="sm" onClick={() => fileInputRef.current?.click()}>
                    <Plus className="w-4 h-4 mr-1" />
                    Add More
                  </Button>
                )}
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-2">
                {previewUrls.map((url, index) => (
                  <div key={index} className="relative aspect-square rounded-lg overflow-hidden bg-bg-tertiary group">
                    <img src={url} alt={`Preview ${index + 1}`} className="w-full h-full object-cover" />
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute top-1 right-1 bg-red-500/80 backdrop-blur-sm text-white opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => removeFile(index)}
                    >
                      <X className="w-3 h-3" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Details Form */}
          <div className="space-y-4">
            <div>
              <label htmlFor="label" className="block text-sm font-medium text-text-secondary mb-1">Label</label>
              <Input
                id="label"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g., Week 8 Check-in, Post-workout, Morning weigh-in"
              />
            </div>
            <div>
              <label htmlFor="notes" className="block text-sm font-medium text-text-secondary mb-1">Notes</label>
              <textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional notes about this photo..."
                rows={3}
                className="w-full px-3 py-2 bg-bg-secondary border border-border-secondary rounded-lg text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-accent-green resize-none"
              />
            </div>
            <div>
              <label htmlFor="tags" className="block text-sm font-medium text-text-secondary mb-1">Tags (comma separated)</label>
              <Input
                id="tags"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="e.g., weekly, front, lean, progress"
              />
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 p-4 border-t border-border-secondary">
          <Button variant="ghost" onClick={onClose} disabled={isUploading}>Cancel</Button>
          <Button
            variant="primary"
            onClick={handleSubmit}
            disabled={isUploading || (selectedFiles.length === 0 && !capturedImage)}
          >
            {isUploading ? (
              <>
                <RefreshCw className="w-4 h-4 mr-1 animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-1" />
                Save {selectedFiles.length + (capturedImage ? 1 : 0)} Photo{selectedFiles.length + (capturedImage ? 1 : 0) !== 1 ? 's' : ''}
              </>
            )}
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}

function ComparisonView({ photos, onClose }: { photos: ProgressPhoto[]; onClose: () => void }) {
  const [leftIndex, setLeftIndex] = useState(0);
  const [rightIndex, setRightIndex] = useState(Math.min(1, photos.length - 1));
  const [sliderPosition, setSliderPosition] = useState(50);

  if (photos.length < 2) {
    return (
      <Card variant="default">
        <CardContent className="py-12 text-center">
          <RotateCcw className="w-12 h-12 mx-auto text-text-muted mb-4" />
          <p className="text-text-secondary">Need at least 2 photos to compare</p>
          <p className="text-text-muted text-sm mt-1">Add more progress photos to enable comparison</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card variant="default">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent-purple-bg flex items-center justify-center"><RotateCcw className="w-5 h-5 text-accent-purple" /></div>
            <div><h3 className="text-lg font-bold text-text-primary">Progress Comparison</h3><p className="text-sm text-text-muted">Side-by-side with slider</p></div>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}><X className="w-4 h-4" /></Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Photo selectors */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">Before (Left)</label>
              <select
                value={leftIndex}
                onChange={(e) => setLeftIndex(parseInt(e.target.value))}
                className="w-full px-3 py-2 bg-bg-secondary border border-border-secondary rounded-lg text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-green"
              >
                {photos.map((photo, i) => (
                  <option key={photo.id} value={i}>{photo.label} - {formatDate(photo.date)} ({typeLabels[photo.type] || photo.type})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1">After (Right)</label>
              <select
                value={rightIndex}
                onChange={(e) => setRightIndex(parseInt(e.target.value))}
                className="w-full px-3 py-2 bg-bg-secondary border border-border-secondary rounded-lg text-text-primary focus:outline-none focus:ring-2 focus:ring-accent-green"
              >
                {photos.map((photo, i) => (
                  <option key={photo.id} value={i}>{photo.label} - {formatDate(photo.date)} ({typeLabels[photo.type] || photo.type})</option>
                ))}
              </select>
            </div>
          </div>

          {/* Comparison Slider */}
          <div className="relative aspect-video bg-bg-tertiary rounded-xl overflow-hidden">
            <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - sliderPosition}% 0 0)` }}>
              <img
                src={photos[rightIndex]?.url}
                alt={photos[rightIndex]?.label}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 0 0 ${sliderPosition}%)` }}>
              <img
                src={photos[leftIndex]?.url}
                alt={photos[leftIndex]?.label}
                className="w-full h-full object-cover"
              />
            </div>
            {/* Slider handle */}
            <div
              className="absolute top-0 bottom-0 w-1 bg-white/80 pointer-events-none"
              style={{ left: `${sliderPosition}%`, transform: 'translateX(-50%)' }}
            >
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-white shadow-lg flex items-center justify-center border-2 border-accent-purple">
                <ChevronDown className="w-4 h-4" />
                <ChevronUp className="w-4 h-4" />
              </div>
            </div>
            {/* Labels */}
            <div className="absolute top-3 left-3 bg-black/60 text-white px-2 py-1 rounded text-xs">
              {photos[leftIndex]?.label}
            </div>
            <div className="absolute top-3 right-3 bg-black/60 text-white px-2 py-1 rounded text-xs">
              {photos[rightIndex]?.label}
            </div>
          </div>

          {/* Slider control */}
          <div className="flex items-center gap-4">
            <span className="text-sm text-text-muted w-16">Before</span>
            <input
              type="range"
              min="0"
              max="100"
              value={sliderPosition}
              onChange={(e) => setSliderPosition(parseInt(e.target.value))}
              className="flex-1 h-2 bg-bg-tertiary rounded-lg appearance-none accent-accent-purple cursor-pointer"
            />
            <span className="text-sm text-text-muted w-16 text-right">After</span>
          </div>

          <p className="text-center text-sm text-text-muted">
            Drag the slider to compare. Left: {formatDate(photos[leftIndex]?.date || '')} • Right: {formatDate(photos[rightIndex]?.date || '')}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export default function PhotosPage() {
  const [photos, setPhotos] = useState<ProgressPhoto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedType, setSelectedType] = useState('All');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<ProgressPhoto | null>(null);
  const [showComparison, setShowComparison] = useState(false);

  useEffect(() => {
    fetchPhotos();
  }, []);

  const fetchPhotos = async () => {
    try {
      const res = await fetch('/api/photos');
      if (res.ok) {
        const data = await res.json();
        setPhotos(data);
      }
    } catch (error) {
      console.error('Failed to fetch photos:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpload = async (files: FileList, type: string, label: string, notes: string, tags: string) => {
    const formData = new FormData();
    Array.from(files).forEach(file => {
      formData.append('files', file);
    });
    formData.append('type', type);
    formData.append('label', label);
    formData.append('notes', notes);
    formData.append('tags', tags);

    const res = await fetch('/api/photos', {
      method: 'POST',
      body: formData,
    });

    if (!res.ok) throw new Error('Upload failed');

    const newPhotos = await res.json();
    setPhotos(prev => [...newPhotos, ...prev]);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this photo?')) return;

    try {
      const res = await fetch(`/api/photos/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setPhotos(prev => prev.filter(p => p.id !== id));
      }
    } catch (error) {
      console.error('Failed to delete photo:', error);
    }
  };

  const filteredPhotos = photos.filter(photo =>
    selectedType === 'All' || photo.type.toLowerCase() === selectedType.toLowerCase()
  );

  const stats = [
    { label: 'Total Photos', value: photos.length.toString(), icon: Image, color: 'blue' },
    { label: 'Weeks Tracked', value: new Set(photos.map(p => p.date.split('T')[0])).size.toString(), icon: Calendar, color: 'green' },
    { label: 'Front/Side/Back', value: `${['front','side','back'].map(t => photos.filter(p => p.type === t).length).join('/')}`, icon: Layout, color: 'orange' },
    { label: 'Latest', value: photos[0] ? formatDate(photos[0].date).split(',')[0] : '—', icon: Image, color: 'purple' },
  ];

  if (isLoading) {
    return (
      <div className="p-4 md:p-6 lg:p-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-bg-tertiary rounded w-1/4"></div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1,2,3,4].map(i => <div key={i} className="h-24 bg-bg-tertiary rounded-xl"></div>)}
          </div>
          <div className="aspect-video bg-bg-tertiary rounded-xl"></div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
            {[...Array(12)].map((_, i) => <div key={i} className="aspect-square bg-bg-tertiary rounded-xl"></div>)}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div><h1 className="text-3xl md:text-4xl font-bold text-text-primary">Progress Photos</h1><p className="mt-1 text-text-secondary">Visual tracking of your transformation</p></div>
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="lg" onClick={() => setViewMode('grid')} className={viewMode === 'grid' ? 'bg-accent-green/20 text-accent-green' : ''}><Grid className="w-5 h-5" /></Button>
          <Button variant="ghost" size="lg" onClick={() => setViewMode('list')} className={viewMode === 'list' ? 'bg-accent-green/20 text-accent-green' : ''}><Layout className="w-5 h-5" /></Button>
          <Button variant="secondary" size="lg" onClick={() => setShowUploadModal(true)}><Plus className="w-5 h-5" /><span>Add Photo</span></Button>
        </div>
      </motion.div>

      {/* Type Filter */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }} className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4">
        {photoTypes.map((type) => (
          <Button
            key={type}
            variant={selectedType === type ? 'primary' : 'ghost'}
            size="sm"
            className="whitespace-nowrap"
            onClick={() => setSelectedType(type)}
          >
            {type}
          </Button>
        ))}
      </motion.div>

      {/* Stats */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, index) => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 + index * 0.05 }}>
            <Card variant="hover"><CardContent className="p-5"><div className="flex items-start justify-between"><div><p className="text-sm font-medium text-text-secondary">{stat.label}</p><p className="mt-1 text-2xl font-bold text-text-primary">{stat.value}</p></div><div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: `var(--color-accent-${stat.color}-bg)` }}><stat.icon className="w-6 h-6" style={{ color: `var(--color-accent-${stat.color})` }} /></div></div></CardContent></Card>
          </motion.div>
        ))}
      </motion.div>

      {/* Comparison View */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }}>
        <ComparisonView photos={photos} onClose={() => setShowComparison(false)} />
      </motion.div>

      {/* Photo Grid */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-text-primary">Photo History ({filteredPhotos.length})</h2>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => setShowComparison(true)}><RotateCcw className="w-4 h-4 mr-1" />Compare</Button>
            <Button variant="ghost" size="sm" onClick={() => setViewMode('grid')} className={viewMode === 'grid' ? 'bg-accent-green/20 text-accent-green' : ''}><Grid className="w-4 h-4" /></Button>
            <Button variant="ghost" size="sm" onClick={() => setViewMode('list')} className={viewMode === 'list' ? 'bg-accent-green/20 text-accent-green' : ''}><Layout className="w-4 h-4" /></Button>
          </div>
        </div>
        {filteredPhotos.length === 0 ? (
          <Card className="py-12 text-center">
            <Image className="w-12 h-12 mx-auto text-text-muted mb-4" />
            <h3 className="text-lg font-bold text-text-primary">No photos yet</h3>
            <p className="mt-2 text-text-secondary">Add your first progress photo to start tracking</p>
            <Button variant="secondary" size="lg" className="mt-4" onClick={() => setShowUploadModal(true)}>
              <Plus className="w-4 h-4 mr-1" />
              Add Photo
            </Button>
          </Card>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
            {filteredPhotos.map((photo, index) => (
              <PhotoCard
                key={photo.id}
                photo={photo}
                index={index}
                onDelete={handleDelete}
                onView={setSelectedPhoto}
              />
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredPhotos.map((photo, index) => (
              <PhotoCard
                key={photo.id}
                photo={photo}
                index={index}
                onDelete={handleDelete}
                onView={setSelectedPhoto}
              />
            ))}
          </div>
        )}
      </motion.div>

      {/* Feature Cards */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.4 }} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card variant="hover" className="border-border-secondary/50"><CardHeader><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-bg-tertiary flex items-center justify-center"><RotateCcw className="w-5 h-5 text-text-muted" /></div><div><h3 className="text-lg font-bold text-text-primary">Comparison Slider</h3><p className="text-sm text-text-muted">Interactive before/after overlay</p></div></div></CardHeader><CardContent className="flex items-center justify-between"><span className="text-text-secondary">Available - click Compare above</span><Badge variant="green" size="sm">Ready</Badge></CardContent></Card>
        <Card variant="hover" className="border-border-secondary/50"><CardHeader><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-bg-tertiary flex items-center justify-center"><TrendingUp className="w-5 h-5 text-text-muted" /></div><div><h3 className="text-lg font-bold text-text-primary">Timeline Animation</h3><p className="text-sm text-text-muted">Auto-generated progress video</p></div></div></CardHeader><CardContent className="flex items-center justify-between"><span className="text-text-secondary">Coming Soon</span><Badge variant="gray" size="sm">Pending</Badge></CardContent></Card>
        <Card variant="hover" className="border-border-secondary/50"><CardHeader><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-bg-tertiary flex items-center justify-center"><Image className="w-5 h-5 text-text-muted" /></div><div><h3 className="text-lg font-bold text-text-primary">Photo Analysis</h3><p className="text-sm text-text-muted">AI body composition estimation</p></div></div></CardHeader><CardContent className="flex items-center justify-between"><span className="text-text-secondary">Coming Soon</span><Badge variant="gray" size="sm">Pending</Badge></CardContent></Card>
      </motion.div>

      {/* Modals */}
      <PhotoModal photo={selectedPhoto} onClose={() => setSelectedPhoto(null)} />
      <UploadModal isOpen={showUploadModal} onClose={() => setShowUploadModal(false)} onUpload={handleUpload} />
    </div>
  );
}