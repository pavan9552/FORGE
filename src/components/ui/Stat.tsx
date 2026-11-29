'use client';

import { motion } from 'framer-motion';

interface StatProps {
  value: string | number;
  unit?: string;
  label: string;
  color?: string;
  icon?: React.ReactNode;
  animationDelay?: number;
  trend?: number;
}

export function Stat({ value, unit, label, color = '#FFFFFF', icon, animationDelay = 0, trend }: StatProps) {
  return (
    <motion.div
      className="flex flex-col items-start gap-2"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: animationDelay, ease: 'easeOut' }}
    >
      <div className="flex items-start gap-2.5">
        {icon && (
          <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${color}20` }}>
            {icon}
          </div>
        )}
        <div>
          <p className="text-xs text-text-muted uppercase tracking-wider font-medium">{label}</p>
          <motion.p
            className="text-2xl font-bold text-white"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: animationDelay + 0.1 }}
            style={{ color }}
          >
            {value}
            {unit && <span className="text-base font-medium text-text-muted ml-1">{unit}</span>}
          </motion.p>
        </div>
      </div>
      {trend !== undefined && (
        <motion.div
          className="text-xs text-text-muted"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: animationDelay + 0.2 }}
        >
          <span className={trend >= 0 ? 'text-accent-green' : 'text-accent-red'}>
            {trend >= 0 ? '+' : ''}{trend}%
          </span>
          <span className="ml-1">vs yesterday</span>
        </motion.div>
      )}
    </motion.div>
  );
}