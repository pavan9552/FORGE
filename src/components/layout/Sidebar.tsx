'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Dumbbell } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ProfileSelector } from '@/components/profile/ProfileSelector';
import { NAV_SECTIONS, SETTINGS_ITEM, activeHref, type NavItem } from './navigation';
import { SignOutButton } from './SignOutButton';

function NavLink({ item, active, compact }: { item: NavItem; active: boolean; compact: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? 'page' : undefined}
      title={compact ? item.name : undefined}
      className={cn(
        'group flex h-9 items-center gap-3 rounded-lg text-[14px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-green/50',
        compact ? 'w-10 justify-center' : 'px-2.5',
        active ? 'bg-white/[0.07] text-text-primary' : 'text-text-secondary hover:bg-white/[0.04] hover:text-text-primary',
      )}
    >
      <Icon className={cn('h-[18px] w-[18px] shrink-0', active ? 'text-accent-green' : 'text-text-muted group-hover:text-text-secondary')} aria-hidden />
      {!compact && <span className="truncate">{item.name}</span>}
    </Link>
  );
}

/**
 * Desktop navigation.
 *  - ≥1024px: full 240px sidebar with grouped sections.
 *  - 768–1023px: 72px icon rail.
 *  - <768px: hidden (BottomNav + "More" sheet take over).
 */
export function Sidebar() {
  const pathname = usePathname();
  const current = activeHref(pathname);

  const renderNav = (compact: boolean) => (
    <nav className={cn('flex-1 overflow-y-auto overflow-x-hidden', compact ? 'flex flex-col items-center gap-1 py-3' : 'space-y-5 px-3 py-4')} aria-label="Main navigation">
      {NAV_SECTIONS.map((section, i) => (
        <div key={section.label ?? i} className={cn(compact && 'flex flex-col items-center gap-1', compact && i > 0 && 'mt-2 border-t border-white/[0.06] pt-3')}>
          {!compact && section.label && <p className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-text-muted">{section.label}</p>}
          <div className={cn(compact ? 'flex flex-col items-center gap-1' : 'space-y-0.5')}>
            {section.items.map((item) => (
              <NavLink key={item.href} item={item} active={current === item.href} compact={compact} />
            ))}
          </div>
        </div>
      ))}
    </nav>
  );

  const brand = (compact: boolean) => (
    <Link href="/dashboard" className={cn('flex h-14 shrink-0 items-center gap-2.5 focus:outline-none', compact ? 'justify-center' : 'px-5')} aria-label="FORGE home">
      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent-green text-text-inverse">
        <Dumbbell className="h-4 w-4" />
      </span>
      {!compact && <span className="text-[17px] font-semibold tracking-tight text-text-primary">FORGE</span>}
    </Link>
  );

  return (
    <>
      {/* Full sidebar (lg+) */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-border-primary bg-bg-secondary lg:flex">
        {brand(false)}
        {renderNav(false)}
        <div className="space-y-1 border-t border-border-primary p-3">
          <NavLink item={SETTINGS_ITEM} active={current === SETTINGS_ITEM.href} compact={false} />
          <SignOutButton />
          <ProfileSelector onProfileSwitch={() => window.location.reload()} />
        </div>
      </aside>

      {/* Icon rail (md–lg) */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[72px] flex-col items-center border-r border-border-primary bg-bg-secondary md:flex lg:hidden">
        {brand(true)}
        {renderNav(true)}
        <div className="flex flex-col items-center gap-1 border-t border-border-primary py-3">
          <NavLink item={SETTINGS_ITEM} active={current === SETTINGS_ITEM.href} compact />
          <SignOutButton compact />
        </div>
      </aside>
    </>
  );
}
