'use client';

import { useMemo, useState } from 'react';
import { api, money } from '@/lib/api';
import { useFetch, useSettings, useSocketEvent } from '@/lib/hooks';
import type { MenuItem, Order, Table } from '@/lib/types';
import { ErrorText } from '@/components/ui';
import { categoryEmoji, foodEmoji, foodTile } from '@/lib/food';

interface CartLine {
  item: MenuItem;
  quantity: number;
  notes: string;
}

const TABLE_COLORS = {
  available: 'border-emerald-200 bg-emerald-50/70 text-emerald-800 hover:border-emerald-300',
  occupied: 'border-rose-200 bg-rose-50/70 text-rose-800 hover:border-rose-300',
  reserved: 'border-amber-200 bg-amber-50/70 text-amber-800 hover:border-amber-300',
};

const TABLE_DOT = { available: 'bg-emerald-500', occupied: 'bg-rose-500', reserved: 'bg-amber-400' };

export default function PosPage() {
  const settings = useSettings();
  const cur = settings.currency;
  const menu = useFetch<MenuItem[]>('/menu', []);
  const tables = useFetch<Table[]>('/tables', []);
  useSocketEvent('tables:changed', tables.reload);

  const [type, setType] = useState<'dine-in' | 'takeaway'>('dine-in');
  const [tableId, setTableId] = useState('');
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<CartLine[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [success, setSuccess] = useState<Order | null>(null);

  const categories = useMemo(() => ['All', ...Array.from(new Set(menu.data.map((m) => m.category)))], [menu.data]);
  const items = menu.data.filter(
    (m) => (category === 'All' || m.category === category) && m.name.toLowerCase().includes(search.toLowerCase())
  );

  const add = (item: MenuItem) => {
    if (!item.available) return;
    setCart((c) => {
      const ex = c.find((l) => l.item._id === item._id);
      return ex ? c.map((l) => (l === ex ? { ...l, quantity: l.quantity + 1 } : l)) : [...c, { item, quantity: 1, notes: '' }];
    });
  };
  const changeQty = (id: string, d: number) =>
    setCart((c) => c.map((l) => (l.item._id === id ? { ...l, quantity: l.quantity + d } : l)).filter((l) => l.quantity > 0));

  const subtotal = cart.reduce((a, l) => a + l.item.price * l.quantity, 0);
  const tax = (subtotal * settings.taxRate) / 100;
  const service = (subtotal * settings.serviceChargeRate) / 100;
  const total = subtotal + tax + service;
  const table = tables.data.find((t) => t._id === tableId);

  const submit = async () => {
    setErr('');
    if (type === 'dine-in' && !tableId) return setErr('Select a table first');
    if (cart.length === 0) return setErr('Add at least one item');
    setBusy(true);
    try {
      const order = await api<Order>('/orders', {
        method: 'POST',
        body: {
          type,
          table: type === 'dine-in' ? tableId : undefined,
          customerName,
          customerPhone,
          notes,
          items: cart.map((l) => ({ menuItem: l.item._id, quantity: l.quantity, notes: l.notes || undefined })),
        },
      });
      setSuccess(order);
      setCart([]);
      setNotes('');
      setCustomerName('');
      setCustomerPhone('');
      setTimeout(() => setSuccess(null), 4000);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const itemCount = cart.reduce((a, l) => a + l.quantity, 0);
  const qtyOf = (id: string) => cart.find((l) => l.item._id === id)?.quantity ?? 0;

  return (
    <div className="grid gap-3 pb-20 sm:gap-4 lg:grid-cols-[1fr_330px] lg:pb-0 xl:grid-cols-[1fr_370px]">
      <div className="min-w-0 space-y-3 sm:space-y-4">
        {/* Order type + table */}
        <div className="card">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl bg-slate-100 p-1">
              {(
                [
                  ['dine-in', '🪑 Dine-in'],
                  ['takeaway', '🛍️ Takeaway'],
                ] as const
              ).map(([v, l]) => (
                <button
                  key={v}
                  onClick={() => setType(v)}
                  className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${type === v ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                >
                  {l}
                </button>
              ))}
            </div>
            {type === 'dine-in' && (
              <div className="ml-auto flex gap-3 text-[11px] font-medium text-slate-500">
                <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Available</span>
                <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> Occupied</span>
                <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Reserved</span>
              </div>
            )}
          </div>
          {type === 'dine-in' ? (
            <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-8 sm:gap-2 lg:grid-cols-6 xl:grid-cols-8 2xl:grid-cols-10">
              {tables.data.map((t) => {
                const sel = tableId === t._id;
                return (
                  <button
                    key={t._id}
                    onClick={() => setTableId(t._id)}
                    className={`relative rounded-xl border-2 px-1 py-1.5 text-center transition hover:-translate-y-0.5 ${TABLE_COLORS[t.status]} ${
                      sel ? 'border-brand-500 shadow-glow ring-4 ring-brand-100' : ''
                    }`}
                  >
                    <span className={`absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full ${TABLE_DOT[t.status]}`} />
                    <div className="font-display text-lg font-bold leading-tight">{t.number}</div>
                    <div className="text-[10px] font-medium opacity-70">👥 {t.capacity}</div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-2xl bg-brand-50 px-4 py-3 text-sm text-brand-800">
              <span className="text-2xl">🛍️</span> Takeaway order. Add the customer name and phone in the order panel.
            </div>
          )}
        </div>

        {/* Menu */}
        <div className="card">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <div className="relative w-full max-w-xs">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">🔍</span>
              <input className="input pl-10" placeholder="Search menu…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>
          <div className="-mx-1 mb-3 flex gap-1.5 overflow-x-auto px-1 pb-1">
            {categories.map((c) => (
              <button key={c} className={`${category === c ? 'chip-on' : 'chip-off'} whitespace-nowrap`} onClick={() => setCategory(c)}>
                <span className="mr-1">{categoryEmoji(c)}</span>
                {c}
              </button>
            ))}
          </div>
          {items.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">No dishes match your search.</div>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-2.5 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6">
              {items.map((m) => {
                const q = qtyOf(m._id);
                return (
                  <button
                    key={m._id}
                    onClick={() => add(m)}
                    disabled={!m.available}
                    className={`group relative overflow-hidden rounded-xl border bg-white text-left transition duration-200 hover:-translate-y-1 hover:shadow-lift disabled:hover:translate-y-0 disabled:hover:shadow-none ${
                      q ? 'border-brand-400 ring-2 ring-brand-100' : 'border-slate-200/80'
                    } ${m.available ? '' : 'opacity-50 grayscale'}`}
                  >
                    {m.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={m.image} alt="" className="h-20 w-full object-cover transition duration-300 group-hover:scale-105" />
                    ) : (
                      <div className={`flex h-20 items-center justify-center bg-gradient-to-br ${foodTile(m.category)}`}>
                        <span className="text-4xl drop-shadow-sm transition duration-300 group-hover:scale-110 group-hover:-rotate-6">{foodEmoji(m.name, m.category)}</span>
                      </div>
                    )}
                    {q > 0 && (
                      <span className="absolute right-1.5 top-1.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-brand-600 px-2 text-xs font-bold text-white shadow-glow animate-scale-in">
                        {q}
                      </span>
                    )}
                    {!m.available && (
                      <span className="absolute left-2 top-2 rounded-full bg-slate-900/80 px-2 py-0.5 text-[10px] font-bold uppercase text-white">Sold out</span>
                    )}
                    <div className="p-2.5">
                      <div className="line-clamp-2 min-h-[2.4em] text-[13px] sm:text-sm font-semibold leading-tight text-slate-900">{m.name}</div>
                      <div className="mt-1.5 flex items-center justify-between gap-1">
                        <span className="font-display text-sm font-bold text-brand-600 sm:text-base">{money(m.price, cur)}</span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">⏱ {m.preparationTime}m</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Cart */}
      <div id="pos-cart" className="flex h-fit scroll-mt-16 flex-col overflow-hidden rounded-xl border border-slate-200/70 bg-white shadow-lift lg:sticky lg:top-16">
        <div className="relative overflow-hidden bg-ink-900 px-4 py-3 text-white">
          <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-brand-600/40 blur-2xl" />
          <div className="relative flex items-center justify-between">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Current order</div>
              <div className="font-display text-xl font-bold">
                {type === 'takeaway' ? '🛍️ Takeaway' : table ? `🪑 Table ${table.number}` : 'No table selected'}
              </div>
            </div>
            <div className="rounded-xl bg-white/10 px-3 py-1.5 text-center">
              <div className="font-display text-lg font-bold leading-none">{itemCount}</div>
              <div className="text-[10px] text-slate-400">items</div>
            </div>
          </div>
        </div>

        <div className="p-3.5 sm:p-4">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center py-5 text-center">
              <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-2xl">🛒</div>
              <p className="text-sm font-medium text-slate-700">Your order is empty</p>
              <p className="text-xs text-slate-400">Tap dishes on the menu to add them.</p>
            </div>
          ) : (
            <ul className="-mr-2 max-h-[45vh] space-y-2 overflow-y-auto pr-2">
              {cart.map((l) => (
                <li key={l.item._id} className="animate-slide-in rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-lg ${foodTile(l.item.category)}`}>
                      {foodEmoji(l.item.name, l.item.category)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-slate-900">{l.item.name}</div>
                      <div className="text-xs text-slate-500">{money(l.item.price, cur)} each</div>
                    </div>
                    <span className="font-display text-sm font-bold text-slate-900">{money(l.item.price * l.quantity, cur)}</span>
                  </div>
                  <div className="mt-2.5 flex items-center gap-2">
                    <div className="flex items-center rounded-lg border border-slate-200 bg-white">
                      <button className="h-7 w-7 rounded-l-lg text-slate-600 hover:bg-slate-100" onClick={() => changeQty(l.item._id, -1)}>−</button>
                      <span className="w-7 text-center text-sm font-bold">{l.quantity}</span>
                      <button className="h-7 w-7 rounded-r-lg text-slate-600 hover:bg-slate-100" onClick={() => changeQty(l.item._id, 1)}>+</button>
                    </div>
                    <input
                      className="input py-1.5 text-xs"
                      placeholder="Note (e.g. less spicy)"
                      value={l.notes}
                      onChange={(e) => setCart((c) => c.map((x) => (x === l ? { ...x, notes: e.target.value } : x)))}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <input className="input" placeholder="Customer name" value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
            <input className="input" placeholder="Phone" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} />
            <input className="input col-span-2" placeholder="📝 Order note for kitchen" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <dl className="mt-3 space-y-1 rounded-lg bg-slate-50 p-3 text-sm">
            <div className="flex justify-between text-slate-600"><dt>Subtotal</dt><dd>{money(subtotal, cur)}</dd></div>
            {settings.taxRate > 0 && <div className="flex justify-between text-slate-500"><dt>Tax ({settings.taxRate}%)</dt><dd>{money(tax, cur)}</dd></div>}
            {settings.serviceChargeRate > 0 && <div className="flex justify-between text-slate-500"><dt>Service ({settings.serviceChargeRate}%)</dt><dd>{money(service, cur)}</dd></div>}
            <div className="flex items-baseline justify-between border-t border-dashed border-slate-200 pt-2">
              <dt className="font-semibold text-slate-900">Total</dt>
              <dd className="font-display text-xl font-bold text-slate-900">{money(total, cur)}</dd>
            </div>
          </dl>
          <div className="mt-3 space-y-2">
            <ErrorText>{err}</ErrorText>
            {success && (
              <div className="flex animate-scale-in items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-xs text-white">✓</span>
                Order #{success.orderNumber} sent. Waiting for admin approval.
              </div>
            )}
            <button className="btn-primary w-full py-3 text-base" disabled={busy || cart.length === 0} onClick={submit}>
              {busy ? 'Sending…' : `Send order · ${money(total, cur)}`}
            </button>
            {cart.length > 0 && (
              <button className="w-full rounded-xl py-2 text-sm font-semibold text-slate-500 transition hover:bg-slate-50 hover:text-rose-600" onClick={() => setCart([])}>
                Clear order
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Mobile / tablet: floating order bar (cart sits below the menu on small screens) */}
      {cart.length > 0 && (
        <button
          onClick={() => document.getElementById('pos-cart')?.scrollIntoView({ behavior: 'smooth' })}
          className="fixed inset-x-3 bottom-3 z-30 flex animate-fade-up items-center gap-3 rounded-xl bg-ink-900 px-4 py-3 text-left text-white shadow-2xl ring-1 ring-white/10 lg:hidden"
        >
          <span className="flex h-8 min-w-8 items-center justify-center rounded-lg bg-gradient-to-br from-amber-400 to-brand-600 px-2 font-display text-sm font-bold">
            {itemCount}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] text-slate-400">
              {type === 'takeaway' ? 'Takeaway' : table ? `Table ${table.number}` : 'No table selected'}
            </span>
            <span className="block font-display text-base font-bold">{money(total, cur)}</span>
          </span>
          <span className="text-sm font-semibold text-brand-400">View order ↓</span>
        </button>
      )}
    </div>
  );
}
