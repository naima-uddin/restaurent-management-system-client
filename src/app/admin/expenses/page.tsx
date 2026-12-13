'use client';

import { CrudPage } from '@/components/CrudPage';
import { money, toDateInput } from '@/lib/api';
import { useSettings } from '@/lib/hooks';
import type { Expense } from '@/lib/types';

const CATS = ['salary', 'rent', 'utilities', 'ingredients', 'maintenance', 'marketing', 'other'];

export default function ExpensesPage() {
  const { currency } = useSettings();
  return (
    <CrudPage<Expense>
      title="Expenses"
      subtitle="Rent, salaries, bills and other costs. These are subtracted to calculate net profit."
      endpoint="/expenses"
      itemName="expense"
      defaults={{ title: '', category: 'other', amount: '', date: toDateInput(new Date()), note: '' }}
      toForm={(e) => ({ ...e, date: toDateInput(e.date) })}
      filter={(e, q) => e.title.toLowerCase().includes(q) || e.category.includes(q)}
      fields={[
        { name: 'title', label: 'Title', required: true, placeholder: 'December rent' },
        { name: 'category', label: 'Category', type: 'select', options: CATS.map((c) => ({ value: c, label: c[0].toUpperCase() + c.slice(1) })) },
        { name: 'amount', label: `Amount (${currency})`, type: 'number', required: true },
        { name: 'date', label: 'Date', type: 'date', required: true },
        { name: 'note', label: 'Note', type: 'textarea' },
      ]}
      columns={[
        { label: 'Date', render: (e) => new Date(e.date).toLocaleDateString() },
        { label: 'Title', render: (e) => <div><div className="font-medium">{e.title}</div><div className="text-xs text-slate-500">{e.note}</div></div> },
        { label: 'Category', render: (e) => <span className="capitalize">{e.category}</span> },
        { label: 'Amount', render: (e) => <b className="text-red-600">{money(e.amount, currency)}</b> },
      ]}
    />
  );
}
