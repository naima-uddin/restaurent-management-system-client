'use client';

import { Shell, ADMIN_NAV } from '@/components/Shell';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Shell roles={['admin']} nav={ADMIN_NAV}>
      {children}
    </Shell>
  );
}
