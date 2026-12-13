'use client';

import Link from 'next/link';
import { useState } from 'react';
import { api, money, toDateInput } from '@/lib/api';
import { beep, useFetch, useSettings, useSocketEvent } from '@/lib/hooks';
import type { Order } from '@/lib/types';
import { OrderCard } from '@/components/OrderCard';
import { Badge, Empty, ErrorText, PageHeader } from '@/components/ui';

type Tab = 'pending' | 'active' | 'history';

export default function AdminOrdersPage() {
  const { currency } = useSettings();
  const [tab, setTab] = useState<Tab>('pending');
  const [from, setFrom] = useState(toDateInput(new Date()));
  const [to, setTo] = useState(toDateInput(new Date()));
  const [err, setErr] = useState('');

  const pending = useFetch<Order[]>('/orders?status=pending', []);
  const active = useFetch<Order[]>('/orders?status=accepted,preparing,ready,served', []);
  const historyPath = `/orders?from=${new Date(from + 'T00:00:00').toISOString()}&to=${new Date(to + 'T23:59:59').toISOString()}`;
  const history = useFetch<Order[]>(tab === 'history' ? historyPath : null, []);

  useSocketEvent('orders:changed', (p: { event?: string }) => {
    if (p?.event === 'created') beep();
    pending.reload();
    active.reload();
    if (tab === 'history') history.reload();
  });

  const setStatus = async (o: Order, status: string) => {
    let reason: string | undefined;
    if (status === 'rejected') {
      reason = prompt('Reason for rejecting? (optional)') ?? undefined;
    }
    if (status === 'cancelled' && !confirm(`Cancel order #${o.orderNumber}?`)) return;
    try {
      setErr('');
      await api(`/orders/${o._id}/status`, { method: 'PATCH', body: { status, reason } });
      pending.reload();
      active.reload();
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  const tabs: { key: Tab; label: string; count?: number }[] = [
    { key: 'pending', label: 'Waiting approval', count: pending.data.length },
    { key: 'active', label: 'In progress', count: active.data.length },
    { key: 'history', label: 'All orders' },
  ];

  return (
    <div>
      <PageHeader title="Orders" subtitle="Orders from the POS arrive here. Accept to send them to the kitchen monitor." />
      <div className="mb-4 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)} className={tab === t.key ? 'btn-primary' : 'btn-secondary'}>
            {t.label}
            {t.count !== undefined && <span className="ml-1 rounded-full bg-white/30 px-2 text-xs">{t.count}</span>}
          </button>
        ))}
      </div>
      <ErrorText>{err}</ErrorText>

      {tab === 'pending' &&
        (pending.data.length === 0 ? (
          <Empty>No orders waiting for approval. New POS orders will appear here instantly.</Empty>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {pending.data.map((o) => (
              <OrderCard key={o._id} order={o} currency={currency}>
                <button className="btn-success flex-1" onClick={() => setStatus(o, 'accepted')}>
                  ✓ Accept → Kitchen
                </button>
                <button className="btn-danger" onClick={() => setStatus(o, 'rejected')}>
                  Reject
                </button>
              </OrderCard>
            ))}
          </div>
        ))}

      {tab === 'active' &&
        (active.data.length === 0 ? (
          <Empty>No orders in progress.</Empty>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {active.data.map((o) => (
              <OrderCard key={o._id} order={o} currency={currency}>
                {o.status === 'ready' && (
                  <button className="btn-success btn-sm" onClick={() => setStatus(o, 'served')}>
                    Mark served
                  </button>
                )}
                <button className="btn-secondary btn-sm" onClick={() => setStatus(o, 'cancelled')}>
                  Cancel
                </button>
              </OrderCard>
            ))}
          </div>
        ))}

      {tab === 'history' && (
        <div>
          <div className="mb-3 flex flex-wrap items-end gap-2">
            <div>
              <label className="label">From</label>
              <input type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} />
            </div>
            <div>
              <label className="label">To</label>
              <input type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} />
            </div>
            <div className="ml-auto text-sm text-slate-600">
              {history.data.length} orders · Paid total{' '}
              <b>{money(history.data.filter((o) => o.paymentStatus === 'paid').reduce((a, o) => a + o.total, 0), currency)}</b>
            </div>
          </div>
          <div className="card overflow-x-auto p-0">
            <table className="table-base">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Time</th>
                  <th>Table</th>
                  <th>Items</th>
                  <th>Staff</th>
                  <th>Status</th>
                  <th>Payment</th>
                  <th className="text-right">Total</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {history.data.map((o) => (
                  <tr key={o._id}>
                    <td className="font-semibold">#{o.orderNumber}</td>
                    <td className="whitespace-nowrap">{new Date(o.createdAt).toLocaleString()}</td>
                    <td>{o.type === 'dine-in' ? `T${o.tableNumber}` : 'Takeaway'}</td>
                    <td className="max-w-xs text-xs">{o.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}</td>
                    <td>{o.createdBy?.name}</td>
                    <td><Badge value={o.status} /></td>
                    <td>
                      <Badge value={o.paymentStatus} />
                      {o.paymentMethod && <span className="ml-1 text-xs capitalize text-slate-500">{o.paymentMethod}</span>}
                    </td>
                    <td className="text-right font-semibold">{money(o.total, currency)}</td>
                    <td>
                      {o.paymentStatus === 'paid' && (
                        <Link href={`/receipt/${o._id}`} target="_blank" className="text-xs text-brand-600 hover:underline">
                          Receipt
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {history.data.length === 0 && <div className="p-6 text-center text-sm text-slate-500">No orders in this period.</div>}
          </div>
        </div>
      )}
    </div>
  );
}
