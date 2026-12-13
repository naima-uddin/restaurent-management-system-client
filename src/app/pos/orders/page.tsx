'use client';

import { useState } from 'react';
import { api, money } from '@/lib/api';
import { useFetch, useSettings, useSocketEvent } from '@/lib/hooks';
import type { Order } from '@/lib/types';
import { OrderCard } from '@/components/OrderCard';
import { Empty, ErrorText, Modal, PageHeader } from '@/components/ui';

const HINT: Record<string, string> = {
  pending: '⏳ Waiting for admin approval',
  accepted: '📋 Sent to kitchen',
  preparing: '👨‍🍳 Kitchen is cooking',
};

export default function PosOrdersPage() {
  const settings = useSettings();
  const cur = settings.currency;
  const { data, reload } = useFetch<Order[]>('/orders?status=pending,accepted,preparing,ready,served,rejected&limit=200', []);
  useSocketEvent('orders:changed', reload);
  const [billing, setBilling] = useState<Order | null>(null);
  const [err, setErr] = useState('');

  const recent = Date.now() - 12 * 3600000;
  const orders = data.filter((o) => o.status !== 'rejected' || new Date(o.createdAt).getTime() > recent);
  const ready = orders.filter((o) => o.status === 'ready');
  const served = orders.filter((o) => o.status === 'served');
  const inProgress = orders.filter((o) => ['pending', 'accepted', 'preparing', 'rejected'].includes(o.status));

  const serve = async (o: Order) => {
    try {
      setErr('');
      await api(`/orders/${o._id}/status`, { method: 'PATCH', body: { status: 'served' } });
      reload();
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  const section = (title: string, list: Order[], render: (o: Order) => React.ReactNode, empty: string) => (
    <section className="mb-6">
      <h2 className="section-title mb-4 flex items-center gap-2">{title} <span className="rounded-full bg-slate-200/70 px-2.5 py-0.5 text-xs font-bold text-slate-600">{list.length}</span></h2>
      {list.length === 0 ? (
        <Empty>{empty}</Empty>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {list.map((o) => (
            <OrderCard key={o._id} order={o} currency={cur}>{render(o)}</OrderCard>
          ))}
        </div>
      )}
    </section>
  );

  return (
    <div>
      <PageHeader title="Active Orders & Billing" subtitle="Deliver ready food to tables, then bill the customer and print the receipt." />
      <ErrorText>{err}</ErrorText>

      {section('🔔 Ready to deliver', ready, (o) => (
        <>
          <button className="btn-success flex-1" onClick={() => serve(o)}>
            Delivered to {o.type === 'dine-in' ? `Table ${o.tableNumber}` : 'customer'}
          </button>
          <button className="btn-secondary" onClick={() => setBilling(o)}>Bill</button>
        </>
      ), 'Nothing ready yet.')}

      {section('🍽️ Served — waiting for payment', served, (o) => (
        <button className="btn-primary w-full" onClick={() => setBilling(o)}>💳 Checkout & print bill</button>
      ), 'No served orders waiting for payment.')}

      {section('In progress', inProgress, (o) =>
        o.status === 'rejected' ? (
          <div className="w-full rounded bg-red-50 px-2 py-1 text-xs text-red-700">Rejected by admin{o.rejectReason ? `: ${o.rejectReason}` : ''}</div>
        ) : (
          <div className="w-full text-xs text-slate-500">{HINT[o.status]}</div>
        ), 'No orders in progress.')}

      {billing && <CheckoutModal order={billing} currency={cur} onClose={() => setBilling(null)} onPaid={reload} />}
    </div>
  );
}

function CheckoutModal({ order, currency, onClose, onPaid }: { order: Order; currency: string; onClose: () => void; onPaid: () => void }) {
  const settings = useSettings();
  const [method, setMethod] = useState<'cash' | 'card' | 'mobile'>('cash');
  const [discount, setDiscount] = useState<number | ''>('');
  const [received, setReceived] = useState<number | ''>('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const disc = Math.min(Number(discount || 0), order.subtotal);
  const taxable = order.subtotal - disc;
  const tax = Math.round(taxable * settings.taxRate) / 100;
  const service = Math.round(taxable * settings.serviceChargeRate) / 100;
  const total = Math.round((taxable + tax + service) * 100) / 100;
  const change = received === '' ? 0 : Number(received) - total;

  const pay = async () => {
    setBusy(true);
    setErr('');
    try {
      await api(`/orders/${order._id}/pay`, {
        method: 'POST',
        body: { paymentMethod: method, discount: disc, amountReceived: method === 'cash' && received !== '' ? received : undefined },
      });
      window.open(`/receipt/${order._id}?print=1`, '_blank');
      onPaid();
      onClose();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={`Checkout — Order #${order.orderNumber} ${order.tableNumber ? `(Table ${order.tableNumber})` : ''}`}>
      <ul className="mb-3 space-y-1 text-sm">
        {order.items.map((i, idx) => (
          <li key={idx} className="flex justify-between"><span>{i.quantity}× {i.name}</span><span>{money(i.price * i.quantity, currency)}</span></li>
        ))}
      </ul>
      <dl className="space-y-1 border-t pt-2 text-sm">
        <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(order.subtotal, currency)}</dd></div>
        {disc > 0 && <div className="flex justify-between text-emerald-700"><dt>Discount</dt><dd>−{money(disc, currency)}</dd></div>}
        <div className="flex justify-between text-slate-500"><dt>Tax ({settings.taxRate}%)</dt><dd>{money(tax, currency)}</dd></div>
        {service > 0 && <div className="flex justify-between text-slate-500"><dt>Service ({settings.serviceChargeRate}%)</dt><dd>{money(service, currency)}</dd></div>}
        <div className="flex justify-between text-xl font-bold"><dt>Total</dt><dd>{money(total, currency)}</dd></div>
      </dl>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="col-span-2 flex gap-2">
          {(['cash', 'card', 'mobile'] as const).map((m) => (
            <button key={m} className={`flex-1 capitalize ${method === m ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setMethod(m)}>
              {m === 'cash' ? '💵' : m === 'card' ? '💳' : '📱'} {m}
            </button>
          ))}
        </div>
        <div>
          <label className="label">Discount ({currency})</label>
          <input className="input" type="number" min={0} value={discount} onChange={(e) => setDiscount(e.target.value === '' ? '' : Number(e.target.value))} />
        </div>
        {method === 'cash' && (
          <div>
            <label className="label">Cash received</label>
            <input className="input" type="number" min={0} value={received} placeholder={String(total)} onChange={(e) => setReceived(e.target.value === '' ? '' : Number(e.target.value))} />
          </div>
        )}
      </div>
      {method === 'cash' && received !== '' && (
        <div className={`mt-2 text-sm font-semibold ${change < 0 ? 'text-red-600' : 'text-emerald-700'}`}>
          {change < 0 ? `Short by ${money(-change, currency)}` : `Change to return: ${money(change, currency)}`}
        </div>
      )}
      <div className="mt-3"><ErrorText>{err}</ErrorText></div>
      <button className="btn-success mt-4 w-full py-3 text-base" disabled={busy || (method === 'cash' && received !== '' && change < 0)} onClick={pay}>
        {busy ? 'Processing…' : `Confirm payment & print receipt`}
      </button>
    </Modal>
  );
}
