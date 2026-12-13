'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useFetch } from '@/lib/hooks';
import type { Settings } from '@/lib/types';
import { ErrorText, PageHeader } from '@/components/ui';

export default function SettingsPage() {
  const { data } = useFetch<Settings | null>('/settings', null);
  const [form, setForm] = useState<Settings | null>(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  useEffect(() => {
    if (data) setForm(data);
  }, [data]);
  if (!form) return null;

  const set = (k: keyof Settings, v: string | number) => setForm({ ...form, [k]: v });
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await api('/settings', { method: 'PUT', body: form });
      setMsg('Saved. New prices/taxes apply to new orders.');
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  return (
    <div className="max-w-2xl">
      <PageHeader title="Settings" subtitle="Restaurant info printed on receipts, and pricing rules (tax, service charge)." />
      <form onSubmit={save} className="card space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label">Restaurant name</label>
            <input className="input" value={form.restaurantName} onChange={(e) => set('restaurantName', e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Address</label>
            <input className="input" value={form.address} onChange={(e) => set('address', e.target.value)} />
          </div>
          <div>
            <label className="label">Phone</label>
            <input className="input" value={form.phone} onChange={(e) => set('phone', e.target.value)} />
          </div>
          <div>
            <label className="label">Currency symbol</label>
            <input className="input" value={form.currency} onChange={(e) => set('currency', e.target.value)} />
          </div>
          <div>
            <label className="label">Tax / VAT (%)</label>
            <input className="input" type="number" step="any" min={0} value={form.taxRate} onChange={(e) => set('taxRate', Number(e.target.value))} />
          </div>
          <div>
            <label className="label">Service charge (%)</label>
            <input className="input" type="number" step="any" min={0} value={form.serviceChargeRate} onChange={(e) => set('serviceChargeRate', Number(e.target.value))} />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Receipt footer</label>
            <input className="input" value={form.receiptFooter} onChange={(e) => set('receiptFooter', e.target.value)} />
          </div>
        </div>
        <ErrorText>{err}</ErrorText>
        {msg && <div className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{msg}</div>}
        <button className="btn-primary">Save settings</button>
      </form>
    </div>
  );
}
