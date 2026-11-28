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
  Menu,
  X,
  Activity,
  Heart,
  Brain,
  Moon,
  Zap,
  Search,
  MessageSquare,
  Users,
  Calculator,
  Video,
} from 'lucide-react';
import { useState, Suspense } from 'react';
import { ProfileSelector } from '@/components/profile/ProfileSelector';

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: Home },
  { name: 'Nutrition', href: '/nutrition', icon: Utensils },
  { name: 'Workouts', href: '/workouts', icon: Dumbbell },
  { name: 'Exercises', href: '/exercises', icon: Activity },
  { name: 'Video Generator', href: '/exercises/video', icon: Video },
  { name: 'Cardio', href: '/cardio', icon: Heart },
  { name: 'Progress', href: '/progress', icon: TrendingUp },
  { name: 'Lifestyle', href: '/lifestyle', icon: Moon },
  { name: 'Coach', href: '/coach', icon: Brain },
  { name: 'Chat', href: '/chat', icon: MessageSquare },
  { name: 'Scanner', href: '/scanner', icon: Search },
  { name: 'Calculators', href: '/tools/calculators', icon: Calculator },
  { name: 'Settings', href: '/settings', icon: Settings },
];

function ProfileSelectorWrapper() {
  return (
    <Suspense fallback={
      <div className="p-4 border-t border-border-primary">
        <div className="flex items-center gap-3 px-3 py-2 bg-slate-800/50 rounded-lg border border-slate-700 animate-pulse">
          <div className="w-8 h-8 rounded-full bg-slate-700"></div>
          <div className="flex-1">
            <div className="h-4 w-24 bg-slate-700 rounded"></div>
            <div className="h-3 w-16 bg-slate-700 rounded mt-1"></div>
          </div>
        </div>
      </div>
    }>
      <ProfileSelector onProfileSwitch={(profileId) => {
        window.location.reload();
      }} />
    </Suspense>
  );
}

export function Sidebar() {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <aside
      className={cn(
        'fixed left-0 top-0 z-40 h-screen bg-bg-secondary border-r border-border-primary transition-all duration-300 flex flex-col',
        isCollapsed ? 'w-20' : 'w-72'
      )}
    >
      <div className="flex h-16 items-center justify-between px-4 border-b border-border-primary">
        {!isCollapsed && (
          <Link href="/dashboard" className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-accent-green flex items-center justify-center">
              <Dumbbell className="w-5 h-5 text-text-inverse" />
            </div>
            <span className="font-bold text-xl text-text-primary">FORGE</span>
          </Link>
        )}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="p-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-tertiary transition-colors"
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? <Menu className="w-5 h-5" /> : <X className="w-5 h-5" />}
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Main navigation">
        {navigation.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
          const Icon = item.icon;

          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200',
                isActive
                  ? 'bg-accent-green-bg border border-accent-green-border text-accent-green'
                  : 'text-text-secondary hover:text-text-primary hover:bg-bg-tertiary',
                isCollapsed && 'justify-center'
              )}
              aria-current={isActive ? 'page' : undefined}
              title={isCollapsed ? item.name : undefined}
            >
              <Icon className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
              {!isCollapsed && <span className="font-medium">{item.name}</span>}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-border-primary">
        {!isCollapsed && (
          <ProfileSelectorWrapper />
        )}
        {isCollapsed && (
          <div className="flex items-center justify-center">
            <button className="p-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-bg-tertiary transition-colors" title="Profiles">
              <Users className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}