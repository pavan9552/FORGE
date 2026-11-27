'use client';

import { useState, useCallback, useRef } from 'react';
import { Upload, X, Image, Loader2, CheckCircle, AlertCircle, FileImage, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui';
import { Card, CardContent } from '@/components/ui';
import { cn } from '@/lib/utils';

interface ImageUploadProps {
  onImageSelect: (file: File, preview: string) => void;
  onRemove: () => void;
  currentImage?: string | null;
  accept?: string;
  maxSizeMB?: number;
  title?: string;
}

export function ImageUpload({
  onImageSelect,
  onRemove,
  currentImage,
  accept = 'image/*',
  maxSizeMB = 10,
  title = 'Upload Image',
}: ImageUploadProps) {
  const [dragActive, setDragActive] = useState(false);
  const [preview, setPreview] = useState<string | null>(currentImage || null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateFile = useCallback((file: File): boolean => {
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file');
      return false;
    }
    if (file.size > maxSizeMB * 1024 * 1024) {
      setError(`File size must be less than ${maxSizeMB}MB`);
      return false;
    }
    setError(null);
    return true;
  }, [maxSizeMB]);

  const handleFile = useCallback((file: File) => {
    if (!validateFile(file)) return;

    setUploading(true);
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      setPreview(result);
      onImageSelect(file, result);
      setUploading(false);
    };
    reader.readAsDataURL(file);
  }, [validateFile, onImageSelect]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
  }, []);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [handleFile]);

  const handleRemove = useCallback(() => {
    setPreview(null);
    onRemove();
  }, [onRemove]);

  // If currentImage prop changes, update preview
  if (currentImage !== preview && currentImage) {
    setPreview(currentImage);
  }

  return (
    <div className="w-full">
      {preview ? (
        // Image Preview
        <div className="relative group">
          <Card variant="default" className="overflow-hidden">
            <CardContent className="p-0">
              <div className="relative aspect-video">
                <img
                  src={preview}
                  alt="Preview"
                  className="w-full h-full object-cover"
                />
                {/* Remove Button */}
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute top-2 right-2 bg-accent-red/90 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={handleRemove}
                  disabled={uploading}
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>
            </CardContent>
          </Card>

          {error && (
            <div className="mt-2 p-2 bg-accent-red-bg/50 border border-accent-red-border/50 rounded-lg text-accent-red text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {error}
            </div>
          )}
        </div>
      ) : (
        // Upload Area
        <div
          className={cn(
            'relative border-2 border-dashed rounded-2xl p-8 text-center transition-all',
            dragActive
              ? 'border-accent-blue bg-accent-blue-bg/20'
              : 'border-border-secondary hover:border-accent-blue/50 hover:bg-accent-blue-bg/10'
          )}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept={accept}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            onChange={handleFileChange}
            disabled={uploading}
          />

          <div className="relative z-10">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-accent-blue-bg flex items-center justify-center">
              <Upload className="w-8 h-8 text-accent-blue" />
            </div>

            <h3 className="text-lg font-medium text-text-primary mb-1">{title}</h3>
            <p className="text-sm text-text-muted mb-4">
              Drag & drop or click to browse
            </p>
            <p className="text-xs text-text-muted">
              PNG, JPG up to {maxSizeMB}MB
            </p>

            {error && (
              <div className="mt-4 p-3 bg-accent-red-bg/50 border border-accent-red-border/50 rounded-lg text-accent-red text-sm flex items-center gap-2 justify-center">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {error}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}