'use client';

import { useState } from 'react';
import { money, toDateInput } from '@/lib/api';
import { useFetch, useSettings } from '@/lib/hooks';
import { PageHeader, Stat, ErrorText } from '@/components/ui';

interface Summary {
  totals: {
    revenue: number; netSales: number; tax: number; serviceCharge: number; discount: number; foodCost: number;
    grossProfit: number; bookingRevenue: number; expenses: number; netProfit: number; orders: number; avgOrder: number; margin: number;
  };
  daily: { date: string; revenue: number; cost: number; profit: number; orders: number }[];
  topItems: { name: string; quantity: number; revenue: number; profit: number }[];
  byPayment: { method: string; amount: number; count: number }[];
  byStaff: { name: string; sales: number; orders: number }[];
  expensesByCategory: { category: string; amount: number }[];
  bookingsByType: { type: string; amount: number; count: number }[];
}

const PRESETS = [
  { label: 'Today', days: 0 },
  { label: '7 days', days: 6 },
  { label: '30 days', days: 29 },
  { label: '90 days', days: 89 },
];

export default function ReportsPage() {
  const { currency } = useSettings();
  const [from, setFrom] = useState(toDateInput(new Date(Date.now() - 29 * 86400000)));
  const [to, setTo] = useState(toDateInput(new Date()));
  const tz = typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : 'UTC';
  const path = `/reports/summary?from=${new Date(from + 'T00:00:00').toISOString()}&to=${new Date(to + 'T23:59:59').toISOString()}&tz=${encodeURIComponent(tz)}`;
  const { data, error } = useFetch<Summary | null>(path, null);
  const t = data?.totals;
  const m = (n?: number) => money(n, currency);

  return (
    <div>
      <PageHeader title="Profit Reports" subtitle="Sales, costs, expenses and net profit for any period." />

      <div className="card mb-4 flex flex-wrap items-end gap-2 py-3">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            className={
              from === toDateInput(new Date(Date.now() - p.days * 86400000)) && to === toDateInput(new Date()) ? 'chip-on' : 'chip-off'
            }
            onClick={() => {
              setFrom(toDateInput(new Date(Date.now() - p.days * 86400000)));
              setTo(toDateInput(new Date()));
            }}
          >
            {p.label}
          </button>
        ))}
        <div className="ml-auto">
          <label className="label">From</label>
          <input type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div>
          <label className="label">To</label>
          <input type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
      </div>
      <ErrorText>{error}</ErrorText>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat label="Total sales (incl. tax)" value={m(t?.revenue)} hint={`${t?.orders ?? 0} paid orders · avg ${m(t?.avgOrder)}`} tone="orange" />
        <Stat label="Gross profit" value={m(t?.grossProfit)} hint={`Margin ${t?.margin ?? 0}% · net sales − food cost`} tone="green" />
        <Stat label="Expenses" value={m(t?.expenses)} tone="red" />
        <Stat label="Net profit" value={m(t?.netProfit)} hint="Gross profit + bookings − expenses" tone={(t?.netProfit ?? 0) >= 0 ? 'green' : 'red'} />
      </div>

      <div className="mt-4 grid gap-3 sm:gap-4 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <h2 className="section-title mb-1">Daily gross profit</h2>
          <p className="mb-4 text-xs text-slate-500">Net sales minus food cost per day. Hover a bar for details.</p>
          <DailyChart data={data?.daily ?? []} currency={currency} />
        </div>
        <div className="card">
          <h2 className="section-title mb-3">Profit &amp; loss</h2>
          <dl className="space-y-1.5 text-sm">
            <Row k="Total sales" v={m(t?.revenue)} />
            <Row k="− Tax / VAT collected" v={m(t?.tax)} muted />
            <Row k="= Net sales" v={m(t?.netSales)} bold />
            <Row k="   incl. service charge" v={m(t?.serviceCharge)} muted />
            <Row k="   discounts given" v={m(t?.discount)} muted />
            <Row k="− Food cost" v={m(t?.foodCost)} muted />
            <Row k="= Gross profit" v={m(t?.grossProfit)} bold />
            <Row k="+ Party / event bookings" v={m(t?.bookingRevenue)} muted />
            <Row k="− Expenses" v={m(t?.expenses)} muted />
            <div
              className={`mt-2 rounded-xl px-3 py-2.5 ${(t?.netProfit ?? 0) >= 0 ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'}`}
            >
              <Row k="= Net profit" v={m(t?.netProfit)} bold />
            </div>
          </dl>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:gap-4 lg:grid-cols-2">
        <TableCard
          title="Top selling items"
          head={['Item', 'Qty', 'Sales', 'Profit']}
          rows={(data?.topItems ?? []).map((i) => [i.name, i.quantity, m(i.revenue), m(i.profit)])}
        />
        <TableCard title="Staff performance" head={['Staff', 'Orders', 'Sales']} rows={(data?.byStaff ?? []).map((s) => [s.name, s.orders, m(s.sales)])} />
        <TableCard title="Payment methods" head={['Method', 'Orders', 'Amount']} rows={(data?.byPayment ?? []).map((p) => [p.method, p.count, m(p.amount)])} />
        <TableCard title="Expenses by category" head={['Category', 'Amount']} rows={(data?.expensesByCategory ?? []).map((e) => [e.category, m(e.amount)])} />
        <TableCard
          title="Daily breakdown"
          head={['Date', 'Orders', 'Net sales', 'Food cost', 'Gross profit']}
          rows={(data?.daily ?? []).map((d) => [d.date, d.orders, m(d.revenue), m(d.cost), m(d.profit)])}
        />
        <TableCard title="Completed bookings" head={['Type', 'Count', 'Amount']} rows={(data?.bookingsByType ?? []).map((b) => [b.type, b.count, m(b.amount)])} />
      </div>
    </div>
  );
}

function Row({ k, v, bold, muted }: { k: string; v: string; bold?: boolean; muted?: boolean }) {
  return (
    <div className={`flex justify-between whitespace-pre ${bold ? 'font-semibold' : ''} ${muted ? 'text-slate-500' : ''}`}>
      <dt>{k}</dt>
      <dd>{v}</dd>
    </div>
  );
}

function TableCard({ title, head, rows }: { title: string; head: string[]; rows: (string | number)[][] }) {
  return (
    <div className="card">
      <h2 className="section-title mb-3">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-slate-500">No data for this period.</p>
      ) : (
        <div className="max-h-80 overflow-auto">
          <table className="table-base">
            <thead>
              <tr>{head.map((h, i) => <th key={h} className={i ? 'text-right' : ''}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((r, idx) => (
                <tr key={idx}>{r.map((c, i) => <td key={i} className={i ? 'text-right' : 'capitalize'}>{c}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/** Single-series bar chart: one hue, thin bars with rounded data-ends, recessive axis, hover tooltip. */
function DailyChart({ data, currency }: { data: Summary['daily']; currency: string }) {
  const [hover, setHover] = useState<number | null>(null);
  if (data.length === 0) return <div className="flex h-56 items-center justify-center text-sm text-slate-500">No sales in this period.</div>;
  const max = Math.max(...data.map((d) => Math.abs(d.profit)), 1);
  const h = 200;
  return (
    <div className="relative">
      <div className="absolute left-0 top-0 text-[10px] text-slate-400">{money(max, currency)}</div>
      <div className="flex items-end gap-[2px] border-b border-slate-200 pt-4" style={{ height: h }} onMouseLeave={() => setHover(null)}>
        {data.map((d, i) => {
          const pct = (Math.max(d.profit, 0) / max) * 100;
          return (
            <div key={d.date} className="flex h-full flex-1 cursor-default items-end" onMouseEnter={() => setHover(i)}>
              <div
                className={`mx-auto w-full max-w-[28px] rounded-t-md bg-gradient-to-t transition-colors ${hover === i ? 'from-brand-700 to-brand-500' : 'from-brand-600 to-amber-400'}`}
                style={{ height: `${Math.max(pct, d.profit > 0 ? 1 : 0)}%` }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-slate-400">
        <span>{data[0].date}</span>
        {data.length > 1 && <span>{data[data.length - 1].date}</span>}
      </div>
      {hover !== null && (
        <div
          className="pointer-events-none absolute -top-2 z-10 rounded-lg border bg-white px-3 py-2 text-xs shadow-lg"
          style={{ left: `${Math.min(((hover + 0.5) / data.length) * 100, 75)}%` }}
        >
          <div className="font-semibold">{data[hover].date}</div>
          <div>Gross profit: <b>{money(data[hover].profit, currency)}</b></div>
          <div className="text-slate-500">Net sales: {money(data[hover].revenue, currency)}</div>
          <div className="text-slate-500">Orders: {data[hover].orders}</div>
        </div>
      )}
    </div>
  );
}
