'use client';

import { CrudPage } from '@/components/CrudPage';
import { Badge } from '@/components/ui';
import { money } from '@/lib/api';
import { useSettings } from '@/lib/hooks';
import type { MenuItem } from '@/lib/types';

const CATEGORIES = ['Starters', 'Soups', 'Main Course', 'Fast Food', 'BBQ', 'Desserts', 'Drinks', 'Set Menu'];

export default function MenuPage() {
  const { currency } = useSettings();
  return (
    <CrudPage<MenuItem>
      title="Menu & Pricing"
      subtitle="Add dishes, set selling price and cost price. Cost is used to calculate profit."
      endpoint="/menu"
      itemName="menu item"
      defaults={{ name: '', category: 'Main Course', price: '', cost: '', preparationTime: 15, available: true, description: '', image: '' }}
      filter={(m, q) => m.name.toLowerCase().includes(q) || m.category.toLowerCase().includes(q)}
      fields={[
        { name: 'name', label: 'Name', required: true },
        { name: 'category', label: 'Category', required: true, list: CATEGORIES },
        { name: 'price', label: `Selling price (${currency})`, type: 'number', required: true },
        { name: 'cost', label: `Cost price (${currency})`, type: 'number', hint: 'Ingredient cost per plate' },
        { name: 'preparationTime', label: 'Prep time (minutes)', type: 'number' },
        { name: 'image', label: 'Image URL', placeholder: 'https://…' },
        { name: 'description', label: 'Description', type: 'textarea' },
        { name: 'available', label: 'Available for ordering', type: 'checkbox' },
      ]}
      columns={[
        {
          label: 'Item',
          render: (m) => (
            <div className="flex items-center gap-3">
              {m.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.image} alt="" className="h-10 w-10 rounded object-cover" />
              ) : (
                <div className="flex h-10 w-10 items-center justify-center rounded bg-slate-100">🍽️</div>
              )}
              <div>
                <div className="font-medium">{m.name}</div>
                <div className="text-xs text-slate-500">{m.description}</div>
              </div>
            </div>
          ),
        },
        { label: 'Category', render: (m) => m.category },
        { label: 'Price', render: (m) => <b>{money(m.price, currency)}</b> },
        { label: 'Cost', render: (m) => money(m.cost, currency) },
        {
          label: 'Margin',
          render: (m) => {
            const pct = m.price ? Math.round(((m.price - m.cost) / m.price) * 100) : 0;
            return <span className={pct >= 50 ? 'text-emerald-600' : pct >= 25 ? 'text-amber-600' : 'text-red-600'}>{money(m.price - m.cost, currency)} ({pct}%)</span>;
          },
        },
        { label: 'Status', render: (m) => <Badge value={m.available} label={m.available ? 'Available' : 'Unavailable'} /> },
      ]}
    />
  );
}
