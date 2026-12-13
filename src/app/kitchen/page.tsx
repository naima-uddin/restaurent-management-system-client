'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { beep, useAuth, useFetch, useRequireRole, useSocketEvent } from '@/lib/hooks';
import type { Order } from '@/lib/types';
import { Loading } from '@/components/ui';
import { LiveBadge } from '@/components/Shell';

const COLUMNS = [
  {
    status: 'accepted', title: 'New orders', next: 'preparing', action: '▶ Start cooking', empty: '📋',
    dot: 'bg-sky-400', pill: 'bg-sky-500/15 text-sky-300', bar: 'from-sky-400 to-blue-600',
    btn: 'bg-gradient-to-b from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700',
  },
  {
    status: 'preparing', title: 'Cooking', next: 'ready', action: '✓ Mark ready', empty: '🔥',
    dot: 'bg-amber-400 animate-pulse', pill: 'bg-amber-500/15 text-amber-300', bar: 'from-amber-400 to-brand-600',
    btn: 'bg-gradient-to-b from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700',
  },
  {
    status: 'ready', title: 'Ready for pickup', next: null, action: '', empty: '🔔',
    dot: 'bg-emerald-400', pill: 'bg-emerald-500/15 text-emerald-300', bar: 'from-emerald-400 to-teal-500', btn: '',
  },
] as const;

function Elapsed({ since }: { since?: string }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(t);
  }, []);
  if (!since) return null;
  const mins = Math.floor((now - new Date(since).getTime()) / 60000);
  return (
    <span className={`font-mono text-sm font-bold tabular-nums ${mins >= 20 ? 'animate-pulse text-rose-400' : mins >= 10 ? 'text-amber-300' : 'text-emerald-300'}`}>
      ⏱ {mins} min
    </span>
  );
}

export default function KitchenPage() {
  const { ready, user } = useRequireRole(['kitchen', 'admin']);
  const { logout } = useAuth();
  const { data, reload } = useFetch<Order[]>(ready ? '/orders?status=accepted,preparing,ready' : null, []);
  const [err, setErr] = useState('');

  useSocketEvent('orders:changed', (p: { event?: string }) => {
    if (p?.event === 'accepted') beep();
    reload();
  });

  if (!ready) return <Loading />;

  const move = async (o: Order, status: string) => {
    try {
      setErr('');
      await api(`/orders/${o._id}/status`, { method: 'PATCH', body: { status } });
      reload();
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  const orders = [...data].sort((a, b) => new Date(a.acceptedAt ?? a.createdAt).getTime() - new Date(b.acceptedAt ?? b.createdAt).getTime());

  return (
    <div className="relative min-h-screen overflow-hidden bg-ink-900 p-3 text-white sm:p-4 lg:p-5">
      <div className="pointer-events-none absolute -left-40 -top-40 h-96 w-96 rounded-full bg-brand-600/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 right-0 h-96 w-96 rounded-full bg-violet-600/10 blur-3xl" />

      <header className="relative mb-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-brand-600 text-xl shadow-glow">👨‍🍳</div>
          <div>
            <h1 className="font-display text-xl font-bold sm:text-2xl">Kitchen Monitor</h1>
            <div className="text-sm text-slate-400">
              {new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })} · {user?.name}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <LiveBadge dark />
          {user?.role === 'admin' && (
            <Link href="/admin" className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 font-semibold transition hover:bg-white/10">
              ↩ Admin
            </Link>
          )}
          <button onClick={logout} className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 font-semibold text-brand-400 transition hover:bg-white/10">
            Log out
          </button>
        </div>
      </header>
      {err && <div className="relative mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-200">⚠️ {err}</div>}
      <div className="relative grid gap-3 md:grid-cols-3 lg:gap-4">
        {COLUMNS.map((col) => {
          const list = orders.filter((o) => o.status === col.status);
          return (
            <section key={col.status} className="rounded-2xl border border-white/5 bg-white/[0.03] p-2.5 backdrop-blur sm:p-3">
              <h2 className="mb-3 flex items-center justify-between">
                <span className="flex items-center gap-2.5 font-display text-lg font-semibold">
                  <span className={`h-3 w-3 rounded-full ${col.dot}`} />
                  {col.title}
                </span>
                <span className={`rounded-full px-3 py-0.5 font-display text-sm font-bold ${col.pill}`}>{list.length}</span>
              </h2>
              <div className="space-y-3">
                {list.length === 0 && (
                  <div className="flex flex-col items-center rounded-xl border-2 border-dashed border-white/5 py-8 text-sm text-slate-500">
                    <span className="mb-1 text-2xl opacity-50">{col.empty}</span>
                    All clear
                  </div>
                )}
                {list.map((o) => (
                  <div key={o._id} className={`animate-fade-up overflow-hidden rounded-xl border border-white/5 bg-ink-700 shadow-lg`}>
                    <div className={`h-1.5 bg-gradient-to-r ${col.bar}`} />
                    <div className="p-3">
                      <div className="mb-3 flex items-start justify-between">
                        <div>
                          <div className="font-display text-2xl font-extrabold tracking-tight xl:text-3xl">{o.type === 'dine-in' ? `T-${o.tableNumber}` : 'TAKEAWAY'}</div>
                          <div className="text-sm text-slate-400">Order #{o.orderNumber}</div>
                        </div>
                        <div className="rounded-xl bg-black/30 px-3 py-1.5">
                          <Elapsed since={o.acceptedAt ?? o.createdAt} />
                        </div>
                      </div>
                      <ul className="space-y-2 border-t border-white/5 pt-3">
                        {o.items.map((i, idx) => (
                          <li key={idx} className="text-base xl:text-lg">
                            <span className="mr-2 inline-flex h-6 min-w-6 items-center justify-center rounded-lg bg-brand-500/15 px-1.5 font-display text-base font-bold text-brand-400">
                              {i.quantity}×
                            </span>
                            {i.name}
                            {i.notes && <div className="ml-9 text-sm italic text-amber-300">↳ {i.notes}</div>}
                          </li>
                        ))}
                      </ul>
                      {o.notes && <div className="mt-3 rounded-xl border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-sm text-amber-200">📝 {o.notes}</div>}
                      {col.next && (
                        <button
                          onClick={() => move(o, col.next!)}
                          className={`mt-3 w-full rounded-lg py-2.5 text-base font-bold xl:py-3 xl:text-lg shadow-lg transition active:scale-[0.98] ${col.btn}`}
                        >
                          {col.action}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
