'use client';

import { CrudPage } from '@/components/CrudPage';
import { Badge } from '@/components/ui';
import { api } from '@/lib/api';
import type { Table } from '@/lib/types';

export default function TablesPage() {
  return (
    <CrudPage<Table>
      title="Tables"
      subtitle="Table status changes automatically when orders are placed and paid."
      endpoint="/tables"
      itemName="table"
      defaults={{ number: '', name: '', capacity: 4, location: 'Main Hall', status: 'available' }}
      fields={[
        { name: 'number', label: 'Table number', type: 'number', required: true },
        { name: 'name', label: 'Display name', placeholder: 'e.g. Window 1' },
        { name: 'capacity', label: 'Seats', type: 'number', required: true },
        { name: 'location', label: 'Area', list: ['Main Hall', 'Rooftop', 'Family Zone', 'VIP Room', 'Outdoor'] },
        {
          name: 'status',
          label: 'Status',
          type: 'select',
          options: [
            { value: 'available', label: 'Available' },
            { value: 'occupied', label: 'Occupied' },
            { value: 'reserved', label: 'Reserved' },
          ],
        },
      ]}
      columns={[
        { label: 'No.', render: (t) => <b>#{t.number}</b> },
        { label: 'Name', render: (t) => t.name },
        { label: 'Seats', render: (t) => t.capacity },
        { label: 'Area', render: (t) => t.location },
        { label: 'Status', render: (t) => <Badge value={t.status} /> },
      ]}
      extraActions={(t, reload) =>
        t.status !== 'available' ? (
          <button
            className="btn-secondary btn-sm"
            onClick={async () => {
              await api(`/tables/${t._id}`, { method: 'PUT', body: { status: 'available' } });
              reload();
            }}
          >
            Free
          </button>
        ) : null
      }
    />
  );
}
