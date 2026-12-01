'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutGrid, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ProfileSelector } from '@/components/profile/ProfileSelector';
import { MOBILE_TABS, NAV_SECTIONS, SETTINGS_ITEM, activeHref } from './navigation';
import { SignOutButton } from './SignOutButton';

/**
 * Mobile navigation (<768px): a 5-slot tab bar (4 primary destinations + More).
 * "More" opens a bottom sheet with every destination and the profile switcher.
 */
export function BottomNav() {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const current = activeHref(pathname);
  const tabHrefs = MOBILE_TABS.map((t) => t.href);
  // Tabs use their own matching so e.g. /workouts/session/x highlights "Train".
  const currentTab = activeHref(pathname, tabHrefs);
  // Anything that isn't one of the four tabs lives under "More".
  const moreActive = currentTab === null;

  useEffect(() => setMoreOpen(false), [pathname]);
  useEffect(() => {
    if (!moreOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMoreOpen(false);
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [moreOpen]);

  return (
    <>
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border-primary bg-bg-secondary/95 backdrop-blur-xl md:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        aria-label="Primary"
      >
        <div className="mx-auto grid h-16 max-w-lg grid-cols-5">
          {MOBILE_TABS.map((item) => {
            const Icon = item.icon;
            const active = !moreActive && currentTab === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors focus:outline-none focus-visible:bg-white/[0.04]',
                  active ? 'text-accent-green' : 'text-text-muted active:text-text-secondary',
                )}
              >
                <Icon className="h-[22px] w-[22px]" aria-hidden />
                {item.name}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={moreOpen}
            className={cn(
              'flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors focus:outline-none focus-visible:bg-white/[0.04]',
              moreActive ? 'text-accent-green' : 'text-text-muted',
            )}
          >
            <LayoutGrid className="h-[22px] w-[22px]" aria-hidden />
            More
          </button>
        </div>
      </nav>

      {moreOpen && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="All sections">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-black/60 animate-fade-in" onClick={() => setMoreOpen(false)} />
          <div
            className="absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-2xl border-t border-border-secondary bg-bg-elevated animate-slide-up"
            style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 1rem)' }}
          >
            <div className="sticky top-0 flex items-center justify-between bg-bg-elevated px-5 pb-2 pt-3">
              <span className="mx-auto h-1 w-9 rounded-full bg-white/15" aria-hidden />
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close"
                className="absolute right-3 top-2 inline-flex h-9 w-9 items-center justify-center rounded-full text-text-secondary hover:bg-white/[0.06]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-5 px-4 pb-2">
              {NAV_SECTIONS.map((section, i) => (
                <div key={section.label ?? i}>
                  {section.label && <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-text-muted">{section.label}</p>}
                  <div className="grid grid-cols-3 gap-2">
                    {section.items.map((item) => {
                      const Icon = item.icon;
                      const active = current === item.href;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          aria-current={active ? 'page' : undefined}
                          className={cn(
                            'flex min-h-[72px] flex-col items-center justify-center gap-1.5 rounded-xl border px-2 text-center text-[12px] font-medium transition-colors',
                            active ? 'border-accent-green-border bg-accent-green-bg text-accent-green' : 'border-border-primary bg-white/[0.02] text-text-secondary active:bg-white/[0.06]',
                          )}
                        >
                          <Icon className="h-5 w-5" aria-hidden />
                          <span className="leading-tight">{item.name}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
              <div className="space-y-2 border-t border-border-primary pt-4">
                <Link
                  href={SETTINGS_ITEM.href}
                  className="flex h-11 items-center gap-3 rounded-xl px-3 text-[15px] text-text-secondary hover:bg-white/[0.04]"
                >
                  <SETTINGS_ITEM.icon className="h-5 w-5" aria-hidden /> Settings
                </Link>
                <SignOutButton className="h-11 rounded-xl px-3 text-[15px]" />
                <ProfileSelector onProfileSwitch={() => window.location.reload()} />
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
