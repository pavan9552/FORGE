'use client';

import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Image, Plus, Calendar, Search, Filter, ChevronLeft, ChevronRight, RotateCcw, Trash2, Download, Eye, Grid, Layout, TrendingUp, Camera, Upload, X, RefreshCw, Save } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui';
import { Button } from '@/components/ui';
import { Badge, type BadgeProps } from '@/components/ui';
import { Input } from '@/components/ui';
import { cn, formatDate } from '@/lib/utils';
import { toDateKey, parseDateKey } from '@/lib/dates';

interface ProgressPhoto {
  id: string;
  type: string;
  date: string;
  label: string;
  notes: string | null;
  tags: string | string[];
  url: string;
  thumbnailUrl?: string | null;
  width?: number | null;
  height?: number | null;
  weight?: number | null;
  bodyFat?: number | null;
}

const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_PHOTO_BYTES = 15 * 1024 * 1024;

async function readErrorMessage(res: Response, fallback: string) {
  try {
    const data = await res.json();
    if (data && typeof data.error === 'string') return data.error;
  } catch {
    // non-JSON error body
  }
  return `${fallback} (HTTP ${res.status})`;
}

const MAX_EDGE_PX = 2560;
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // below Vercel's 4.5 MB request limit

/**
 * Downscale (longest edge ≤ 2560 px) and re-encode as JPEG in the browser so a
 * single upload stays under hosting request limits. Small images that are
 * already within limits are sent unchanged. Also strips EXIF/GPS metadata as a
 * side effect of re-encoding.
 */
async function prepareForUpload(file: File): Promise<{ file: File; width: number | null; height: number | null }> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return { file, width: null, height: null };
  const scale = Math.min(1, MAX_EDGE_PX / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && file.size <= MAX_UPLOAD_BYTES && file.type === 'image/jpeg') {
    const out = { file, width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return out;
  }
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  for (const quality of [0.86, 0.75, 0.6]) {
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', quality));
    if (blob && blob.size <= MAX_UPLOAD_BYTES) {
      const name = file.name.replace(/\.[^.]+$/, '') + '.jpg';
      return { file: new File([blob], name, { type: 'image/jpeg' }), width: w, height: h };
    }
  }
  throw new Error(`"${file.name}" is too large to upload even after compression.`);
}

function getImageSize(file: File): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      resolve(img.naturalWidth && img.naturalHeight ? { width: img.naturalWidth, height: img.naturalHeight } : null);
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      resolve(null);
      URL.revokeObjectURL(url);
    };
    img.src = url;
  });
}

function splitTags(tags: string | string[]) {
  return (typeof tags === 'string' ? tags.split(',') : tags).map(t => t.trim()).filter(Boolean);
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
            {splitTags(photo.tags).map((tag: string) => (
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
                <Badge variant={typeColors[photo.type] as BadgeProps['variant']} size="sm">{typeLabels[photo.type] || photo.type}</Badge>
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
          {(photo.weight != null || photo.bodyFat != null || (photo.width && photo.height)) && (
            <p className="text-sm text-text-muted mb-2">
              {[
                photo.weight != null ? `${photo.weight} kg` : null,
                photo.bodyFat != null ? `${photo.bodyFat}% body fat` : null,
                photo.width && photo.height ? `${photo.width}×${photo.height}px` : null,
              ].filter(Boolean).join(' • ')}
            </p>
          )}
          {photo.notes && <p className="text-text-secondary mb-4">{photo.notes}</p>}
          <div className="flex flex-wrap gap-1">
            {splitTags(photo.tags).map((tag: string) => (
              <Badge key={tag} variant="gray" size="sm">{tag}</Badge>
            ))}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

function UploadModal({ isOpen, onClose, onUpload }: { isOpen: boolean; onClose: () => void; onUpload: (files: File[], type: string, label: string, notes: string, tags: string, date: string) => Promise<void> }) {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [photoType, setPhotoType] = useState('front');
  const [label, setLabel] = useState('');
  const [notes, setNotes] = useState('');
  const [tags, setTags] = useState('');
  const [photoDate, setPhotoDate] = useState(toDateKey());
  const [isUploading, setIsUploading] = useState(false);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const previewUrlsRef = useRef<string[]>([]);
  previewUrlsRef.current = previewUrls;

  const stopCamera = () => {
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach(track => track.stop());
      cameraStreamRef.current = null;
    }
    setCameraStream(null);
  };

  useEffect(() => {
    if (isOpen) {
      // Reset form
      setSelectedFiles([]);
      setPreviewUrls([]);
      setPhotoType('front');
      setLabel('');
      setNotes('');
      setTags('');
      setPhotoDate(toDateKey());
      setError(null);
    } else {
      stopCamera();
      previewUrlsRef.current.forEach(url => URL.revokeObjectURL(url));
    }
  }, [isOpen]);

  // Stop the camera if the component unmounts.
  useEffect(() => () => {
    cameraStreamRef.current?.getTracks().forEach(track => track.stop());
  }, []);

  // Attach the stream only once the <video> element has been mounted.
  useEffect(() => {
    const video = videoRef.current;
    if (!cameraStream || !video) return;
    video.srcObject = cameraStream;
    video.play().catch(err => setError(`Could not start camera preview: ${err instanceof Error ? err.message : String(err)}`));
    return () => {
      video.srcObject = null;
    };
  }, [cameraStream]);

  const handleFileSelect = (files: FileList | File[]) => {
    const newFiles = Array.from(files);
    const rejected: string[] = [];
    const validFiles = newFiles.filter(f => {
      if (!ALLOWED_MIME.includes(f.type)) { rejected.push(`${f.name} (only JPEG, PNG, WebP)`); return false; }
      if (f.size > MAX_PHOTO_BYTES) { rejected.push(`${f.name} (over 15MB)`); return false; }
      return true;
    });
    const room = Math.max(0, 10 - selectedFiles.length);
    const accepted = validFiles.slice(0, room);
    if (validFiles.length > room) rejected.push(`${validFiles.length - room} file(s) over the 10-photo limit`);
    setError(rejected.length ? `Skipped: ${rejected.join(', ')}` : null);
    setSelectedFiles(prev => [...prev, ...accepted]);
    setPreviewUrls(prev => [...prev, ...accepted.map(f => URL.createObjectURL(f))]);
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
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera is not available in this browser (requires HTTPS or localhost).');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false
      });
      cameraStreamRef.current = stream;
      setCameraStream(stream); // renders <video>; the effect above attaches the stream
    } catch (err) {
      setError(`Camera access failed: ${err instanceof Error ? err.message : String(err)}. Check browser camera permissions.`);
    }
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      setError('Camera is not ready yet — wait a moment and try again.');
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setError('Could not capture image from camera.');
      return;
    }
    ctx.drawImage(video, 0, 0);
    canvas.toBlob(blob => {
      if (!blob) {
        setError('Could not capture image from camera.');
        return;
      }
      const file = new File([blob], `camera-${Date.now()}.jpg`, { type: 'image/jpeg' });
      handleFileSelect([file]);
    }, 'image/jpeg', 0.9);
    stopCamera();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedFiles.length === 0) return;

    setIsUploading(true);
    setError(null);
    try {
      await onUpload(
        selectedFiles,
        photoType,
        label.trim() || `Progress Photo - ${formatDate(parseDateKey(photoDate) ?? new Date())}`,
        notes,
        tags,
        photoDate
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setIsUploading(false);
    }
  };

  const showCamera = cameraStream !== null;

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

          {error && (
            <div role="alert" className="mb-4 rounded-lg border border-accent-red/40 bg-accent-red-bg px-3 py-2 text-sm text-accent-red">
              {error}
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
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={(e) => { if (e.target.files) handleFileSelect(e.target.files); e.target.value = ''; }}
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
                  <Button variant="secondary" size="sm" onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}>
                    <Upload className="w-4 h-4 mr-1" />
                    Browse
                  </Button>
                  <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); startCamera(); }}>
                    <Camera className="w-4 h-4 mr-1" />
                    Camera
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* Preview Grid */}
          {selectedFiles.length > 0 && (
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
              <label htmlFor="photoDate" className="block text-sm font-medium text-text-secondary mb-1">Date</label>
              <Input
                id="photoDate"
                type="date"
                value={photoDate}
                max={toDateKey()}
                onChange={(e) => setPhotoDate(e.target.value)}
              />
            </div>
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
            disabled={isUploading || selectedFiles.length === 0}
          >
            {isUploading ? (
              <>
                <RefreshCw className="w-4 h-4 mr-1 animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-1" />
                Save {selectedFiles.length} Photo{selectedFiles.length !== 1 ? 's' : ''}
              </>
            )}
          </Button>
        </div>
      </motion.div>
    </motion.div>
  );
}

function ComparisonView({ photos, onClose }: { photos: ProgressPhoto[]; onClose: () => void }) {
  // photos are newest-first: default Before = oldest, After = newest.
  const [leftIndex, setLeftIndex] = useState(Math.max(0, photos.length - 1));
  const [rightIndex, setRightIndex] = useState(0);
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
            {/* Before occupies the left part (0..slider), After the right part */}
            <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 0 0 ${sliderPosition}%)` }}>
              <img
                src={photos[rightIndex]?.url}
                alt={`After: ${photos[rightIndex]?.label}`}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - sliderPosition}% 0 0)` }}>
              <img
                src={photos[leftIndex]?.url}
                alt={`Before: ${photos[leftIndex]?.label}`}
                className="w-full h-full object-cover"
              />
            </div>
            {/* Slider handle */}
            <div
              className="absolute top-0 bottom-0 w-1 bg-white/80 pointer-events-none"
              style={{ left: `${sliderPosition}%`, transform: 'translateX(-50%)' }}
            >
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-white shadow-lg flex items-center justify-center border-2 border-accent-purple">
                <ChevronLeft className="w-3 h-3" />
                <ChevronRight className="w-3 h-3" />
              </div>
            </div>
            {/* Labels */}
            <div className="absolute top-3 left-3 bg-black/60 text-white px-2 py-1 rounded text-xs">
              Before · {formatDate(photos[leftIndex]?.date || '')}
            </div>
            <div className="absolute top-3 right-3 bg-black/60 text-white px-2 py-1 rounded text-xs">
              After · {formatDate(photos[rightIndex]?.date || '')}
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
            Drag the slider to compare. Before (left): {photos[leftIndex]?.label} • After (right): {photos[rightIndex]?.label}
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
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    fetchPhotos();
  }, []);

  const fetchPhotos = async () => {
    setLoadError(null);
    try {
      const res = await fetch('/api/photos');
      if (!res.ok) throw new Error(await readErrorMessage(res, 'Failed to load photos'));
      const data: ProgressPhoto[] = await res.json();
      setPhotos(data);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Failed to load photos');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpload = async (files: File[], type: string, label: string, notes: string, tags: string, date: string) => {
    // One request per photo (each compressed below the hosting request limit).
    const added: ProgressPhoto[] = [];
    try {
      for (const original of files) {
        const prepared = await prepareForUpload(original);
        const formData = new FormData();
        formData.append('files', prepared.file);
        formData.append('widths', prepared.width ? String(prepared.width) : '');
        formData.append('heights', prepared.height ? String(prepared.height) : '');
        formData.append('type', type);
        formData.append('label', label);
        formData.append('notes', notes);
        formData.append('tags', tags);
        formData.append('date', date);
        const res = await fetch('/api/photos', { method: 'POST', body: formData });
        if (!res.ok) throw new Error(await readErrorMessage(res, `Upload of "${original.name}" failed`));
        added.push(...((await res.json()) as ProgressPhoto[]));
      }
    } finally {
      if (added.length) {
        setPhotos(prev => [...added, ...prev].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()));
      }
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this photo? The image file will be removed permanently.')) return;
    setActionError(null);
    try {
      const res = await fetch(`/api/photos/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(await readErrorMessage(res, 'Failed to delete photo'));
      setPhotos(prev => prev.filter(p => p.id !== id));
      setSelectedPhoto(prev => (prev?.id === id ? null : prev));
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Failed to delete photo');
    }
  };

  const filteredPhotos = photos.filter(photo =>
    selectedType === 'All' || photo.type.toLowerCase() === selectedType.toLowerCase()
  );

  const stats = [
    { label: 'Total Photos', value: photos.length.toString(), icon: Image, color: 'blue' },
    { label: 'Days Tracked', value: new Set(photos.map(p => toDateKey(new Date(p.date)))).size.toString(), icon: Calendar, color: 'green' },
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

      {(loadError || actionError) && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-lg border border-accent-red/40 bg-accent-red-bg px-4 py-3 text-sm text-accent-red">
          <span>{loadError || actionError}</span>
          {loadError ? (
            <Button variant="ghost" size="sm" onClick={() => { setIsLoading(true); fetchPhotos(); }}>Retry</Button>
          ) : (
            <Button variant="ghost" size="sm" onClick={() => setActionError(null)}><X className="w-4 h-4" /></Button>
          )}
        </div>
      )}

      {/* Comparison View */}
      {showComparison && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
          <ComparisonView key={photos.length} photos={photos} onClose={() => setShowComparison(false)} />
        </motion.div>
      )}

      {/* Photo Grid */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-text-primary">Photo History ({filteredPhotos.length})</h2>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => setShowComparison(v => !v)} disabled={photos.length < 2} className={showComparison ? 'bg-accent-purple/20 text-accent-purple' : ''}><RotateCcw className="w-4 h-4 mr-1" />{showComparison ? 'Hide Compare' : 'Compare'}</Button>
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

      {/* Modals */}
      <PhotoModal photo={selectedPhoto} onClose={() => setSelectedPhoto(null)} />
      <UploadModal isOpen={showUploadModal} onClose={() => setShowUploadModal(false)} onUpload={handleUpload} />
    </div>
  );
}