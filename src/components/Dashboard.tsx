
import {
  Home,
  CalendarDays,
  MessageCircle,
  ChartNoAxesColumn,
  Handshake,
  Zap,
  CalendarClock,
  Wallet,
  BookOpen,
  ChevronRight,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';

import { useApp } from '@/lib/AppContext';
import type { PageId } from '@/components/Dashboard';

interface SidebarProps {
  activePage: string;
  onNavigate: (id: PageId) => void;
}

export function Sidebar({ activePage, onNavigate }: SidebarProps) {
  const { profile } = useApp();

  const name = profile?.full_name || 'Karina Dang';
  const initials = name
    .split(' ')
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const sections = [
    {
      title: 'OVERVIEW',
      items: [
        { label: 'Home', id: 'home', icon: Home },
        { label: 'Bookings', id: 'bookings', icon: CalendarDays },
        { label: 'Messages', id: 'messages', icon: MessageCircle },
        { label: 'Analytics', id: 'analytics', icon: ChartNoAxesColumn },
      ],
    },
    {
      title: 'MAIN',
      items: [
        {
          label: 'Brands & Work',
          id: 'brands',
          icon: Handshake,
          notification: 3,
        },
        { label: 'DM Automation', id: 'dm-automation', icon: Zap },
        {
          label: 'Scheduling Posts',
          id: 'scheduling-posts',
          icon: CalendarClock,
        },
      ],
    },
    {
      title: 'MORE',
      items: [
        { label: 'Wallet & Earnings', id: 'wallet', icon: Wallet },
        { label: 'Learn & Earn', id: 'learn', icon: BookOpen },
      ],
    },
  ];

  return (
    <aside className="fixed left-0 top-0 z-40 flex h-screen w-[180px] flex-col border-r border-neutral-200 bg-[#F5F6F9] px-[13px]">

      {/* Website / Brand */}
      <div className="mb-7 mt-5 flex items-center gap-2 px-1">
        <div className="flex h-7 w-7 items-center justify-center rounded-md bg-neutral-900 text-sm font-bold text-white">
          C
        </div>
        <span className="text-[13px] font-semibold tracking-tight text-neutral-900">
          Creators.app
        </span>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto">
        {sections.map((section) => (
          <div key={section.title} className="mb-5">

            <p className="mb-2 px-2 text-[10px] font-medium text-neutral-500">
              {section.title}
            </p>

            <div className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon;
                const active = activePage === item.id;

                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id as PageId)}
                    className={`flex h-[38px] w-full items-center gap-3 rounded-md px-2.5 text-left text-[13px] transition ${
                      active
                        ? 'border border-neutral-200 bg-white text-neutral-900 shadow-sm'
                        : 'border border-transparent text-neutral-700 hover:bg-white/70'
                    }`}
                  >
                    <Icon size={14} strokeWidth={1.6} />

                    <span className="flex-1 whitespace-nowrap">
                      {item.label}
                    </span>

                    {'notification' in item && (
                      <span className="flex h-[17px] w-[17px] items-center justify-center rounded-full bg-red-500 text-[10px] font-semibold text-white">
                        {item.notification}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Creator Profile */}
      <div className="mb-5 mt-auto">
        <button className="flex w-full items-center gap-2 rounded-xl border border-neutral-200 bg-white px-2 py-2.5 shadow-sm">

          <div className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full bg-neutral-900 text-[10px] font-medium text-white">
            {initials}
          </div>

          <div className="min-w-0 flex-1 text-left">
            <p className="truncate text-[12px] font-medium text-neutral-900">
              {name}
            </p>
            <p className="truncate text-[9px] text-neutral-500">
              {profile?.email || 'karina.dang.design@gmail.com'}
            </p>
          </div>

          <div className="flex flex-col text-neutral-400">
            <ChevronUp size={12} />
            <ChevronDown size={12} />
          </div>

        </button>
      </div>
    </aside>
  );
}
