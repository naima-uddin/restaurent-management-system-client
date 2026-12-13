'use client';

import { CrudPage } from '@/components/CrudPage';
import { Badge } from '@/components/ui';
import { money, toDateInput } from '@/lib/api';
import { useSettings } from '@/lib/hooks';
import type { RestaurantEvent } from '@/lib/types';

export default function EventsPage() {
  const { currency } = useSettings();
  return (
    <CrudPage<RestaurantEvent>
      title="Events & BBQ Nights"
      subtitle="Create special events (BBQ night, buffet, live music). Customers can be booked into them from Bookings."
      endpoint="/events"
      itemName="event"
      defaults={{ title: '', type: 'bbq', date: toDateInput(new Date()), startTime: '19:00', endTime: '23:00', pricePerPerson: '', capacity: 50, description: '', active: true }}
      toForm={(e) => ({ ...e, date: toDateInput(e.date) })}
      fields={[
        { name: 'title', label: 'Title', required: true, placeholder: 'Friday BBQ Night' },
        {
          name: 'type',
          label: 'Type',
          type: 'select',
          options: [
            { value: 'bbq', label: 'BBQ Night' },
            { value: 'buffet', label: 'Buffet' },
            { value: 'party', label: 'Party Night' },
            { value: 'live-music', label: 'Live Music' },
            { value: 'other', label: 'Other' },
          ],
        },
        { name: 'date', label: 'Date', type: 'date', required: true },
        { name: 'pricePerPerson', label: `Price per person (${currency})`, type: 'number' },
        { name: 'startTime', label: 'Start time', type: 'time' },
        { name: 'endTime', label: 'End time', type: 'time' },
        { name: 'capacity', label: 'Capacity (persons)', type: 'number' },
        { name: 'active', label: 'Open for booking', type: 'checkbox' },
        { name: 'description', label: 'Description', type: 'textarea' },
      ]}
      columns={[
        { label: 'Event', render: (e) => <div><div className="font-medium">{e.title}</div><div className="text-xs text-slate-500">{e.description}</div></div> },
        { label: 'Type', render: (e) => <span className="capitalize">{e.type}</span> },
        { label: 'Date', render: (e) => `${new Date(e.date).toLocaleDateString()} ${e.startTime ?? ''}–${e.endTime ?? ''}` },
        { label: 'Price/person', render: (e) => money(e.pricePerPerson, currency) },
        { label: 'Capacity', render: (e) => e.capacity },
        { label: 'Status', render: (e) => <Badge value={e.active} label={e.active ? 'Open' : 'Closed'} /> },
      ]}
    />
  );
}
