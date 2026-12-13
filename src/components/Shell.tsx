'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAuth, useRequireRole, useSocketConnected } from '@/lib/hooks';
import type { Role } from '@/lib/types';
import { Loading } from './ui';

export interface NavItem {
  href: string;
  label: string;
  icon: string;
  group?: string;
}

export const ADMIN_NAV: NavItem[] = [
  { href: '/admin', label: 'Dashboard', icon: '📊', group: 'Overview' },
  { href: '/admin/orders', label: 'Orders', icon: '🧾', group: 'Overview' },
  { href: '/admin/reports', label: 'Profit Reports', icon: '📈', group: 'Overview' },
  { href: '/admin/menu', label: 'Menu & Pricing', icon: '🍽️', group: 'Manage' },
  { href: '/admin/tables', label: 'Tables', icon: '🪑', group: 'Manage' },
  { href: '/admin/staff', label: 'Staff', icon: '👥', group: 'Manage' },
  { href: '/admin/bookings', label: 'Bookings', icon: '📅', group: 'Manage' },
  { href: '/admin/events', label: 'Events & BBQ', icon: '🔥', group: 'Manage' },
  { href: '/admin/expenses', label: 'Expenses', icon: '💸', group: 'Manage' },
  { href: '/admin/settings', label: 'Settings', icon: '⚙️', group: 'Manage' },
  { href: '/pos', label: 'Open POS', icon: '🖥️', group: 'Floor' },
  { href: '/kitchen', label: 'Kitchen Monitor', icon: '👨‍🍳', group: 'Floor' },
];

export const POS_NAV: NavItem[] = [
  { href: '/pos', label: 'New Order', icon: '➕', group: 'Point of sale' },
  { href: '/pos/orders', label: 'Active Orders & Billing', icon: '🧾', group: 'Point of sale' },
  { href: '/pos/bookings', label: 'Bookings', icon: '📅', group: 'Point of sale' },
];

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

function Clock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);
  if (!now) return null;
  return (
    <span className="tabular-nums">
      {now.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })} ·{' '}
      {now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
    </span>
  );
}

export function LiveBadge({ dark }: { dark?: boolean }) {
  const live = useSocketConnected();
  const tone = live
    ? dark
      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
      : 'border-emerald-200 bg-emerald-50 text-emerald-700'
    : dark
      ? 'border-white/10 bg-white/5 text-slate-400'
      : 'border-slate-200 bg-white text-slate-500';
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${tone}`}>
      <span className="relative flex h-2 w-2">
        {live && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />}
        <span className={`relative inline-flex h-2 w-2 rounded-full ${live ? 'bg-emerald-500' : 'bg-slate-400'}`} />
      </span>
      {live ? 'Live' : 'Connecting…'}
    </span>
  );
}

export function Shell({ roles, nav, children }: { roles: Role[]; nav: NavItem[]; children: React.ReactNode }) {
  const { ready, user } = useRequireRole(roles);
  const { logout } = useAuth();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  if (!ready) return <Loading />;

  const items: NavItem[] =
    user?.role === 'admin' && nav === POS_NAV ? [...POS_NAV, { href: '/admin', label: 'Back to Admin', icon: '↩️', group: 'Admin' }] : nav;
  const groups = Array.from(new Set(items.map((i) => i.group ?? '')));
  const current = items.find((n) => n.href === pathname) ?? items.find((n) => n.href !== '/admin' && n.href !== '/pos' && pathname.startsWith(n.href));
  const initials = (user?.name ?? '?')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen md:flex">
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 flex w-60 transform flex-col bg-ink-900 text-slate-300 transition-transform duration-300 md:sticky md:top-0 md:h-screen md:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* warm glow */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-brand-600/20 to-transparent" />

        <div className="relative flex items-center gap-3 px-4 py-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-brand-600 text-xl shadow-glow">🍴</div>
          <div>
            <div className="font-display text-lg font-bold leading-tight text-white">RestoManager</div>
            <div className="text-[11px] text-slate-400">Restaurant suite</div>
          </div>
        </div>

        <nav className="relative flex-1 space-y-4 overflow-y-auto px-2.5 pb-3">
          {groups.map((g) => (
            <div key={g}>
              {g && <div className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">{g}</div>}
              <div className="space-y-0.5">
                {items
                  .filter((n) => (n.group ?? '') === g)
                  .map((n) => {
                    const active = n === current;
                    return (
                      <Link
                        key={n.href}
                        href={n.href}
                        onClick={() => setOpen(false)}
                        className={`group relative flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition ${
                          active ? 'bg-white/[0.08] text-white' : 'hover:bg-white/[0.04] hover:text-white'
                        }`}
                      >
                        {active && <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-gradient-to-b from-amber-400 to-brand-600" />}
                        <span
                          className={`flex h-7 w-7 items-center justify-center rounded-md text-sm transition ${
                            active ? 'bg-gradient-to-br from-amber-400 to-brand-600 shadow-glow' : 'bg-white/[0.04] group-hover:bg-white/[0.08]'
                          }`}
                        >
                          {n.icon}
                        </span>
                        {n.label}
                      </Link>
                    );
                  })}
              </div>
            </div>
          ))}
        </nav>

        <div className="relative m-3 rounded-2xl border border-white/5 bg-white/[0.04] p-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-slate-600 to-slate-800 text-sm font-bold text-white ring-2 ring-white/10">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-white">{user?.name}</div>
              <div className="text-xs capitalize text-slate-400">{user?.role}</div>
            </div>
            <button
              onClick={logout}
              title="Log out"
              className="rounded-lg px-2 py-1 text-xs font-semibold text-brand-400 transition hover:bg-white/5 hover:text-brand-300"
            >
              Log out
            </button>
          </div>
        </div>
      </aside>

      {open && <div className="fixed inset-0 z-30 bg-slate-900/50 backdrop-blur-sm md:hidden" onClick={() => setOpen(false)} />}

      <main className="min-w-0 flex-1">
        <header className="no-print sticky top-0 z-20 flex items-center gap-3 border-b border-slate-200/70 bg-[#f6f5f3]/80 px-3 py-2 backdrop-blur-md sm:px-4 lg:px-6">
          <button
            onClick={() => setOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-lg md:hidden"
            aria-label="Menu"
          >
            ☰
          </button>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-slate-900">
              {greeting()}, {user?.name?.split(' ')[0]} 👋
            </div>
            <div className="hidden text-xs text-slate-500 sm:block">
              {current ? `${current.icon} ${current.label}` : 'RestoManager'}
            </div>
          </div>
          <div className="ml-auto flex items-center gap-3 text-xs text-slate-500">
            <span className="hidden sm:inline-flex">
              <LiveBadge />
            </span>
            <span className="hidden rounded-full border border-slate-200 bg-white px-3 py-1 font-medium text-slate-600 md:inline">
              <Clock />
            </span>
          </div>
        </header>
        <div className="mx-auto max-w-[1600px] animate-fade-up p-3 sm:p-4 lg:p-6">{children}</div>
      </main>
    </div>
  );
}
