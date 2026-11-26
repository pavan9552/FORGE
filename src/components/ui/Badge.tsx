'use client';

import { HTMLAttributes, forwardRef } from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'green' | 'blue' | 'orange' | 'red' | 'gray' | 'purple';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  dot?: boolean;
}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant = 'default', size = 'md', dot = false, children, ...props }, ref) => {
    const variantStyles = {
      default: 'bg-bg-tertiary text-text-secondary border border-border-primary',
      green: 'bg-accent-green-bg text-accent-green border border-accent-green-border',
      blue: 'bg-accent-blue-bg text-accent-blue border border-accent-blue-border',
      orange: 'bg-accent-orange-bg text-accent-orange border border-accent-orange-border',
      red: 'bg-accent-red-bg text-accent-red border border-accent-red-border',
      gray: 'bg-border-primary text-text-muted border-transparent',
      purple: 'bg-accent-purple-bg text-accent-purple border border-accent-purple-border',
    };

    const sizeStyles = {
      xs: 'px-1.5 py-0 text-[10px]',
      sm: 'px-2 py-0.5 text-xs',
      md: 'px-2.5 py-0.5 text-xs',
      lg: 'px-3 py-1 text-sm',
    };

    return (
      <span
        ref={ref}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full font-medium',
          variantStyles[variant],
          sizeStyles[size],
          className
        )}
        {...props}
      >
        {dot && (
          <span
            className={cn(
              'rounded-full',
              variant === 'green' && 'bg-accent-green',
              variant === 'blue' && 'bg-accent-blue',
              variant === 'orange' && 'bg-accent-orange',
              variant === 'red' && 'bg-accent-red',
              variant === 'gray' && 'bg-border-secondary',
              size === 'sm' && 'w-1.5 h-1.5',
              size === 'md' && 'w-2 h-2',
              size === 'lg' && 'w-2.5 h-2.5'
            )}
          />
        )}
        {children}
      </span>
    );
  }
);

Badge.displayName = 'Badge';