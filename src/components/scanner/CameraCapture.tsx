'use client';

import { useRef, useState, useEffect, useCallback } from 'react';
import { Camera, X, RotateCcw, Download, Image, Loader2, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui';
import { Card, CardContent, CardHeader } from '@/components/ui';
import { cn } from '@/lib/utils';

interface CameraCaptureProps {
  onCapture: (dataUrl: string) => void;
  onClose: () => void;
  facingMode?: 'user' | 'environment';
  title?: string;
}

export function CameraCapture({
  onCapture,
  onClose,
  facingMode = 'environment',
  title = 'Scan Item',
}: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [captured, setCaptured] = useState<string | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [loading, setLoading] = useState(false);

  const startCamera = useCallback(async () => {
    try {
      setError(null);
      setPermissionDenied(false);

      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });

      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.error('Camera error:', err);
      if (err instanceof DOMException && err.name === 'NotAllowedError') {
        setPermissionDenied(true);
        setError('Camera permission denied. Please allow camera access in browser settings.');
      } else {
        setError('Failed to access camera. Please ensure you have a camera connected.');
      }
    }
  }, [facingMode]);

  const stopCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  }, [stream]);

  const capturePhoto = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    if (!ctx) return;

    // Set canvas size to video size
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Draw video frame to canvas
    ctx.drawImage(video, 0, 0);

    // Convert to data URL
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    setCaptured(dataUrl);
  }, []);

  const retakePhoto = useCallback(() => {
    setCaptured(null);
  }, []);

  const confirmPhoto = useCallback(() => {
    if (captured) {
      onCapture(captured);
    }
  }, [captured, onCapture]);

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, [startCamera, stopCamera]);

  // Handle camera switch
  const switchCamera = useCallback(async () => {
    const newFacingMode = facingMode === 'environment' ? 'user' : 'environment';
    stopCamera();
    // Trigger re-render with new facing mode
    // In practice, you'd update a state variable
    console.log('Switch to:', newFacingMode);
  }, [facingMode, stopCamera]);

  if (permissionDenied) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90">
        <Card variant="default" className="w-full max-w-md mx-4">
          <CardContent className="p-6 text-center">
            <AlertTriangle className="w-16 h-16 text-accent-orange mx-auto mb-4" />
            <h3 className="text-xl font-bold text-text-primary mb-2">Camera Access Required</h3>
            <p className="text-text-muted mb-6">
              Please allow camera access in your browser settings to use the scanner.
            </p>
            <div className="flex gap-3 justify-center">
              <Button variant="secondary" onClick={onClose}>Cancel</Button>
              <Button variant="primary" onClick={startCamera}>
                <RotateCcw className="w-4 h-4 mr-2" /> Retry
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black">
      {/* Header */}
      <div className="flex items-center justify-between p-4 bg-black/80 backdrop-blur-sm border-b border-white/10">
        <h2 className="text-lg font-semibold text-text-primary">{title}</h2>
        <Button variant="ghost" size="icon" className="text-text-secondary" onClick={onClose}>
          <X className="w-6 h-6" />
        </Button>
      </div>

      {/* Camera View */}
      <div className="flex-1 relative flex items-center justify-center">
        {!captured ? (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              className="w-full h-full object-cover max-h-[70vh]"
              style={{ transform: facingMode === 'user' ? 'scaleX(-1)' : 'none' }}
            />
            <canvas ref={canvasRef} className="hidden" />

            {/* Capture Button */}
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-4">
              {stream && (
                <Button
                  variant="default"
                  size="lg"
                  className="w-16 h-16 rounded-full p-0 bg-white/20 border-white/30 hover:bg-white/30"
                  onClick={capturePhoto}
                  disabled={loading}
                >
                  {loading ? (
                    <Loader2 className="w-6 h-6 animate-spin" />
                  ) : (
                    <div className="w-10 h-10 rounded-full border-4 border-white bg-transparent" />
                  )}
                </Button>
              )}
            </div>

            {/* Camera Switch */}
            <Button
              variant="ghost"
              size="icon"
              className="absolute bottom-8 right-6 text-text-primary bg-black/50 backdrop-blur-sm"
              onClick={switchCamera}
              disabled={!stream}
            >
              <RotateCcw className="w-6 h-6" />
            </Button>
          </>
        ) : (
          // Captured Photo Preview
          <div className="w-full h-full flex flex-col items-center justify-center p-4">
            <img
              src={captured}
              alt="Captured"
              className="max-w-full max-h-[70vh] rounded-xl shadow-2xl"
            />
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-4 mt-4">
              <Button variant="secondary" size="lg" onClick={retakePhoto}>
                <RotateCcw className="w-4 h-4 mr-2" /> Retake
              </Button>
              <Button variant="primary" size="lg" onClick={confirmPhoto} disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4 mr-2" />
                    Use Photo
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Tips */}
      <div className="p-4 bg-black/50 border-t border-white/10">
        <p className="text-center text-sm text-text-muted">
          Point camera at {title.toLowerCase()} • Tap button to capture
        </p>
      </div>
    </div>
  );
}