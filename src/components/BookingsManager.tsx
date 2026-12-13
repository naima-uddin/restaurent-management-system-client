'use client';

import { useState } from 'react';
import { api, money, toDateInput } from '@/lib/api';
import { useFetch, useSettings, useSocketEvent } from '@/lib/hooks';
import type { Booking, RestaurantEvent, Table } from '@/lib/types';
import { Badge, Empty, ErrorText, Modal, PageHeader } from './ui';

const STATUSES = ['pending', 'confirmed', 'seated', 'completed', 'cancelled'] as const;
const TYPE_LABEL = { table: '🪑 Table', party: '🎉 Party', event: '🔥 Event' };

interface Form {
  type: Booking['type'];
  customerName: string;
  phone: string;
  email: string;
  date: string;
  time: string;
  guests: number;
  table: string;
  event: string;
  occasion: string;
  notes: string;
  totalAmount: number | '';
  advancePaid: number | '';
  status: Booking['status'];
}

const empty = (): Form => ({
  type: 'table', customerName: '', phone: '', email: '', date: toDateInput(new Date()), time: '19:00', guests: 2,
  table: '', event: '', occasion: '', notes: '', totalAmount: '', advancePaid: '', status: 'confirmed',
});

export function BookingsManager() {
  const { currency } = useSettings();
  const [filterType, setFilterType] = useState('');
  const [upcoming, setUpcoming] = useState(true);
  const path = `/bookings?upcoming=${upcoming}${filterType ? `&type=${filterType}` : ''}`;
  const { data, reload, error } = useFetch<Booking[]>(path, []);
  const tables = useFetch<Table[]>('/tables', []);
  const events = useFetch<RestaurantEvent[]>('/events', []);
  useSocketEvent('bookings:changed', reload);

  const [form, setForm] = useState<Form | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [err, setErr] = useState('');

  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    if (!form) return;
    const next = { ...form, [k]: v };
    // Auto-calc event price: guests × price per person
    if ((k === 'event' || k === 'guests') && next.type === 'event') {
      const ev = events.data.find((e) => e._id === next.event);
      if (ev) {
        next.totalAmount = ev.pricePerPerson * Number(next.guests || 0);
        if (k === 'event') {
          next.date = toDateInput(ev.date);
          next.time = ev.startTime ?? next.time;
        }
      }
    }
    setForm(next);
  };

  const openEdit = (b: Booking) => {
    setEditId(b._id);
    setErr('');
    setForm({
      type: b.type, customerName: b.customerName, phone: b.phone, email: b.email ?? '', date: toDateInput(b.date), time: b.time ?? '',
      guests: b.guests, table: b.table?._id ?? '', event: b.event?._id ?? '', occasion: b.occasion ?? '', notes: b.notes ?? '',
      totalAmount: b.totalAmount, advancePaid: b.advancePaid, status: b.status,
    });
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setErr('');
    const body = {
      ...form,
      table: form.table || null,
      event: form.type === 'event' ? form.event || null : null,
      totalAmount: Number(form.totalAmount || 0),
      advancePaid: Number(form.advancePaid || 0),
    };
    try {
      if (editId) await api(`/bookings/${editId}`, { method: 'PUT', body });
      else await api('/bookings', { method: 'POST', body });
      // Mark table reserved for table bookings made for today
      if (body.table && body.status === 'confirmed' && form.date === toDateInput(new Date())) {
        const t = tables.data.find((x) => x._id === body.table);
        if (t?.status === 'available') await api(`/tables/${t._id}`, { method: 'PUT', body: { status: 'reserved' } }).catch(() => {});
      }
      setForm(null);
      reload();
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  const quickStatus = async (b: Booking, status: Booking['status']) => {
    await api(`/bookings/${b._id}`, { method: 'PUT', body: { status } });
    reload();
  };

  const remove = async (b: Booking) => {
    if (!confirm('Delete this booking?')) return;
    await api(`/bookings/${b._id}`, { method: 'DELETE' });
    reload();
  };

  const eventSeats = (evId: string) => data.filter((b) => b.event?._id === evId && b.status !== 'cancelled').reduce((a, b) => a + b.guests, 0);

  return (
    <div>
      <PageHeader
        title="Bookings"
        subtitle="Table reservations, party bookings and event (BBQ night) bookings."
        actions={
          <button className="btn-primary" onClick={() => { setEditId(null); setErr(''); setForm(empty()); }}>
            + New booking
          </button>
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {['', 'table', 'party', 'event'].map((t) => (
          <button key={t} className={filterType === t ? 'btn-primary btn-sm' : 'btn-secondary btn-sm'} onClick={() => setFilterType(t)}>
            {t ? TYPE_LABEL[t as Booking['type']] : 'All'}
          </button>
        ))}
        <label className="ml-auto flex items-center gap-2 text-sm">
          <input type="checkbox" checked={upcoming} onChange={(e) => setUpcoming(e.target.checked)} className="accent-orange-600" />
          Upcoming only
        </label>
      </div>
      <ErrorText>{error}</ErrorText>

      {events.data.filter((e) => e.active && new Date(e.date) >= new Date(new Date().setHours(0, 0, 0, 0))).length > 0 && (
        <div className="mb-4 flex flex-wrap gap-3">
          {events.data
            .filter((e) => e.active && new Date(e.date) >= new Date(new Date().setHours(0, 0, 0, 0)))
            .map((e) => (
              <div key={e._id} className="card min-w-56 border-brand-100 bg-brand-50 py-3">
                <div className="font-semibold">🔥 {e.title}</div>
                <div className="text-xs text-slate-600">{new Date(e.date).toDateString()} · {e.startTime} · {money(e.pricePerPerson, currency)}/person</div>
                <div className="mt-1 text-xs font-semibold">{eventSeats(e._id)} / {e.capacity} seats booked</div>
              </div>
            ))}
        </div>
      )}

      {data.length === 0 ? (
        <Empty>No bookings found.</Empty>
      ) : (
        <div className="card overflow-x-auto p-0">
          <table className="table-base">
            <thead>
              <tr>
                <th>Date</th><th>Type</th><th>Customer</th><th>Guests</th><th>Table</th><th>Amount</th><th>Status</th><th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.map((b) => (
                <tr key={b._id}>
                  <td className="whitespace-nowrap">{new Date(b.date).toLocaleDateString()}<div className="text-xs text-slate-500">{b.time}</div></td>
                  <td>
                    {TYPE_LABEL[b.type]}
                    {b.event && <div className="text-xs text-slate-500">{b.event.title}</div>}
                    {b.occasion && <div className="text-xs text-slate-500">{b.occasion}</div>}
                  </td>
                  <td>{b.customerName}<div className="text-xs text-slate-500">{b.phone}</div></td>
                  <td>{b.guests}</td>
                  <td>{b.table ? `#${b.table.number}` : '—'}</td>
                  <td className="whitespace-nowrap">
                    {money(b.totalAmount, currency)}
                    {b.advancePaid > 0 && <div className="text-xs text-emerald-600">Advance {money(b.advancePaid, currency)}</div>}
                  </td>
                  <td>
                    <select className="rounded border border-slate-200 bg-transparent text-xs" value={b.status} onChange={(e) => quickStatus(b, e.target.value as Booking['status'])}>
                      {STATUSES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                    <div className="mt-1"><Badge value={b.status} /></div>
                  </td>
                  <td className="whitespace-nowrap text-right">
                    <button className="btn-secondary btn-sm mr-1" onClick={() => openEdit(b)}>Edit</button>
                    <button className="btn-danger btn-sm" onClick={() => remove(b)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={!!form} onClose={() => setForm(null)} title={editId ? 'Edit booking' : 'New booking'} wide>
        {form && (
          <form onSubmit={save} className="space-y-3">
            <div className="flex gap-2">
              {(['table', 'party', 'event'] as const).map((t) => (
                <button type="button" key={t} className={form.type === t ? 'btn-primary' : 'btn-secondary'} onClick={() => set('type', t)}>
                  {TYPE_LABEL[t]}
                </button>
              ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div><label className="label">Customer name *</label><input className="input" required value={form.customerName} onChange={(e) => set('customerName', e.target.value)} /></div>
              <div><label className="label">Phone *</label><input className="input" required value={form.phone} onChange={(e) => set('phone', e.target.value)} /></div>
              <div><label className="label">Email</label><input className="input" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} /></div>
              {form.type === 'event' && (
                <div className="sm:col-span-3">
                  <label className="label">Event *</label>
                  <select className="input" required value={form.event} onChange={(e) => set('event', e.target.value)}>
                    <option value="">Select event…</option>
                    {events.data.filter((e) => e.active).map((e) => (
                      <option key={e._id} value={e._id}>
                        {e.title} — {new Date(e.date).toLocaleDateString()} — {money(e.pricePerPerson, currency)}/person ({eventSeats(e._id)}/{e.capacity} booked)
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div><label className="label">Date *</label><input className="input" type="date" required value={form.date} onChange={(e) => set('date', e.target.value)} /></div>
              <div><label className="label">Time</label><input className="input" type="time" value={form.time} onChange={(e) => set('time', e.target.value)} /></div>
              <div><label className="label">Guests</label><input className="input" type="number" min={1} value={form.guests} onChange={(e) => set('guests', Number(e.target.value))} /></div>
              <div>
                <label className="label">Table</label>
                <select className="input" value={form.table} onChange={(e) => set('table', e.target.value)}>
                  <option value="">No specific table</option>
                  {tables.data.map((t) => (
                    <option key={t._id} value={t._id}>#{t.number} · {t.capacity} seats · {t.location} ({t.status})</option>
                  ))}
                </select>
              </div>
              {form.type === 'party' && (
                <div><label className="label">Occasion</label><input className="input" list="occasions" value={form.occasion} onChange={(e) => set('occasion', e.target.value)} />
                  <datalist id="occasions">{['Birthday', 'Anniversary', 'Corporate', 'Wedding', 'Reunion'].map((o) => <option key={o} value={o} />)}</datalist>
                </div>
              )}
              <div>
                <label className="label">Status</label>
                <select className="input" value={form.status} onChange={(e) => set('status', e.target.value as Booking['status'])}>
                  {STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              {form.type !== 'table' && (
                <>
                  <div><label className="label">Total amount ({currency})</label><input className="input" type="number" min={0} value={form.totalAmount} onChange={(e) => set('totalAmount', e.target.value === '' ? '' : Number(e.target.value))} /></div>
                  <div><label className="label">Advance paid ({currency})</label><input className="input" type="number" min={0} value={form.advancePaid} onChange={(e) => set('advancePaid', e.target.value === '' ? '' : Number(e.target.value))} /></div>
                </>
              )}
              <div className="sm:col-span-3"><label className="label">Notes</label><textarea className="input" rows={2} value={form.notes} onChange={(e) => set('notes', e.target.value)} /></div>
            </div>
            {form.type !== 'table' && <p className="text-xs text-slate-500">Party/event amounts count toward profit reports when the booking is marked <b>completed</b>.</p>}
            <ErrorText>{err}</ErrorText>
            <div className="flex justify-end gap-2">
              <button type="button" className="btn-secondary" onClick={() => setForm(null)}>Cancel</button>
              <button className="btn-primary">Save booking</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
