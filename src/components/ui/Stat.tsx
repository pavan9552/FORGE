'use client';

interface StatProps {
  value: string | number;
  unit?: string;
  label: string;
  color?: string;
  icon?: React.ReactNode;
  /** Kept for backwards compatibility; stats no longer animate on mount. */
  animationDelay?: number;
  /** Percentage change. Only pass a value computed from real data. */
  trend?: number;
  /** What the trend compares against, e.g. "vs yesterday". Required to show a trend. */
  trendLabel?: string;
}

export function Stat({ value, unit, label, color, icon, trend, trendLabel }: StatProps) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      {icon && (
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
          style={{ backgroundColor: color ? `${color}1f` : 'rgb(255 255 255 / 0.06)', color }}
        >
          {icon}
        </div>
      )}
      <div className="min-w-0">
        <p className="truncate text-[11px] font-medium uppercase tracking-[0.06em] text-text-muted">{label}</p>
        <p className="mt-0.5 truncate text-[22px] font-semibold leading-7 tracking-tight tabular-nums text-text-primary">
          {value}
          {unit && <span className="ml-1 text-[13px] font-medium text-text-muted">{unit}</span>}
        </p>
        {trend !== undefined && Number.isFinite(trend) && trendLabel && (
          <p className="mt-0.5 text-[12px] text-text-muted">
            <span className={trend >= 0 ? 'text-accent-green' : 'text-accent-red'}>
              {trend >= 0 ? '+' : ''}
              {trend}%
            </span>{' '}
            {trendLabel}
          </p>
        )}
      </div>
    </div>
  );
}
