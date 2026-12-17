import { useState } from 'react';
import {
  CalendarDays,
  CalendarX,
  CircleDollarSign,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Tag,
  User,
  X,
} from 'lucide-react';
import { useApp } from '@/lib/AppContext';
import { DashboardHome } from '@/components/dashboard/DashboardHome';
import { ProfilePage } from '@/components/dashboard/ProfilePage';
import { AvailabilityPage } from '@/components/dashboard/AvailabilityPage';
import { BookingsPage } from '@/components/dashboard/BookingsPage';
import { CalendarPage } from '@/components/dashboard/CalendarPage';
import { PricingPage } from '@/components/dashboard/PricingPage';
import { EarningsPage } from '@/components/dashboard/EarningsPage';
import { SettingsPage } from '@/components/dashboard/SettingsPage';

const NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'profile', label: 'My Profile', icon: User },
  { id: 'availability', label: 'Availability', icon: CalendarDays },
  { id: 'bookings', label: 'Bookings', icon: CalendarX },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'pricing', label: 'Pricing', icon: Tag },
  { id: 'earnings', label: 'Earnings', icon: CircleDollarSign },
  { id: 'settings', label: 'Settings', icon: Settings },
] as const;

type PageId = (typeof NAV)[number]['id'];

export type { PageId };

export function Dashboard({ onLogout }: { onLogout: () => void }) {
  const { profile, bookings } = useApp();
  const [page, setPage] = useState<PageId>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navigate = (id: PageId) => {
    setPage(id);
    setSidebarOpen(false);
  };

  const pendingCount = bookings.filter((b) => b.status === 'pending').length;

  const content = () => {
    switch (page) {
      case 'dashboard':
        return <DashboardHome onNavigate={navigate} />;
      case 'profile':
        return <ProfilePage />;
      case 'availability':
        return <AvailabilityPage />;
      case 'bookings':
        return <BookingsPage />;
      case 'calendar':
        return <CalendarPage />;
      case 'pricing':
        return <PricingPage />;
      case 'earnings':
        return <EarningsPage />;
      case 'settings':
        return <SettingsPage />;
    }
  };

  const sidebar = (
    <div className="flex h-full w-64 flex-col border-r border-neutral-200 bg-white">
      <div className="flex items-center gap-2 border-b border-neutral-200 px-5 py-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-900 text-sm font-semibold text-white">
          {(profile?.full_name ?? 'C')[0].toUpperCase()}
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{profile?.full_name ?? 'Creator'}</p>
          <p className="text-xs text-neutral-400">Creator Studio</p>
        </div>
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
        {NAV.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => navigate(id)}
            className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
              page === id
                ? 'bg-neutral-900 text-white'
                : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
            }`}
          >
            <Icon size={16} />
            <span className="flex-1 text-left">{label}</span>
            {id === 'bookings' && pendingCount > 0 && (
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                  page === id ? 'bg-white text-neutral-900' : 'bg-neutral-900 text-white'
                }`}
              >
                {pendingCount}
              </span>
            )}
          </button>
        ))}
        <button
          onClick={onLogout}
          className="mt-2 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-neutral-600 transition-colors hover:bg-red-50 hover:text-red-600"
        >
          <LogOut size={16} />
          Logout
        </button>
      </nav>
      <div className="border-t border-neutral-200 p-4">
        <p className="text-xs leading-relaxed text-neutral-400">
          Visitors book you from your public page — no fan accounts, ever.
        </p>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-neutral-50">
      <div className="hidden lg:block">{sidebar}</div>
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-neutral-950/50" onClick={() => setSidebarOpen(false)} />
          <div className="relative h-full w-64 animate-slide-in">{sidebar}</div>
        </div>
      )}
      <div className="flex-1">
        <header className="flex items-center justify-between border-b border-neutral-200 bg-white px-5 py-3 lg:hidden">
          <span className="font-semibold">Creator Studio</span>
          <button onClick={() => setSidebarOpen((v) => !v)} className="rounded-lg p-2 hover:bg-neutral-100">
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </header>
        <main className="mx-auto max-w-5xl p-5 sm:p-8">{content()}</main>
      </div>
    </div>
  );
}
