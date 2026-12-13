'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { money } from '@/lib/api';
import { useFetch, useSettings, useSocketEvent } from '@/lib/hooks';
import type { Booking } from '@/lib/types';
import { Badge, Stat } from '@/components/ui';

interface Dashboard {
  today: { revenue: number; profit: number; orders: number };
  orderStatus: Record<string, number>;
  tables: Record<string, number>;
  upcomingBookings: number;
}

const PIPELINE = [
  { key: 'pending', label: 'Need approval', icon: '⏳', tone: 'from-amber-400 to-orange-500', soft: 'bg-amber-50 text-amber-700' },
  { key: 'accepted', label: 'Accepted', icon: '📋', tone: 'from-sky-400 to-blue-500', soft: 'bg-sky-50 text-sky-700' },
  { key: 'preparing', label: 'Cooking', icon: '🔥', tone: 'from-violet-400 to-purple-500', soft: 'bg-violet-50 text-violet-700' },
  { key: 'ready', label: 'Ready', icon: '🔔', tone: 'from-emerald-400 to-green-500', soft: 'bg-emerald-50 text-emerald-700' },
  { key: 'served', label: 'Served', icon: '🍽️', tone: 'from-teal-400 to-cyan-500', soft: 'bg-teal-50 text-teal-700' },
] as const;

const TABLE_STATES = [
  { key: 'available', label: 'Available', color: 'bg-emerald-500' },
  { key: 'occupied', label: 'Occupied', color: 'bg-rose-500' },
  { key: 'reserved', label: 'Reserved', color: 'bg-amber-400' },
] as const;

const QUICK = [
  { href: '/pos', icon: '🖥️', label: 'Open POS' },
  { href: '/kitchen', icon: '👨‍🍳', label: 'Kitchen' },
  { href: '/admin/menu', icon: '🍽️', label: 'Edit menu' },
  { href: '/admin/reports', icon: '📈', label: 'Reports' },
];

export default function AdminDashboard() {
  const { currency } = useSettings();
  const dayStart = useMemo(() => new Date(new Date().setHours(0, 0, 0, 0)).toISOString(), []);
  const dash = useFetch<Dashboard | null>(`/reports/dashboard?dayStart=${dayStart}`, null);
  const bookings = useFetch<Booking[]>('/bookings?upcoming=true', []);
  useSocketEvent('orders:changed', () => dash.reload());
  useSocketEvent('tables:changed', () => dash.reload());

  const d = dash.data;
  const os = d?.orderStatus ?? {};
  const tableTotal = TABLE_STATES.reduce((a, s) => a + (d?.tables[s.key] ?? 0), 0);
  const occupancy = tableTotal ? Math.round(((d?.tables.occupied ?? 0) / tableTotal) * 100) : 0;
  const activeOrders = PIPELINE.reduce((a, s) => a + (os[s.key] ?? 0), 0);

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Hero */}
      <div className="relative animate-fade-up overflow-hidden rounded-2xl bg-ink-900 p-4 text-white shadow-lift sm:p-6">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-brand-600/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-amber-400/20 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-amber-300">
              {new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </div>
            <h1 className="mt-1 font-display text-2xl font-bold sm:text-3xl">Today at a glance</h1>
            <p className="mt-2 max-w-md text-sm text-slate-400">
              {activeOrders > 0 ? `${activeOrders} active order${activeOrders === 1 ? '' : 's'} on the floor right now.` : 'The floor is quiet. No active orders right now.'}
              {(os.pending ?? 0) > 0 && <span className="font-semibold text-amber-300"> {os.pending} waiting for your approval.</span>}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {QUICK.map((q) => (
              <Link
                key={q.href}
                href={q.href}
                className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold backdrop-blur sm:text-sm transition hover:bg-white/10"
              >
                <span>{q.icon}</span> {q.label}
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat label="Today's sales" value={money(d?.today.revenue, currency)} tone="orange" icon="💰" />
        <Stat label="Gross profit" value={money(d?.today.profit, currency)} tone="green" icon="📈" hint="Sales − tax − food cost" />
        <Stat label="Paid orders" value={d?.today.orders ?? 0} icon="🧾" />
        <Stat label="Upcoming bookings" value={d?.upcomingBookings ?? 0} tone="blue" icon="📅" />
      </div>

      <div className="grid gap-3 sm:gap-4 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="section-title">Live order pipeline</h2>
              <p className="text-xs text-slate-500">Updates in real time as orders move through the kitchen</p>
            </div>
            <Link href="/admin/orders" className="text-sm font-semibold text-brand-600 hover:text-brand-700">
              Manage →
            </Link>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 sm:gap-3">
            {PIPELINE.map((s, i) => {
              const n = os[s.key] ?? 0;
              const alert = s.key === 'pending' && n > 0;
              return (
                <div
                  key={s.key}
                  className={`relative overflow-hidden rounded-xl border p-2.5 transition sm:p-3 ${
                    alert ? 'border-amber-300 bg-amber-50 ring-4 ring-amber-100' : 'border-slate-100 bg-slate-50/60'
                  }`}
                >
                  <div className={`mb-2 flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br text-sm shadow-sm ${s.tone}`}>{s.icon}</div>
                  <div className="font-display text-2xl font-bold text-slate-900">{n}</div>
                  <div className="mt-0.5 text-xs font-medium text-slate-500">{s.label}</div>
                  {alert && <span className="absolute right-3 top-3 h-2.5 w-2.5 animate-ping rounded-full bg-amber-500" />}
                  {i < PIPELINE.length - 1 && <span className="absolute -right-2 top-1/2 hidden -translate-y-1/2 text-slate-300 sm:block">›</span>}
                </div>
              );
            })}
          </div>
        </div>

        <div className="card">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="section-title">Floor occupancy</h2>
            <Link href="/admin/tables" className="text-sm font-semibold text-brand-600 hover:text-brand-700">
              Tables →
            </Link>
          </div>
          <div className="flex items-center gap-5">
            <div
              className="relative flex h-24 w-24 shrink-0 items-center justify-center rounded-full"
              style={{ background: `conic-gradient(#f43f5e ${occupancy * 3.6}deg, #f1f5f9 0deg)` }}
            >
              <div className="flex h-[4.5rem] w-[4.5rem] flex-col items-center justify-center rounded-full bg-white">
                <span className="font-display text-2xl font-bold text-slate-900">{occupancy}%</span>
                <span className="text-[10px] uppercase tracking-wider text-slate-400">occupied</span>
              </div>
            </div>
            <div className="flex-1 space-y-3">
              {TABLE_STATES.map((s) => (
                <div key={s.key} className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 text-slate-600">
                    <span className={`h-2.5 w-2.5 rounded-full ${s.color}`} />
                    {s.label}
                  </span>
                  <b className="font-display text-slate-900">{d?.tables[s.key] ?? 0}</b>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-5 flex h-2 overflow-hidden rounded-full bg-slate-100">
            {TABLE_STATES.map((s) => (
              <div key={s.key} className={s.color} style={{ width: `${tableTotal ? ((d?.tables[s.key] ?? 0) / tableTotal) * 100 : 0}%` }} />
            ))}
          </div>
        </div>
      </div>

      <div className="card p-0">
        <div className="flex items-center justify-between px-4 py-3">
          <div>
            <h2 className="section-title">Upcoming bookings</h2>
            <p className="text-xs text-slate-500">Reservations, parties and events</p>
          </div>
          <Link href="/admin/bookings" className="text-sm font-semibold text-brand-600 hover:text-brand-700">
            All bookings →
          </Link>
        </div>
        {bookings.data.length === 0 ? (
          <p className="px-5 pb-6 text-sm text-slate-500">No upcoming bookings.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Type</th>
                  <th>Customer</th>
                  <th>Guests</th>
                  <th>Table</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {bookings.data.slice(0, 8).map((b) => {
                  const dt = new Date(b.date);
                  return (
                    <tr key={b._id}>
                      <td className="whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 flex-col items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                            <span className="text-[9px] font-bold uppercase leading-none">{dt.toLocaleDateString(undefined, { month: 'short' })}</span>
                            <span className="font-display text-sm font-bold leading-tight">{dt.getDate()}</span>
                          </div>
                          <span className="text-slate-600">{b.time}</span>
                        </div>
                      </td>
                      <td className="font-medium capitalize text-slate-900">{b.type === 'event' ? b.event?.title ?? 'Event' : b.type}</td>
                      <td>
                        <div className="font-medium text-slate-900">{b.customerName}</div>
                        <div className="text-xs text-slate-500">{b.phone}</div>
                      </td>
                      <td>👥 {b.guests}</td>
                      <td>{b.table ? `Table ${b.table.number}` : '—'}</td>
                      <td>
                        <Badge value={b.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
