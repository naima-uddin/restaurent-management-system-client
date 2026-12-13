'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { useRouter } from 'next/navigation';
import { api, API_URL, getToken } from './api';
import type { Role, Settings } from './types';

/* ---------------- Auth ---------------- */
interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}
interface AuthCtx {
  user: SessionUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<SessionUser>;
  logout: () => void;
}
const AuthContext = createContext<AuthCtx>(null as unknown as AuthCtx);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!getToken()) return setLoading(false);
    api<SessionUser>('/auth/me')
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const login = async (email: string, password: string) => {
    const res = await api<{ token: string; user: SessionUser }>('/auth/login', { method: 'POST', body: { email, password } });
    localStorage.setItem('token', res.token);
    setUser(res.user);
    return res.user;
  };
  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
    window.location.href = '/login';
  };
  return <AuthContext.Provider value={{ user, loading, login, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

export const homeFor = (role: Role) => (role === 'admin' ? '/admin' : role === 'kitchen' ? '/kitchen' : '/pos');

/** Redirects to login (or the user's own area) when the role is not allowed. */
export function useRequireRole(roles: Role[]) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const allowed = !!user && roles.includes(user.role);
  useEffect(() => {
    if (loading) return;
    if (!user) router.replace('/login');
    else if (!roles.includes(user.role)) router.replace(homeFor(user.role));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, loading]);
  return { user, ready: !loading && allowed };
}

/* ---------------- Data fetching ---------------- */
export function useFetch<T>(path: string | null, initial: T) {
  const [data, setData] = useState<T>(initial);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const reload = useCallback(async () => {
    if (!path) return;
    try {
      setData(await api<T>(path));
      setError('');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [path]);
  useEffect(() => {
    reload();
  }, [reload]);
  return { data, setData, loading, error, reload };
}

/* ---------------- Realtime ---------------- */
let socket: Socket | null = null;
function getSocket() {
  if (!socket) socket = io(API_URL, { auth: { token: getToken() }, transports: ['websocket', 'polling'] });
  return socket;
}

export function useSocketEvent(event: string, handler: (payload: any) => void) {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    if (!getToken()) return;
    const s = getSocket();
    const fn = (p: unknown) => ref.current(p);
    s.on(event, fn);
    return () => {
      s.off(event, fn);
    };
  }, [event]);
}

/** Whether the real-time socket is currently connected (for the "Live" indicator). */
export function useSocketConnected() {
  const [connected, setConnected] = useState(false);
  useEffect(() => {
    if (!getToken()) return;
    const s = getSocket();
    const on = () => setConnected(true);
    const off = () => setConnected(false);
    setConnected(s.connected);
    s.on('connect', on);
    s.on('disconnect', off);
    return () => {
      s.off('connect', on);
      s.off('disconnect', off);
    };
  }, []);
  return connected;
}

/** Short notification beep (no audio file needed). */
export function beep() {
  try {
    const ctx = new AudioContext();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = 880;
    o.connect(g);
    g.connect(ctx.destination);
    g.gain.setValueAtTime(0.2, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    o.start();
    o.stop(ctx.currentTime + 0.5);
  } catch {
    /* ignore */
  }
}

/* ---------------- Settings ---------------- */
export function useSettings() {
  const { data } = useFetch<Settings | null>('/settings', null);
  return data ?? { restaurantName: '', address: '', phone: '', currency: '৳', taxRate: 0, serviceChargeRate: 0, receiptFooter: '' };
}
