'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { WifiOff, Wifi, RefreshCw } from 'lucide-react';

export function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState(true);
  const [wasOffline, setWasOffline] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      if (wasOffline) {
        setWasOffline(false);
        // Optionally reload to sync data
      }
    };

    const handleOffline = () => {
      setIsOnline(false);
      setWasOffline(true);
    };

    setIsOnline(navigator.onLine);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [wasOffline]);

  if (isOnline && !wasOffline) return null;

  return (
    <div
      className={cn(
        'fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-80 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl transition-all duration-300 animate-slide-up',
        isOnline
          ? 'bg-emerald-500/90 text-white'
          : 'bg-amber-500/90 text-white'
      )}
      role="alert"
      aria-live="polite"
    >
      {isOnline ? (
        <>
          <Wifi className="w-5 h-5 shrink-0" />
          <span className="font-medium">Back online! Data will sync automatically.</span>
        </>
      ) : (
        <>
          <WifiOff className="w-5 h-5 shrink-0 animate-pulse" />
          <span className="font-medium flex-1">You&apos;re offline. New changes can&apos;t be saved until you reconnect.</span>
        </>
      )}
      {wasOffline && isOnline && (
        <button
          onClick={() => window.location.reload()}
          className="flex items-center gap-1 px-3 py-1.5 text-sm font-medium bg-white/20 rounded-lg hover:bg-white/30 transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      )}
    </div>
  );
}