'use client';

import { ReactNode, Suspense } from 'react';
import { Sidebar } from './Sidebar';
import { BottomNav } from './BottomNav';
import { cn } from '@/lib/utils';

interface DashboardLayoutProps {
  children: ReactNode;
}

function SidebarWrapper() {
  return (
    <Suspense fallback={<div className="fixed left-0 top-0 z-40 h-screen bg-bg-secondary border-r border-border-primary w-72" />}>
      <Sidebar />
    </Suspense>
  );
}

function BottomNavWrapper() {
  return (
    <Suspense fallback={<nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-bg-secondary border-t border-border-primary" />}>
      <BottomNav />
    </Suspense>
  );
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  return (
    <div className="min-h-screen bg-bg-primary">
      <SidebarWrapper />
      <main className={cn('transition-all duration-300', 'md:ml-72', 'pb-20 md:pb-0')}>
        {children}
      </main>
      <BottomNavWrapper />
    </div>
  );
}