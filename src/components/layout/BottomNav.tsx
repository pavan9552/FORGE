'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import {
  Home,
  Dumbbell,
  Utensils,
  TrendingUp,
  Camera,
  Settings,
  Activity,
  Heart,
  Brain,
  Moon,
  Search,
  MessageSquare,
} from 'lucide-react';

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: Home },
  { name: 'Nutrition', href: '/nutrition', icon: Utensils },
  { name: 'Workouts', href: '/workouts', icon: Dumbbell },
  { name: 'Exercises', href: '/exercises', icon: Activity },
  { name: 'Cardio', href: '/cardio', icon: Heart },
  { name: 'Progress', href: '/progress', icon: TrendingUp },
  { name: 'Lifestyle', href: '/lifestyle', icon: Moon },
  { name: 'Coach', href: '/coach', icon: Brain },
  { name: 'Chat', href: '/chat', icon: MessageSquare },
  { name: 'Scanner', href: '/scanner', icon: Search },
  { name: 'Settings', href: '/settings', icon: Settings },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-bg-secondary border-t border-border-primary"
      aria-label="Bottom navigation"
    >
      <div className="grid grid-cols-4 gap-1 px-2 py-2">
        {navigation.slice(0, 4).map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
          const Icon = item.icon;

          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                'flex flex-col items-center gap-1 px-3 py-2.5 rounded-xl transition-all duration-200',
                isActive
                  ? 'bg-accent-green-bg text-accent-green'
                  : 'text-text-secondary active:text-text-primary'
              )}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon className="w-6 h-6" aria-hidden="true" />
              <span className="text-xs font-medium">{item.name}</span>
            </Link>
          );
        })}
      </div>
      <div className="grid grid-cols-4 gap-1 px-2 py-2">
        {navigation.slice(4, 8).map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
          const Icon = item.icon;

          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                'flex flex-col items-center gap-1 px-3 py-2.5 rounded-xl transition-all duration-200',
                isActive
                  ? 'bg-accent-green-bg text-accent-green'
                  : 'text-text-secondary active:text-text-primary'
              )}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon className="w-6 h-6" aria-hidden="true" />
              <span className="text-xs font-medium">{item.name}</span>
            </Link>
          );
        })}
      </div>
      <div className="grid grid-cols-3 gap-1 px-2 pb-2">
        {navigation.slice(8).map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
          const Icon = item.icon;

          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                'flex flex-col items-center gap-1 px-2 py-2.5 rounded-xl transition-all duration-200',
                isActive
                  ? 'bg-accent-green-bg text-accent-green'
                  : 'text-text-secondary active:text-text-primary'
              )}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span className="text-xs font-medium">{item.name}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}