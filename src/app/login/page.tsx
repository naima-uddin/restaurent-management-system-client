'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { homeFor, useAuth } from '@/lib/hooks';
import { ErrorText } from '@/components/ui';

const FEATURES = [
  { icon: '🖥️', title: 'Lightning-fast POS', text: 'Tap a table, add dishes, send to the kitchen in seconds.' },
  { icon: '👨‍🍳', title: 'Live kitchen display', text: 'Orders appear instantly with timers and ready alerts.' },
  { icon: '📈', title: 'Real profit insight', text: 'Sales, food cost, expenses and net profit, all in one view.' },
  { icon: '📅', title: 'Bookings & events', text: 'Tables, parties and BBQ nights with seat tracking.' },
];

const DEMOS = [
  { label: 'Admin', icon: '👑', email: 'admin@restaurant.com', pw: 'admin123' },
  { label: 'Staff / POS', icon: '🧑‍💼', email: 'staff@restaurant.com', pw: 'staff123' },
  { label: 'Kitchen', icon: '👨‍🍳', email: 'kitchen@restaurant.com', pw: 'kitchen123' },
];

export default function LoginPage() {
  const { login, user } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) router.replace(homeFor(user.role));
  }, [user, router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const u = await login(email, password);
      router.replace(homeFor(u.role));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const demo = (e: string, p: string) => {
    setEmail(e);
    setPassword(p);
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      {/* Showcase */}
      <div className="relative hidden overflow-hidden bg-ink-900 p-10 text-white lg:flex lg:flex-col">
        <div className="pointer-events-none absolute -left-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-brand-600/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 right-0 h-[30rem] w-[30rem] rounded-full bg-amber-500/20 blur-3xl" />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '28px 28px' }}
        />

        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-brand-600 text-2xl shadow-glow">🍴</div>
          <span className="font-display text-xl font-bold">RestoManager</span>
        </div>

        <div className="relative my-auto max-w-lg animate-fade-up py-12">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold text-amber-300">
            ✨ All-in-one restaurant platform
          </span>
          <h1 className="mt-5 font-display text-4xl font-extrabold 2xl:text-5xl leading-[1.1]">
            Run your restaurant{' '}
            <span className="bg-gradient-to-r from-amber-300 via-brand-400 to-brand-500 bg-clip-text text-transparent">beautifully.</span>
          </h1>
          <p className="mt-4 text-base text-slate-400">From the first order to the final receipt: POS, kitchen, bookings and profit, live on every screen.</p>

          <div className="mt-8 grid grid-cols-2 gap-3">
            {FEATURES.map((f, i) => (
              <div
                key={f.title}
                className="animate-fade-up rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur"
                style={{ animationDelay: `${150 + i * 80}ms` }}
              >
                <div className="mb-2 text-2xl">{f.icon}</div>
                <div className="font-semibold">{f.title}</div>
                <div className="mt-1 text-xs leading-relaxed text-slate-400">{f.text}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative text-xs text-slate-500">© {new Date().getFullYear()} RestoManager · Built for busy kitchens</div>
      </div>

      {/* Form */}
      <div className="relative flex items-center justify-center bg-[#f6f5f3] p-6">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-gradient-to-b from-brand-100/60 to-transparent lg:hidden" />
        <div className="relative w-full max-w-md animate-fade-up">
          <div className="mb-6 text-center lg:text-left">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-brand-600 text-3xl shadow-glow lg:hidden">
              🍴
            </div>
            <h2 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">Welcome back</h2>
            <p className="mt-1 text-slate-500">Sign in to your restaurant dashboard.</p>
          </div>

          <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-lift sm:p-7">
            <form onSubmit={submit} className="space-y-5">
              <div>
                <label className="label">Email</label>
                <input className="input py-2.5" type="email" required placeholder="you@restaurant.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div>
                <label className="label">Password</label>
                <input className="input py-2.5" type="password" required placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
              <ErrorText>{error}</ErrorText>
              <button className="btn-primary w-full py-3 text-base" disabled={busy}>
                {busy ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> Signing in…
                  </>
                ) : (
                  'Sign in →'
                )}
              </button>
            </form>

            <div className="mt-7">
              <div className="relative mb-4 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <span className="relative z-10 bg-white px-3">Try a demo account</span>
                <div className="absolute inset-x-0 top-1/2 h-px bg-slate-200" />
              </div>
              <div className="grid grid-cols-3 gap-2">
                {DEMOS.map((d) => (
                  <button
                    key={d.label}
                    type="button"
                    onClick={() => demo(d.email, d.pw)}
                    className={`rounded-xl border p-3 text-center transition hover:-translate-y-0.5 hover:shadow-soft ${
                      email === d.email ? 'border-brand-400 bg-brand-50 ring-2 ring-brand-100' : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="text-xl">{d.icon}</div>
                    <div className="mt-1 text-xs font-semibold text-slate-700">{d.label}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
