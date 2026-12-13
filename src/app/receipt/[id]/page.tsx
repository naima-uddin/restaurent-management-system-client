'use client';

import { useEffect } from 'react';
import { useParams } from 'next/navigation';
import { money } from '@/lib/api';
import { useFetch, useSettings } from '@/lib/hooks';
import type { Order } from '@/lib/types';
import { Loading } from '@/components/ui';

export default function ReceiptPage() {
  const { id } = useParams<{ id: string }>();
  const { data: o, error } = useFetch<Order | null>(`/orders/${id}`, null);
  const s = useSettings();
  const cur = s.currency;

  useEffect(() => {
    if (o && s.restaurantName && window.location.search.includes('print=1')) {
      const t = setTimeout(() => window.print(), 400);
      return () => clearTimeout(t);
    }
  }, [o, s.restaurantName]);

  if (error) return <div className="p-8 text-center text-red-600">{error}</div>;
  if (!o) return <Loading />;

  const line = <div className="my-2 border-t border-dashed border-slate-400" />;
  const Row = ({ k, v, bold }: { k: string; v: string; bold?: boolean }) => (
    <div className={`flex justify-between ${bold ? 'text-base font-bold' : ''}`}><span>{k}</span><span>{v}</span></div>
  );

  return (
    <div className="flex min-h-screen flex-col items-center bg-slate-200 py-8 print:bg-white print:py-0">
      <div className="w-[80mm] bg-white p-4 font-mono text-xs text-black shadow print:shadow-none">
        <div className="text-center">
          <div className="text-base font-bold">{s.restaurantName}</div>
          {s.address && <div>{s.address}</div>}
          {s.phone && <div>Tel: {s.phone}</div>}
        </div>
        {line}
        <Row k="Receipt #" v={String(o.orderNumber)} />
        <Row k="Date" v={new Date(o.paidAt ?? o.createdAt).toLocaleString()} />
        <Row k={o.type === 'dine-in' ? 'Table' : 'Type'} v={o.type === 'dine-in' ? String(o.tableNumber) : 'Takeaway'} />
        {o.customerName && <Row k="Customer" v={o.customerName} />}
        <Row k="Served by" v={o.createdBy?.name ?? '-'} />
        {line}
        {o.items.map((i, idx) => (
          <div key={idx} className="mb-1">
            <div>{i.name}</div>
            <div className="flex justify-between pl-2">
              <span>{i.quantity} × {money(i.price, cur)}</span>
              <span>{money(i.price * i.quantity, cur)}</span>
            </div>
          </div>
        ))}
        {line}
        <Row k="Subtotal" v={money(o.subtotal, cur)} />
        {o.discount > 0 && <Row k="Discount" v={`-${money(o.discount, cur)}`} />}
        {o.tax > 0 && <Row k={`Tax (${s.taxRate}%)`} v={money(o.tax, cur)} />}
        {o.serviceCharge > 0 && <Row k="Service charge" v={money(o.serviceCharge, cur)} />}
        {line}
        <Row k="TOTAL" v={money(o.total, cur)} bold />
        {line}
        {o.paymentStatus === 'paid' ? (
          <>
            <Row k="Paid by" v={(o.paymentMethod ?? '').toUpperCase()} />
            {o.paymentMethod === 'cash' && <Row k="Cash received" v={money(o.amountReceived, cur)} />}
            {o.paymentMethod === 'cash' && <Row k="Change" v={money(o.changeReturned, cur)} />}
          </>
        ) : (
          <div className="text-center font-bold">*** UNPAID ***</div>
        )}
        {line}
        <div className="text-center">{s.receiptFooter}</div>
      </div>
      <div className="no-print mt-4 flex gap-2">
        <button className="btn-primary" onClick={() => window.print()}>🖨️ Print</button>
        <button className="btn-secondary" onClick={() => window.close()}>Close</button>
      </div>
    </div>
  );
}
