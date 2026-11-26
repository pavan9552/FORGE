'use client';

import { forwardRef, ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline' | 'default';
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'icon';
  loading?: boolean;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  fullWidth?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      children,
      variant = 'primary',
      size = 'md',
      loading = false,
      icon,
      iconPosition = 'left',
      fullWidth = false,
      className,
      disabled,
      ...props
    },
    ref
  ) => {
    const baseStyles = 'inline-flex items-center justify-center gap-2 font-medium transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary disabled:opacity-50 disabled:cursor-not-allowed';

    const variantStyles = {
      primary: 'bg-accent-green text-text-inverse hover:bg-accent-green-light active:bg-accent-green-dark focus-visible:ring-accent-green',
      secondary: 'bg-bg-tertiary text-text-primary border border-border-primary hover:bg-bg-card-hover hover:border-border-secondary focus-visible:ring-border-primary',
      ghost: 'text-text-secondary hover:text-text-primary hover:bg-bg-tertiary focus-visible:ring-border-primary',
      danger: 'bg-accent-red text-white hover:bg-accent-red-light active:bg-accent-red-dark focus-visible:ring-accent-red',
      outline: 'border-2 border-border-secondary text-text-primary hover:border-border-focus hover:bg-bg-tertiary focus-visible:ring-border-primary',
      default: 'bg-accent-blue text-white hover:bg-accent-blue/90 active:bg-accent-blue-dark focus-visible:ring-accent-blue',
    };

    const sizeStyles = {
      sm: 'px-3 py-1.5 rounded-md text-sm',
      md: 'px-5 py-2.5 rounded-lg text-base',
      lg: 'px-6 py-3 rounded-xl text-lg',
      xl: 'px-8 py-4 rounded-2xl text-xl',
      icon: 'p-2 rounded-lg',
    };

    return (
      <button
        ref={ref}
        className={cn(baseStyles, variantStyles[variant], sizeStyles[size], fullWidth && 'w-full', className)}
        disabled={disabled || loading}
        {...props}
      >
        {loading && (
          <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
        )}
        {!loading && icon && iconPosition === 'left' && <span>{icon}</span>}
        {children}
        {!loading && icon && iconPosition === 'right' && <span>{icon}</span>}
      </button>
    );
  }
);

Button.displayName = 'Button';