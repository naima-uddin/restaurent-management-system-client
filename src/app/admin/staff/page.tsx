'use client';

import { CrudPage } from '@/components/CrudPage';
import { Badge } from '@/components/ui';
import { money } from '@/lib/api';
import { useSettings } from '@/lib/hooks';
import type { User } from '@/lib/types';

export default function StaffPage() {
  const { currency } = useSettings();
  return (
    <CrudPage<User>
      title="Staff"
      subtitle="Each staff member logs in with their own account. Role decides what they can see: Admin (everything), Staff (POS), Kitchen (kitchen monitor)."
      endpoint="/users"
      itemName="staff member"
      defaults={{ name: '', email: '', password: '', role: 'staff', position: 'Waiter', phone: '', salary: 0, active: true }}
      fromForm={(f) => {
        const body = { ...f };
        if (!body.password) delete body.password;
        return body;
      }}
      filter={(u, q) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)}
      fields={[
        { name: 'name', label: 'Full name', required: true },
        { name: 'email', label: 'Email (login)', type: 'email', required: true },
        { name: 'password', label: 'Password', type: 'password', required: true, hint: 'Leave empty when editing to keep the current password' },
        {
          name: 'role',
          label: 'Role',
          type: 'select',
          options: [
            { value: 'staff', label: 'Staff (POS / waiter / cashier)' },
            { value: 'kitchen', label: 'Kitchen' },
            { value: 'admin', label: 'Admin' },
          ],
        },
        { name: 'position', label: 'Position', list: ['Waiter', 'Cashier', 'Chef', 'Cook', 'Manager', 'Cleaner'] },
        { name: 'phone', label: 'Phone' },
        { name: 'salary', label: `Monthly salary (${currency})`, type: 'number' },
        { name: 'active', label: 'Active (can log in)', type: 'checkbox' },
      ]}
      columns={[
        { label: 'Name', render: (u) => <div><div className="font-medium">{u.name}</div><div className="text-xs text-slate-500">{u.email}</div></div> },
        { label: 'Role', render: (u) => <span className="capitalize">{u.role}</span> },
        { label: 'Position', render: (u) => u.position },
        { label: 'Phone', render: (u) => u.phone },
        { label: 'Salary', render: (u) => money(u.salary, currency) },
        { label: 'Status', render: (u) => <Badge value={u.active} label={u.active ? 'Active' : 'Disabled'} /> },
      ]}
    />
  );
}
