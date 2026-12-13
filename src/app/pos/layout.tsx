'use client';

import { Shell, POS_NAV } from '@/components/Shell';
import { ReadyAlerts } from '@/components/ReadyAlerts';

export default function PosLayout({ children }: { children: React.ReactNode }) {
  return (
    <Shell roles={['staff', 'admin']} nav={POS_NAV}>
      {children}
      <ReadyAlerts />
    </Shell>
  );
}
