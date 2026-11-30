'use client';

import { Suspense, type ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { BottomNav } from './BottomNav';

/**
 * App shell. Content is offset by the sidebar (240px ≥lg, 72px rail on md)
 * and padded above the mobile tab bar + safe area on small screens. Content
 * width is capped so very wide screens don't stretch layouts.
 *
 * Sidebar/BottomNav read `usePathname()`, which (with cacheComponents) must be
 * inside a Suspense boundary; the fallbacks reserve the same space.
 */
export function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-bg-primary">
      <Suspense
        fallback={
          <>
            <div className="fixed inset-y-0 left-0 z-40 hidden w-60 border-r border-border-primary bg-bg-secondary lg:block" />
            <div className="fixed inset-y-0 left-0 z-40 hidden w-[72px] border-r border-border-primary bg-bg-secondary md:block lg:hidden" />
          </>
        }
      >
        <Sidebar />
      </Suspense>
      <main className="min-w-0 md:pl-[72px] lg:pl-60" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <div className="mx-auto w-full max-w-[1280px] px-4 pb-[calc(var(--mobile-nav-h)+1.5rem)] pt-4 sm:px-6 md:pb-10 md:pt-6 lg:px-8">
          {children}
        </div>
      </main>
      <Suspense
        fallback={<div className="fixed inset-x-0 bottom-0 z-40 h-[var(--mobile-nav-h)] border-t border-border-primary bg-bg-secondary md:hidden" />}
      >
        <BottomNav />
      </Suspense>
    </div>
  );
}
