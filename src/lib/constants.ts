export const COLORS = {
  // Background surfaces
  bg: {
    primary: '#0A0A0A',
    secondary: '#111111',
    tertiary: '#1A1A1A',
    card: '#141414',
    cardHover: '#1C1C1C',
  },
  // Borders
  border: {
    primary: '#2A2A2A',
    secondary: '#333333',
    focus: '#00D47E',
  },
  // Text
  text: {
    primary: '#FFFFFF',
    secondary: '#A3A3A3',
    muted: '#737373',
    inverse: '#0A0A0A',
  },
  // Accent colors
  accent: {
    green: {
      primary: '#00D47E',
      light: '#22E88A',
      dark: '#00B86B',
      bg: 'rgba(0, 212, 126, 0.1)',
      border: 'rgba(0, 212, 126, 0.3)',
    },
    blue: {
      primary: '#00A3FF',
      light: '#33B8FF',
      dark: '#008CE6',
      bg: 'rgba(0, 163, 255, 0.1)',
      border: 'rgba(0, 163, 255, 0.3)',
    },
    orange: {
      primary: '#FF8C00',
      light: '#FF9F33',
      dark: '#E67E00',
      bg: 'rgba(255, 140, 0, 0.1)',
      border: 'rgba(255, 140, 0, 0.3)',
    },
    red: {
      primary: '#FF4444',
      light: '#FF6666',
      dark: '#E63333',
      bg: 'rgba(255, 68, 68, 0.1)',
      border: 'rgba(255, 68, 68, 0.3)',
    },
  },
} as const;

export const SPACING = {
  xs: '0.25rem',
  sm: '0.5rem',
  md: '1rem',
  lg: '1.5rem',
  xl: '2rem',
  '2xl': '3rem',
  '3xl': '4rem',
} as const;

export const RADIUS = {
  sm: '0.375rem',
  md: '0.5rem',
  lg: '0.75rem',
  xl: '1rem',
  '2xl': '1.5rem',
  full: '9999px',
} as const;

export const TYPOGRAPHY = {
  fontFamily: {
    sans: '"Inter", "SF Pro Display", -apple-system, BlinkMacSystemFont, sans-serif',
    mono: '"JetBrains Mono", "Fira Code", monospace',
  },
  fontSize: {
    xs: '0.75rem',
    sm: '0.875rem',
    base: '1rem',
    lg: '1.125rem',
    xl: '1.25rem',
    '2xl': '1.5rem',
    '3xl': '1.875rem',
    '4xl': '2.25rem',
    '5xl': '3rem',
  },
  fontWeight: {
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  },
  lineHeight: {
    tight: '1.1',
    normal: '1.5',
    relaxed: '1.75',
  },
} as const;

export const SHADOWS = {
  sm: '0 1px 2px 0 rgba(0, 0, 0, 0.3)',
  md: '0 4px 6px -1px rgba(0, 0, 0, 0.4), 0 2px 4px -2px rgba(0, 0, 0, 0.3)',
  lg: '0 10px 15px -3px rgba(0, 0, 0, 0.4), 0 4px 6px -4px rgba(0, 0, 0, 0.3)',
  xl: '0 20px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.4)',
  glow: {
    green: '0 0 20px rgba(0, 212, 126, 0.3)',
    blue: '0 0 20px rgba(0, 163, 255, 0.3)',
    orange: '0 0 20px rgba(255, 140, 0, 0.3)',
  },
} as const;

export const TRANSITIONS = {
  fast: '150ms ease-out',
  normal: '250ms ease-out',
  slow: '350ms ease-out',
} as const;

export const Z_INDEX = {
  dropdown: 100,
  modal: 200,
  toast: 300,
  tooltip: 400,
} as const;

export const BREAKPOINTS = {
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  '2xl': '1536px',
} as const;

export const EXERCISE_CATEGORIES = [
  'chest',
  'back',
  'legs',
  'shoulders',
  'arms',
  'core',
  'cardio',
] as const;

export const MEAL_TYPES = [
  'breakfast',
  'lunch',
  'dinner',
  'snack',
  'pre_workout',
  'post_workout',
] as const;

export const PROGRESS_PHOTO_TYPES = [
  'front',
  'side',
  'back',
  'pose',
] as const;

export const MEASUREMENT_FIELDS = [
  'weight',
  'bodyFat',
  'muscleMass',
  'chest',
  'waist',
  'hips',
  'bicep',
  'thigh',
  'calf',
  'neck',
  'forearm',
  'shoulder',
] as const;