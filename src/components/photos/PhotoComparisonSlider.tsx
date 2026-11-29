'use client';

import { useState, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';

interface PhotoComparisonSliderProps {
  before: string;
  after: string;
  label?: string;
  className?: string;
}

export function PhotoComparisonSlider({
  before,
  after,
  label,
  className = '',
}: PhotoComparisonSliderProps) {
  const [position, setPosition] = useState(0.5);
  const [isDragging, setIsDragging] = useState(false);
  const sliderRef = useRef<HTMLDivElement>(null);

  const handleTouchStart = useCallback(() => setIsDragging(true), []);
  const handleTouchMove = useCallback(
    (e: React.TouchEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>) => {
      if (!isDragging || !sliderRef.current) return;

      const rect = sliderRef.current.getBoundingClientRect();
      const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
      const x = clientX - rect.left;
      const percent = Math.max(0, Math.min(1, x / rect.width));
      setPosition(percent);
    },
    [isDragging]
  );

  const handleTouchEnd = useCallback(() => setIsDragging(false), []);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!isDragging || !sliderRef.current) return;
      e.preventDefault();
      const rect = sliderRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const percent = Math.max(0, Math.min(1, x / rect.width));
      setPosition(percent);
    },
    [isDragging]
  );

  const handleMouseUp = useCallback(() => setIsDragging(false), []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setPosition((p) => Math.max(0, p - 0.1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setPosition((p) => Math.min(1, p + 0.1));
      }
    },
    []
  );

  const dividerWidth = position * 100;

  return (
    <div
      ref={sliderRef}
      className={`relative w-full aspect-video rounded-2xl overflow-hidden cursor-pointer ${className}`}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      aria-label={label || 'Photo comparison slider'}
    >
      <div className="absolute inset-0">
        <img
          src={after}
          alt="After transformation"
          className="w-full h-full object-cover"
        />
      </div>

      <div className="absolute inset-0 overflow-hidden">
        <motion.div
          className="relative h-full"
          style={{ width: `${dividerWidth}%` }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <img
            src={before}
            alt="Before transformation"
            className="w-full h-full object-cover"
          />
        </motion.div>
      </div>

      <div className="absolute bottom-4 left-4 bg-black/50 backdrop-blur-sm rounded-lg px-3 py-2">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-white/50" />
          <span className="text-xs text-white font-medium">
            {label || 'Before'}
          </span>
          <div className="w-3 h-3 rounded-full bg-white/50" />
          <span className="text-xs text-white/50">After</span>
        </div>
      </div>

      <motion.div
        className="absolute top-1/2 -translate-y-1/2 cursorGrab active:cursorGrabbing"
        style={{ left: `${dividerWidth}%` }}
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        onDrag={(_e, info) => {
          const width = sliderRef.current?.offsetWidth || 0;
          const x = info.offset.x;
          const newPosition = Math.max(0, Math.min(1, (x + width / 2) / width));
          setPosition(newPosition);
        }}
      >
        <div className="bg-white/80 rounded-full w-10 h-10 flex items-center justify-center shadow-lg">
          <div className="flex flex-col items-center justify-center">
            <svg
              className="w-5 h-5 text-gray-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M7 16V4m0 0l-4 4m4-4l4 4M7 20v-6m10 0v6m0-6l4 4m-4 4l-4-4"
              />
            </svg>
          </div>
        </div>
      </motion.div>

      {isDragging && (
        <div className="absolute inset-0 bg-black/20 backdrop-blur-sm rounded-2xl transition-all duration-100" />
      )}
    </div>
  );
}