'use client';

import { motion } from 'framer-motion';

interface ActivityRingProps {
  value: number;
  target: number;
  color: string;
  label: string;
  size?: number;
  showValue?: boolean;
}

export function ActivityRing({ value, target, color, label, size = 120, showValue = true }: ActivityRingProps) {
  // Guard against missing/zero targets (no target set → empty ring, not NaN).
  const percentage = target > 0 && Number.isFinite(value) ? Math.max(0, Math.min((value / target) * 100, 100)) : 0;
  const strokeWidth = 10;
  const radius = 40; // Relative to viewBox 100
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percentage / 100) * circumference;

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative" style={{ width: size, height: size }}>
        <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 100 100">
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="rgba(255, 255, 255, 0.08)"
            strokeWidth={strokeWidth}
          />
          <motion.circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 1, ease: "easeOut" }}
          />
        </svg>
        {showValue && (
          <motion.div
            className="absolute inset-0 flex items-center justify-center"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <div className="text-center">
              <div className="text-2xl font-bold leading-none" style={{ color }}>{Math.round(percentage)}%</div>
              <div className="text-[10px] uppercase tracking-[1px] text-text-muted font-medium mt-0.5">{label}</div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}