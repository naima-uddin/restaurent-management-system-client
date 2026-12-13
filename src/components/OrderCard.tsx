'use client';

import { money, timeAgo } from '@/lib/api';
import type { Order } from '@/lib/types';
import { Badge } from './ui';

const ACCENT: Record<string, string> = {
  pending: 'from-amber-400 to-orange-500',
  accepted: 'from-sky-400 to-blue-500',
  preparing: 'from-violet-400 to-purple-500',
  ready: 'from-emerald-400 to-green-500',
  served: 'from-teal-400 to-cyan-500',
  completed: 'from-slate-300 to-slate-400',
  rejected: 'from-rose-400 to-red-500',
  cancelled: 'from-rose-400 to-red-500',
};

export function OrderCard({ order, currency, children, showPrices = true }: { order: Order; currency?: string; children?: React.ReactNode; showPrices?: boolean }) {
  return (
    <div className="card card-hover relative flex animate-fade-up flex-col overflow-hidden pt-6">
      <div className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${ACCENT[order.status] ?? 'from-slate-300 to-slate-400'}`} />
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ink-900 font-display text-sm font-bold text-white">
            {order.type === 'dine-in' ? `T${order.tableNumber}` : '🛍️'}
          </div>
          <div>
            <div className="font-display text-lg font-bold leading-tight text-slate-900">#{order.orderNumber}</div>
            <div className="text-sm font-medium text-slate-500">
              {order.type === 'dine-in' ? `Table ${order.tableNumber}` : 'Takeaway'}
              {order.customerName ? ` · ${order.customerName}` : ''}
            </div>
          </div>
        </div>
        <div className="text-right">
          <Badge value={order.status} />
          <div className="mt-1 text-xs text-slate-400">{timeAgo(order.createdAt)}</div>
        </div>
      </div>
      <ul className="mb-3 flex-1 space-y-1.5 border-t border-dashed border-slate-200 pt-3 text-sm">
        {order.items.map((i, idx) => (
          <li key={idx} className="flex justify-between gap-2">
            <span>
              <b className="mr-1 text-brand-600">{i.quantity}×</b> {i.name}
              {i.notes && <span className="block text-xs italic text-amber-700">↳ {i.notes}</span>}
            </span>
            {showPrices && <span className="tabular-nums text-slate-500">{money(i.price * i.quantity, currency)}</span>}
          </li>
        ))}
      </ul>
      {order.notes && <div className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs text-amber-800">📝 {order.notes}</div>}
      {showPrices && (
        <div className="flex items-baseline justify-between rounded-xl bg-slate-50 px-3 py-2">
          <span className="text-sm font-medium text-slate-600">Total</span>
          <span className="font-display text-lg font-bold text-slate-900">{money(order.total, currency)}</span>
        </div>
      )}
      <div className="mt-2 text-xs text-slate-400">By {order.createdBy?.name ?? '—'}</div>
      {children && <div className="mt-3 flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}
