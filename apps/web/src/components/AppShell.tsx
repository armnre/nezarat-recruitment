import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import * as D from '@radix-ui/react-dialog';
import { GraduationCap, LogOut, Menu, X, type LucideIcon } from 'lucide-react';
import { useLogout, useMe } from '../lib/auth';
import { cn, fa } from '../lib/format';
import { Avatar } from './ui';
import { NotificationBell } from './NotificationBell';

export type NavItem = { to: string; label: string; icon: LucideIcon; end?: boolean; section?: string };

function Brand({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="flex items-center gap-3 px-5 py-5">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground shadow-sm"><GraduationCap className="h-6 w-6" /></div>
      <div className="min-w-0 leading-tight"><div className="truncate text-[15px] font-bold text-white">{title}</div><div className="mt-0.5 truncate text-xs text-sidebar-foreground/70">{subtitle}</div></div>
    </div>
  );
}

function SidebarBody({ nav, title, subtitle, roleLabel, headerExtra }: { nav: NavItem[]; title: string; subtitle: string; roleLabel: string; headerExtra?: React.ReactNode }) {
  const { data: me } = useMe();
  const logout = useLogout();
  const name = me?.fullName || fa(me?.mobile ?? '') || me?.email || '';
  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <Brand title={title} subtitle={subtitle} />
      {headerExtra}
      <div className="mx-5 mb-3 h-px bg-white/10" />
      <nav className="flex-1 space-y-1 overflow-y-auto px-3" aria-label="منوی اصلی">
        {nav.map((n) => (
          <div key={n.to}>
          {n.section && <div className="px-3 pb-1.5 pt-4 text-[11px] font-medium tracking-wide text-sidebar-foreground/50 first:pt-1">{n.section}</div>}
          <NavLink to={n.to} end={n.end}
            className={({ isActive }) => cn('group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors',
              isActive ? 'bg-white/10 font-medium text-white' : 'text-sidebar-foreground/75 hover:bg-white/5 hover:text-white')}>
            {({ isActive }) => (<>
              {isActive && <span className="absolute inset-y-2 right-0 w-[3px] rounded-l-full bg-accent" />}
              <n.icon className={cn('h-[18px] w-[18px]', isActive ? 'text-accent' : 'opacity-80')} />{n.label}
            </>)}
          </NavLink>
          </div>
        ))}
      </nav>
      <div className="m-3 rounded-xl bg-white/5 p-3">
        <div className="flex items-center gap-3">
          <Avatar name={me?.fullName} className="bg-accent/90 text-accent-foreground" />
          <div className="min-w-0 flex-1"><div className="truncate text-sm font-medium text-white">{name}</div><div className="truncate text-xs text-sidebar-foreground/60">{roleLabel}</div></div>
          <NotificationBell dark />
          <button onClick={logout} className="rounded-lg p-2 text-sidebar-foreground/70 transition-colors hover:bg-white/10 hover:text-white" aria-label="خروج" title="خروج"><LogOut className="h-4 w-4" /></button>
        </div>
      </div>
    </div>
  );
}

/** پوستهٔ مشترک همهٔ پنل‌ها: نوار کناری ثابت در دسکتاپ و کشوی منو در موبایل. */
function MobileTabs({ nav }: { nav: NavItem[] }) {
  return (
    <nav aria-label="منوی پایین" className="fixed inset-x-0 bottom-0 z-30 border-t bg-card/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_-8px_hsl(var(--foreground)/0.15)] backdrop-blur lg:hidden">
      <div className="mx-auto grid max-w-md" style={{ gridTemplateColumns: `repeat(${nav.length}, minmax(0, 1fr))` }}>
        {nav.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end}
            className={({ isActive }) => cn('relative flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors', isActive ? 'text-primary' : 'text-muted-foreground active:text-foreground')}>
            {({ isActive }) => (<>
              {isActive && <span className="absolute top-0 h-[3px] w-8 rounded-b-full bg-primary" />}
              <span className={cn('flex h-8 w-12 items-center justify-center rounded-full transition-colors', isActive && 'bg-primary/10')}><n.icon className="h-5 w-5" /></span>
              <span className="truncate">{n.label}</span>
            </>)}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

export function AppShell({ nav, title, subtitle, roleLabel, headerExtra, mobileTabs }: { nav: NavItem[]; title: string; subtitle: string; roleLabel: string; headerExtra?: React.ReactNode; mobileTabs?: NavItem[] }) {
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useEffect(() => { setOpen(false); window.scrollTo({ top: 0 }); }, [loc.pathname]);
  useEffect(() => {
    const match = [...nav].sort((a, b) => b.to.length - a.to.length).find((n) => (n.end ? loc.pathname === n.to : loc.pathname.startsWith(n.to)));
    document.title = match ? `${match.label} · ${title}` : title;
  }, [loc.pathname, nav, title]);
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[264px_1fr]">
      <a href="#main" className="sr-only z-[70] rounded-lg bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:right-4 focus:top-4">پرش به محتوای اصلی</a>
      <aside className="hidden lg:sticky lg:top-0 lg:block lg:h-screen"><SidebarBody nav={nav} title={title} subtitle={subtitle} roleLabel={roleLabel} headerExtra={headerExtra} /></aside>
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-card/90 px-4 backdrop-blur lg:hidden">
        <D.Root open={open} onOpenChange={setOpen}>
          <D.Trigger className="-mr-1 rounded-lg p-2 hover:bg-muted" aria-label="منو"><Menu className="h-5 w-5" /></D.Trigger>
          <D.Portal>
            <D.Overlay className="animate-fade fixed inset-0 z-40 bg-foreground/50" />
            <D.Content dir="rtl" aria-describedby={undefined} className="fixed inset-y-0 right-0 z-50 w-[280px] max-w-[85vw] shadow-elevated" style={{ animation: 'enter .2s ease-out' }}>
              <D.Title className="sr-only">منو</D.Title>
              <D.Close className="absolute left-3 top-6 z-10 rounded-lg p-1.5 text-sidebar-foreground hover:bg-white/10" aria-label="بستن"><X className="h-5 w-5" /></D.Close>
              <SidebarBody nav={nav} title={title} subtitle={subtitle} roleLabel={roleLabel} headerExtra={headerExtra} />
            </D.Content>
          </D.Portal>
        </D.Root>
        <GraduationCap className="h-6 w-6 text-primary" />
        <span className="min-w-0 flex-1 truncate font-bold">{title}</span>
        <NotificationBell />
      </header>
      <main id="main" tabIndex={-1} className={cn('min-w-0 px-4 py-5 sm:px-6 lg:px-10 lg:py-9', mobileTabs && 'pb-28 lg:pb-9')}><div key={loc.pathname} className="animate-in mx-auto max-w-6xl"><Outlet /></div></main>
      {mobileTabs && <MobileTabs nav={mobileTabs} />}
    </div>
  );
}
