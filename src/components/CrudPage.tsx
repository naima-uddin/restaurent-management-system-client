'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import { useFetch } from '@/lib/hooks';
import { Modal, PageHeader, ErrorText, Empty, Loading } from './ui';

export interface Field {
  name: string;
  label: string;
  type?: 'text' | 'number' | 'select' | 'checkbox' | 'date' | 'time' | 'textarea' | 'password' | 'email';
  options?: { value: string; label: string }[];
  required?: boolean;
  placeholder?: string;
  list?: string[]; // datalist suggestions
  /** Only show this field when creating (e.g. password) */
  createOnly?: boolean;
  hint?: string;
}

export interface Column<T> {
  label: string;
  render: (row: T) => React.ReactNode;
}

type Row = { _id: string } & Record<string, any>;

export function CrudPage<T extends Row>({
  title,
  subtitle,
  endpoint,
  fields,
  columns,
  defaults,
  toForm,
  fromForm,
  itemName = 'item',
  extraActions,
  filter,
}: {
  title: string;
  subtitle?: string;
  endpoint: string;
  fields: Field[];
  columns: Column<T>[];
  defaults: Record<string, any>;
  toForm?: (row: T) => Record<string, any>;
  fromForm?: (form: Record<string, any>, editing: boolean) => Record<string, any>;
  itemName?: string;
  extraActions?: (row: T, reload: () => void) => React.ReactNode;
  filter?: (row: T, q: string) => boolean;
}) {
  const { data, loading, error, reload } = useFetch<T[]>(endpoint, []);
  const [form, setForm] = useState<Record<string, any> | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [q, setQ] = useState('');

  const openNew = () => {
    setEditingId(null);
    setForm({ ...defaults });
    setFormError('');
  };
  const openEdit = (row: T) => {
    setEditingId(row._id);
    setForm(toForm ? toForm(row) : { ...row });
    setFormError('');
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    setFormError('');
    try {
      const body = fromForm ? fromForm(form, !!editingId) : form;
      if (editingId) await api(`${endpoint}/${editingId}`, { method: 'PUT', body });
      else await api(endpoint, { method: 'POST', body });
      setForm(null);
      reload();
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (row: T) => {
    if (!confirm(`Delete this ${itemName}? This cannot be undone.`)) return;
    try {
      await api(`${endpoint}/${row._id}`, { method: 'DELETE' });
      reload();
    } catch (err) {
      alert((err as Error).message);
    }
  };

  const rows = filter && q ? data.filter((r) => filter(r, q.toLowerCase())) : data;

  return (
    <div>
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={
          <>
            {filter && <input className="input w-56" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />}
            <button className="btn-primary" onClick={openNew}>
              + Add {itemName}
            </button>
          </>
        }
      />
      <ErrorText>{error}</ErrorText>
      {loading ? (
        <Loading />
      ) : rows.length === 0 ? (
        <Empty>No {itemName}s yet.</Empty>
      ) : (
        <div className="card overflow-x-auto p-0">
          <table className="table-base">
            <thead>
              <tr>
                {columns.map((c) => (
                  <th key={c.label}>{c.label}</th>
                ))}
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row._id} className="hover:bg-slate-50">
                  {columns.map((c) => (
                    <td key={c.label}>{c.render(row)}</td>
                  ))}
                  <td className="whitespace-nowrap text-right">
                    <div className="flex justify-end gap-1">
                      {extraActions?.(row, reload)}
                      <button className="btn-secondary btn-sm" onClick={() => openEdit(row)}>
                        Edit
                      </button>
                      <button className="btn-danger btn-sm" onClick={() => remove(row)}>
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={!!form} onClose={() => setForm(null)} title={`${editingId ? 'Edit' : 'Add'} ${itemName}`}>
        {form && (
          <form onSubmit={save} className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {fields
                .filter((f) => !(f.createOnly && editingId))
                .map((f) => (
                  <FieldInput key={f.name} field={f} value={form[f.name]} onChange={(v) => setForm({ ...form, [f.name]: v })} editing={!!editingId} />
                ))}
            </div>
            <ErrorText>{formError}</ErrorText>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="btn-secondary" onClick={() => setForm(null)}>
                Cancel
              </button>
              <button className="btn-primary" disabled={saving}>
                {saving ? 'Saving…' : 'Save'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

function FieldInput({ field: f, value, onChange, editing }: { field: Field; value: any; onChange: (v: any) => void; editing: boolean }) {
  const full = f.type === 'textarea' ? 'sm:col-span-2' : '';
  if (f.type === 'checkbox') {
    return (
      <label className="flex items-center gap-2 pt-6 text-sm">
        <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-orange-600" />
        {f.label}
      </label>
    );
  }
  const listId = f.list ? `list-${f.name}` : undefined;
  return (
    <div className={full}>
      <label className="label">
        {f.label}
        {f.required && ' *'}
      </label>
      {f.type === 'select' ? (
        <select className="input" value={value ?? ''} required={f.required} onChange={(e) => onChange(e.target.value)}>
          {f.options?.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      ) : f.type === 'textarea' ? (
        <textarea className="input" rows={3} value={value ?? ''} placeholder={f.placeholder} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <>
          <input
            className="input"
            type={f.type ?? 'text'}
            value={value ?? ''}
            required={f.required && !(f.type === 'password' && editing)}
            placeholder={f.placeholder}
            list={listId}
            step={f.type === 'number' ? 'any' : undefined}
            onChange={(e) => onChange(f.type === 'number' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value)}
          />
          {f.list && (
            <datalist id={listId}>
              {f.list.map((o) => (
                <option key={o} value={o} />
              ))}
            </datalist>
          )}
        </>
      )}
      {f.hint && <p className="mt-1 text-xs text-slate-400">{f.hint}</p>}
    </div>
  );
}
