'use client';

import { useEffect } from 'react';

export function Modal({
  open,
  onClose,
  title,
  children,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        className={`mt-4 w-full animate-scale-in sm:mt-10 ${wide ? 'max-w-3xl' : 'max-w-lg'} overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-black/5`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 sm:px-5">
          <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-xl leading-none text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close"
          >
            ×
          </button>
        </div>
        <div className="p-4 sm:p-5">{children}</div>
      </div>
    </div>
  );
}

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  accepted: 'bg-sky-50 text-sky-700 ring-sky-200',
  preparing: 'bg-violet-50 text-violet-700 ring-violet-200',
  ready: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  served: 'bg-teal-50 text-teal-700 ring-teal-200',
  completed: 'bg-slate-100 text-slate-600 ring-slate-200',
  rejected: 'bg-rose-50 text-rose-700 ring-rose-200',
  cancelled: 'bg-rose-50 text-rose-700 ring-rose-200',
  available: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  occupied: 'bg-rose-50 text-rose-700 ring-rose-200',
  reserved: 'bg-amber-50 text-amber-700 ring-amber-200',
  confirmed: 'bg-sky-50 text-sky-700 ring-sky-200',
  seated: 'bg-teal-50 text-teal-700 ring-teal-200',
  paid: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  unpaid: 'bg-amber-50 text-amber-700 ring-amber-200',
  true: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  false: 'bg-slate-100 text-slate-500 ring-slate-200',
};

const DOT_COLORS: Record<string, string> = {
  pending: 'bg-amber-500', accepted: 'bg-sky-500', preparing: 'bg-violet-500', ready: 'bg-emerald-500', served: 'bg-teal-500',
  completed: 'bg-slate-400', rejected: 'bg-rose-500', cancelled: 'bg-rose-500', available: 'bg-emerald-500', occupied: 'bg-rose-500',
  reserved: 'bg-amber-500', confirmed: 'bg-sky-500', seated: 'bg-teal-500', paid: 'bg-emerald-500', unpaid: 'bg-amber-500',
  true: 'bg-emerald-500', false: 'bg-slate-400',
};

export function Badge({ value, label }: { value: string | boolean; label?: string }) {
  const k = String(value);
  return (
    <span className={`badge ${STATUS_COLORS[k] ?? 'bg-slate-50 text-slate-600 ring-slate-200'}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${DOT_COLORS[k] ?? 'bg-slate-400'}`} />
      {label ?? k}
    </span>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-4 flex animate-fade-up flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

type Tone = 'slate' | 'green' | 'red' | 'orange' | 'blue';

const TONES: Record<Tone, { text: string; icon: string; bar: string }> = {
  slate: { text: 'text-slate-900', icon: 'bg-slate-100 text-slate-700', bar: 'from-slate-300 to-slate-400' },
  green: { text: 'text-emerald-600', icon: 'bg-emerald-50 text-emerald-600', bar: 'from-emerald-400 to-teal-500' },
  red: { text: 'text-rose-600', icon: 'bg-rose-50 text-rose-600', bar: 'from-rose-400 to-red-500' },
  orange: { text: 'text-brand-600', icon: 'bg-brand-50 text-brand-600', bar: 'from-amber-400 to-brand-600' },
  blue: { text: 'text-sky-600', icon: 'bg-sky-50 text-sky-600', bar: 'from-sky-400 to-indigo-500' },
};

const DEFAULT_ICONS: Record<Tone, string> = { slate: '🧾', green: '📈', red: '💸', orange: '💰', blue: '📅' };

export function Stat({
  label,
  value,
  hint,
  tone = 'slate',
  icon,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  tone?: Tone;
  icon?: string;
}) {
  const t = TONES[tone];
  return (
    <div className="card card-hover relative animate-fade-up overflow-hidden">
      <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${t.bar}`} />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</div>
          <div className={`mt-1.5 truncate font-display text-xl font-bold sm:text-2xl ${t.text}`}>{value}</div>
        </div>
        <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-base sm:h-9 sm:w-9 ${t.icon}`}>{icon ?? DEFAULT_ICONS[tone]}</div>
      </div>
      {hint && <div className="mt-2 text-xs text-slate-400">{hint}</div>}
    </div>
  );
}

export function ErrorText({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return (
    <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
      <span>⚠️</span>
      <span>{children}</span>
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border-2 border-dashed border-slate-200 bg-white/50 px-4 py-8 text-center">
      <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-xl">🍽️</div>
      <div className="text-sm text-slate-500">{children}</div>
    </div>
  );
}

export function Loading() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 p-12 text-sm text-slate-500">
      <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-brand-200 border-t-brand-600" />
      Loading…
    </div>
  );
}
