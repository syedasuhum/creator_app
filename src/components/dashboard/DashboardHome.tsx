import { useMemo } from 'react';
import { CalendarX, Clock, DollarSign, Users } from 'lucide-react';
import { useApp } from '@/lib/AppContext';
import { Badge } from '@/components/ui';
import { formatDate, formatTime, todayISO } from '@/lib/time';
import type { PageId } from '@/components/Dashboard';

export function DashboardHome({ onNavigate }: { onNavigate: (id: PageId) => void }) {
  const { bookings, profile, availability, blockedDates } = useApp();

  const stats = useMemo(() => {
    const accepted = bookings.filter((b) => b.status === 'accepted' || b.status === 'completed');
    const revenue = accepted.reduce((sum, b) => {
      const d = profile?.call_durations.find((c) => c.minutes === b.duration_minutes);
      return sum + (d?.price ?? 0);
    }, 0);
    return {
      upcoming: bookings.filter((b) => b.booking_date >= todayISO() && b.status === 'accepted').length,
      pending: bookings.filter((b) => b.status === 'pending').length,
      completed: bookings.filter((b) => b.status === 'completed').length,
      revenue,
    };
  }, [bookings, profile]);

  const upcoming = bookings
    .filter((b) => b.booking_date >= todayISO() && ['pending', 'accepted'].includes(b.status))
    .slice(0, 5);

  const cards = [
    { label: 'Upcoming Calls', value: stats.upcoming, icon: Clock },
    { label: 'Pending Requests', value: stats.pending, icon: Users },
    { label: 'Completed Calls', value: stats.completed, icon: CalendarX },
    { label: 'Total Earnings', value: `$${stats.revenue}`, icon: DollarSign },
  ];

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
      <p className="mt-1 text-sm text-neutral-500">Welcome back, {profile?.full_name ?? 'Creator'}.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-xl border border-neutral-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wide text-neutral-500">{label}</span>
              <Icon size={16} className="text-neutral-400" />
            </div>
            <p className="mt-2 text-2xl font-semibold">{value}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 rounded-xl border border-neutral-200 bg-white">
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
          <h2 className="font-semibold">Upcoming Bookings</h2>
          <button onClick={() => onNavigate('bookings')} className="text-sm text-neutral-500 hover:text-neutral-900">
            View all
          </button>
        </div>
        {upcoming.length === 0 ? (
          <p className="px-5 py-8 text-sm text-neutral-500">No upcoming bookings yet. Share your public page to get booked.</p>
        ) : (
          <ul className="divide-y divide-neutral-100">
            {upcoming.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-sm">
                <div>
                  <p className="font-medium">{b.visitor_name}</p>
                  <p className="text-xs text-neutral-500">
                    {formatDate(b.booking_date)} · {formatTime(b.start_time.slice(0, 5))} · {b.duration_minutes} min
                  </p>
                </div>
                <Badge status={b.status} />
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <button
          onClick={() => onNavigate('availability')}
          className="flex-1 rounded-xl border border-neutral-200 bg-white p-4 text-left text-sm hover:border-neutral-900"
        >
          <span className="font-medium">Set your availability</span>
          <p className="mt-0.5 text-xs text-neutral-500">
            {availability.filter((a) => a.is_active).length} active days · {blockedDates.length} blocked dates
          </p>
        </button>
        <button
          onClick={() => onNavigate('pricing')}
          className="flex-1 rounded-xl border border-neutral-200 bg-white p-4 text-left text-sm hover:border-neutral-900"
        >
          <span className="font-medium">Update pricing</span>
          <p className="mt-0.5 text-xs text-neutral-500">
            {profile?.call_durations.map((d) => `${d.minutes}min`).join(' · ')}
          </p>
        </button>
      </div>
    </div>
  );
}
