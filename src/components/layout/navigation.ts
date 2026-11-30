import {
  Activity,
  BarChart3,
  Brain,
  Calculator,
  Camera,
  Clapperboard,
  Dumbbell,
  Footprints,
  Home,
  MessageSquare,
  Moon,
  ScanLine,
  Settings,
  TrendingUp,
  Utensils,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  name: string;
  href: string;
  icon: LucideIcon;
}

export interface NavSection {
  label: string | null;
  items: NavItem[];
}

/** Single source of truth for app navigation (sidebar, rail, mobile sheet). */
export const NAV_SECTIONS: NavSection[] = [
  { label: null, items: [{ name: 'Today', href: '/dashboard', icon: Home }] },
  {
    label: 'Train',
    items: [
      { name: 'Workouts', href: '/workouts', icon: Dumbbell },
      { name: 'Exercises', href: '/exercises', icon: Activity },
      { name: 'Video Studio', href: '/exercises/video', icon: Clapperboard },
      { name: 'Cardio', href: '/cardio', icon: Footprints },
    ],
  },
  {
    label: 'Fuel',
    items: [
      { name: 'Nutrition', href: '/nutrition', icon: Utensils },
      { name: 'Scanner', href: '/scanner', icon: ScanLine },
    ],
  },
  {
    label: 'Body',
    items: [
      { name: 'Progress', href: '/progress', icon: TrendingUp },
      { name: 'Photos', href: '/photos', icon: Camera },
      { name: 'Recovery', href: '/lifestyle', icon: Moon },
    ],
  },
  {
    label: 'Insights',
    items: [
      { name: 'Analytics', href: '/analytics', icon: BarChart3 },
      { name: 'Coach', href: '/coach', icon: Brain },
      { name: 'Assistant', href: '/chat', icon: MessageSquare },
    ],
  },
  { label: 'Tools', items: [{ name: 'Calculators', href: '/tools/calculators', icon: Calculator }] },
];

export const SETTINGS_ITEM: NavItem = { name: 'Settings', href: '/settings', icon: Settings };

/** Primary destinations shown in the mobile tab bar (plus a "More" sheet). */
export const MOBILE_TABS: NavItem[] = [
  { name: 'Today', href: '/dashboard', icon: Home },
  { name: 'Train', href: '/workouts', icon: Dumbbell },
  { name: 'Fuel', href: '/nutrition', icon: Utensils },
  { name: 'Assistant', href: '/chat', icon: MessageSquare },
];

const ALL_HREFS = [...NAV_SECTIONS.flatMap((s) => s.items.map((i) => i.href)), SETTINGS_ITEM.href];

/**
 * The single nav href that best matches the current path (longest prefix),
 * so "/exercises/video" highlights Video Studio but not Exercises.
 */
export function activeHref(pathname: string, hrefs: string[] = ALL_HREFS): string | null {
  let best: string | null = null;
  for (const h of hrefs) {
    if (pathname === h || pathname.startsWith(`${h}/`)) {
      if (!best || h.length > best.length) best = h;
    }
  }
  return best;
}
