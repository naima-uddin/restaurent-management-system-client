'use client';

import Link from 'next/link';
import { useState } from 'react';
import { api } from '@/lib/api';
import { beep, useSocketEvent } from '@/lib/hooks';
import type { Order } from '@/lib/types';

/** Toasts for POS staff: kitchen finished an order, or admin rejected one. */
export function ReadyAlerts() {
  const [alerts, setAlerts] = useState<{ id: string; text: string; tone: 'ok' | 'bad' }[]>([]);
  useSocketEvent('orders:changed', async (p: { id: string; event: string }) => {
    if (p?.event !== 'ready' && p?.event !== 'rejected') return;
    try {
      const o = await api<Order>(`/orders/${p.id}`);
      const where = o.type === 'dine-in' ? `Table ${o.tableNumber}` : 'Takeaway';
      const text = p.event === 'ready' ? `Order #${o.orderNumber} for ${where} is READY to deliver` : `Order #${o.orderNumber} (${where}) was rejected`;
      beep();
      setAlerts((a) => [...a, { id: `${p.id}-${p.event}`, text, tone: p.event === 'ready' ? 'ok' : 'bad' }]);
      setTimeout(() => setAlerts((a) => a.filter((x) => x.id !== `${p.id}-${p.event}`)), 10000);
    } catch {
      /* ignore */
    }
  });
  if (!alerts.length) return null;
  return (
    <div className="no-print fixed bottom-4 right-4 z-50 space-y-2">
      {alerts.map((a) => (
        <Link
          key={a.id}
          href="/pos/orders"
          className={`flex max-w-sm animate-slide-in items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold text-white shadow-2xl ring-1 ring-white/20 ${
            a.tone === 'ok' ? 'bg-gradient-to-r from-emerald-500 to-teal-600' : 'bg-gradient-to-r from-rose-500 to-red-600'
          }`}
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/20 text-lg">{a.tone === 'ok' ? '🔔' : '⚠️'}</span>
          {a.text}
        </Link>
      ))}
    </div>
  );
}
