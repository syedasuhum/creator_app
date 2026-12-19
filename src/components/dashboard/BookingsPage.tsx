import { useEffect, useMemo, useState } from 'react';
import { CalendarClock, Check, ChevronRight, Mail, Phone, Play, Sparkles, Video, X } from 'lucide-react';
import { useApp } from '@/lib/AppContext';
import { Badge, Button, Input, Modal } from '@/components/ui';
import { rescheduleBooking, updateBookingStatus } from '@/lib/db';
import { formatDate, formatTime, getAvailableSlots, todayISO } from '@/lib/time';
import type { Booking, BookingStatus } from '@/lib/types';

const FILTERS: Array<{ id: 'all' | BookingStatus; label: string }> = [
  { id: 'all', label: 'All bookings' },
  { id: 'pending', label: 'Pending' },
  { id: 'accepted', label: 'Accepted' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
  { id: 'rejected', label: 'Rejected' },
];

function bookingStart(booking: Booking): number {
  return new Date(`${booking.booking_date}T${booking.start_time.slice(0, 5)}:00`).getTime();
}

function minutesUntil(booking: Booking, now: number): number {
  return (bookingStart(booking) - now) / 60000;
}

function initials(name: string): string {
  return name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase();
}

function DayTile({ booking }: { booking: Booking }) {
  const date = new Date(`${booking.booking_date}T12:00:00`);
  const today = booking.booking_date === todayISO();
  return (
    <div className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg ${today ? 'bg-[#202027] text-white' : 'bg-[#f1f1f0] text-[#555560]'}`}>
      <span className="text-[8px] font-medium uppercase">{today ? 'Today' : date.toLocaleDateString('en-US', { weekday: 'short' })}</span>
      <span className="text-[16px] font-semibold leading-4">{date.getDate()}</span>
    </div>
  );
}

export function BookingsPage({ onOpenAvailability }: { onOpenAvailability?: () => void }) {
  const { bookings, profile, availability, blockedDates, refreshBookings } = useApp();
  const [filter, setFilter] = useState<'all' | BookingStatus>('all');
  const [detail, setDetail] = useState<Booking | null>(null);
  const [reschedule, setReschedule] = useState<Booking | null>(null);
  const [callPopup, setCallPopup] = useState<Booking | null>(null);
  const [dismissedCallId, setDismissedCallId] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const pending = useMemo(() => bookings.filter((booking) => booking.status === 'pending').sort((a, b) => bookingStart(a) - bookingStart(b)), [bookings]);
  const upcoming = useMemo(() => bookings.filter((booking) => booking.status === 'accepted' && bookingStart(booking) >= Date.now() - booking.duration_minutes * 60000).sort((a, b) => bookingStart(a) - bookingStart(b)), [bookings, now]);
  const nextCall = upcoming[0] ?? null;
  const filtered = filter === 'all' ? bookings : bookings.filter((booking) => booking.status === filter);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!nextCall) return;
    const remaining = minutesUntil(nextCall, now);
    if (remaining <= 10 && remaining >= -nextCall.duration_minutes && dismissedCallId !== nextCall.id) setCallPopup(nextCall);
  }, [dismissedCallId, nextCall, now]);

  const setStatus = async (booking: Booking, status: BookingStatus) => {
    setBusy(true);
    setError('');
    try {
      await updateBookingStatus(booking.id, status);
      await refreshBookings();
      setDetail(null);
    } catch {
      setError('Could not update this booking. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const openReschedule = (booking: Booking) => {
    setReschedule(booking);
    setNewDate(booking.booking_date);
    setNewTime(booking.start_time.slice(0, 5));
    setError('');
  };

  const submitReschedule = async () => {
    if (!reschedule || !newDate || !newTime) return;
    const free = getAvailableSlots(newDate, availability, blockedDates.filter((date) => date !== newDate), bookings.filter((booking) => booking.id !== reschedule.id), reschedule.duration_minutes, profile?.buffer_minutes ?? 0);
    if (!free.includes(newTime)) {
      setError('That time is not free for this duration. Pick another slot.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await rescheduleBooking(reschedule.id, newDate, newTime);
      await refreshBookings();
      setReschedule(null);
      setDetail(null);
    } catch {
      setError('Could not reschedule this booking. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const pendingActions = (booking: Booking) => (
    <div className="flex shrink-0 items-center gap-2">
      <Button variant="secondary" className="h-8 px-3 text-[10px]" disabled={busy} onClick={() => void setStatus(booking, 'rejected')}>Decline</Button>
      <Button className="h-8 px-3 text-[10px]" disabled={busy} onClick={() => void setStatus(booking, 'accepted')}>Accept</Button>
    </div>
  );

  return (
    <div className="max-w-[1050px]">
      <div className="flex items-start justify-between gap-4">
        <div><h1 className="text-[25px] font-semibold tracking-[-0.04em] text-[#25252c]">Bookings</h1><p className="mt-1 text-[12px] text-neutral-500">Manage 1:1 call requests from fans and brands, and your upcoming calls.</p></div>
        <Button variant="secondary" onClick={onOpenAvailability} className="h-9 shrink-0 px-3 text-[10px]"><CalendarClock size={13} /> Manage availability &amp; pricing</Button>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[['Total live streams', 0], ['Total video calls', bookings.length], ['Total audio calls', 0], ['Total bookings', bookings.length]].map(([label, value]) => <div key={String(label)} className="rounded-lg border border-[#e3e3e5] bg-white px-3 py-3"><p className="text-[10px] text-neutral-500">{label}</p><p className="mt-1 text-[19px] font-semibold text-[#303039]">{Number(value).toLocaleString()}</p><p className="mt-1 text-[9px] text-emerald-600">{bookings.length ? 'Updated from bookings' : 'No bookings yet'}</p></div>)}
      </div>
      {error && <p className="mt-4 text-[12px] text-red-600">{error}</p>}

      <div className="mt-7 grid gap-5 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="min-w-0">
          <div className="mb-3 flex items-center justify-between"><h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#696a74]">Needs your response <span className="ml-1 rounded-full bg-[#f0f0ef] px-1.5 py-0.5 text-[9px]">{pending.length}</span></h2><span className="text-[10px] text-neutral-400">Unanswered requests expire after 48h</span></div>
          <div className="space-y-3">{pending.length === 0 ? <div className="rounded-xl border border-dashed border-[#dcdce0] bg-white px-5 py-8 text-center text-[12px] text-neutral-500">No booking requests need your response.</div> : pending.map((booking) => <div key={booking.id} className="rounded-xl border border-[#e2e2e5] bg-white p-3.5"><div className="flex flex-wrap items-center justify-between gap-3"><button type="button" onClick={() => setDetail(booking)} className="flex min-w-0 items-center gap-2.5 text-left"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#f0f0ef] text-[10px] font-semibold text-[#555560]">{initials(booking.visitor_name)}</span><span className="min-w-0"><span className="block truncate text-[12px] font-semibold text-[#34343e]">{booking.visitor_name}</span><span className="block text-[10px] text-neutral-500">Video · {booking.duration_minutes} min · {booking.purpose || 'First-time booking'}</span></span></button>{pendingActions(booking)}</div><div className="mt-3 flex items-center justify-between border-t border-[#f0f0f1] pt-3 text-[10px] text-[#555560]"><span>{formatDate(booking.booking_date)} · {formatTime(booking.start_time.slice(0, 5))}</span><button type="button" onClick={() => setDetail(booking)} className="font-medium hover:underline">View details <ChevronRight size={12} className="inline" /></button></div></div>)}</div>

          <div className="mb-3 mt-8 flex items-center justify-between"><h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#696a74]">Upcoming <span className="ml-1 rounded-full bg-[#f0f0ef] px-1.5 py-0.5 text-[9px]">{upcoming.length}</span></h2><span className="text-[10px] text-neutral-400">Your accepted calls</span></div>
          <div className="overflow-hidden rounded-xl border border-[#e2e2e5] bg-white">{upcoming.length === 0 ? <p className="px-5 py-8 text-center text-[12px] text-neutral-500">No upcoming calls yet.</p> : upcoming.slice(0, 5).map((booking) => { const remaining = minutesUntil(booking, now); return <div key={booking.id} className="flex flex-wrap items-center gap-3 border-b border-[#f0f0f1] px-3.5 py-3 last:border-0"><DayTile booking={booking} /><div className="min-w-[150px] flex-1"><p className="text-[12px] font-semibold text-[#3b3b45]">{booking.visitor_name}</p><p className="mt-1 text-[10px] text-neutral-500">Video · {formatTime(booking.start_time.slice(0, 5))} · {booking.duration_minutes} min</p></div>{remaining > 0 && remaining <= 10 && <span className="rounded-full bg-emerald-50 px-2 py-1 text-[9px] font-medium text-emerald-700">Starts in {Math.ceil(remaining)} min</span>}<Button variant="secondary" className="h-8 px-3 text-[10px]" onClick={() => setDetail(booking)}>{remaining > 0 && remaining <= 10 ? <><Video size={12} /> Join</> : 'Details'}</Button></div>; })}</div>

          <div className="mt-8 flex flex-wrap gap-2 border-b border-[#e6e6e8] pb-3">{FILTERS.map((item) => <button key={item.id} type="button" onClick={() => setFilter(item.id)} className={`rounded-full px-3 py-1.5 text-[10px] font-medium ${filter === item.id ? 'bg-[#24242b] text-white' : 'bg-[#f1f1f0] text-[#5b5b66]'}`}>{item.label}</button>)}</div>
          <div className="mt-3 rounded-xl border border-[#e2e2e5] bg-white">{filtered.length === 0 ? <p className="px-5 py-8 text-center text-[12px] text-neutral-500">No bookings in this view.</p> : filtered.map((booking) => <div key={booking.id} className="flex flex-wrap items-center gap-3 border-b border-[#f0f0f1] px-4 py-3 last:border-0"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#f0f0ef] text-[9px] font-semibold text-[#555560]">{initials(booking.visitor_name)}</span><button type="button" onClick={() => setDetail(booking)} className="min-w-[140px] flex-1 text-left"><p className="text-[11px] font-semibold text-[#3b3b45]">{booking.visitor_name}</p><p className="mt-1 text-[10px] text-neutral-500">{formatDate(booking.booking_date)} · {formatTime(booking.start_time.slice(0, 5))} · {booking.duration_minutes} min</p></button><Badge status={booking.status} />{booking.status === 'pending' && pendingActions(booking)}{booking.status === 'accepted' && <Button variant="secondary" className="h-8 px-3 text-[10px]" onClick={() => openReschedule(booking)}>Reschedule</Button>}</div>)}</div>
        </div>

        <aside className="space-y-4"><section className="rounded-xl bg-[#202027] p-4 text-white shadow-lg"><div className="flex items-center justify-between"><p className="text-[10px] text-neutral-300">Next call</p><span className="rounded-full bg-white/10 px-2 py-1 text-[9px] text-neutral-300">{nextCall ? `in ${Math.max(1, Math.ceil(minutesUntil(nextCall, now)))} min` : 'No calls'}</span></div>{nextCall ? <><div className="mt-4 flex items-center gap-2.5"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-[10px]">{initials(nextCall.visitor_name)}</span><div><p className="text-[12px] font-semibold">{nextCall.visitor_name}</p><p className="mt-0.5 text-[10px] text-neutral-400">{formatTime(nextCall.start_time.slice(0, 5))} · Video · {nextCall.duration_minutes} min</p></div></div><Button onClick={() => setCallPopup(nextCall)} className="mt-4 h-8 w-full bg-white text-[10px] text-[#25252c] hover:bg-neutral-200"><Play size={12} /> Join call</Button><p className="mt-3 text-[9px] text-neutral-500">Check your camera and mic before the call begins.</p></> : <p className="mt-4 text-[11px] leading-5 text-neutral-400">Accept a booking request to see your next call here.</p>}</section><section className="rounded-xl border border-[#e2e2e5] bg-white p-4"><div className="flex items-center gap-2"><Sparkles size={14} className="text-[#777780]" /><h2 className="text-[12px] font-semibold text-[#3c3c46]">Your recent conversations</h2></div><p className="mt-2 text-[10px] leading-4 text-neutral-500">Review summaries and follow up on your latest brand conversations.</p></section></aside>
      </div>

      <Modal open={!!detail} onClose={() => setDetail(null)}>{detail && <div><h2 className="text-lg font-semibold">{detail.visitor_name}</h2><div className="mt-1"><Badge status={detail.status} /></div><dl className="mt-4 space-y-2.5 text-sm"><div className="flex items-center gap-2.5"><Mail size={15} className="text-neutral-400" /><a href={`mailto:${detail.visitor_email}`} className="text-neutral-700 hover:underline">{detail.visitor_email}</a></div>{detail.visitor_phone && <div className="flex items-center gap-2.5"><Phone size={15} className="text-neutral-400" /><span>{detail.visitor_phone}</span></div>}<div className="pt-2"><dt className="text-xs font-medium uppercase tracking-wide text-neutral-400">Call</dt><dd>{formatDate(detail.booking_date)} · {formatTime(detail.start_time.slice(0, 5))} · {detail.duration_minutes} min</dd></div>{detail.purpose && <div className="pt-2"><dt className="text-xs font-medium uppercase tracking-wide text-neutral-400">Purpose</dt><dd className="mt-1 leading-relaxed">{detail.purpose}</dd></div>}</dl><div className="mt-6 flex gap-2">{detail.status === 'pending' && pendingActions(detail)}{detail.status === 'accepted' && <><Button variant="secondary" className="flex-1 py-2" onClick={() => openReschedule(detail)}>Reschedule</Button><Button className="flex-1 py-2" disabled={busy} onClick={() => void setStatus(detail, 'completed')}>Mark Completed</Button></>}</div></div>}</Modal>
      <Modal open={!!reschedule} onClose={() => setReschedule(null)}>{reschedule && <div><h2 className="text-lg font-semibold">Reschedule Call</h2><p className="mt-1 text-sm text-neutral-500">{reschedule.visitor_name} · {reschedule.duration_minutes} min call</p><div className="mt-4 space-y-3"><Input type="date" min={todayISO()} value={newDate} onChange={(event) => setNewDate(event.target.value)} /><select value={newTime} onChange={(event) => setNewTime(event.target.value)} className="w-full rounded-lg border border-neutral-300 bg-white px-3.5 py-2.5 text-sm"><option value="">Select a time</option>{newDate && getAvailableSlots(newDate, availability, blockedDates.filter((date) => date !== newDate), bookings.filter((booking) => booking.id !== reschedule.id), reschedule.duration_minutes, profile?.buffer_minutes ?? 0).map((slot) => <option key={slot} value={slot}>{formatTime(slot)}</option>)}</select>{error && <p className="text-sm text-red-600">{error}</p>}<div className="flex gap-2"><Button variant="secondary" className="flex-1 py-2" onClick={() => setReschedule(null)}>Cancel</Button><Button className="flex-1 py-2" disabled={busy || !newDate || !newTime} onClick={() => void submitReschedule()}>Confirm New Time</Button></div></div></div>}</Modal>
      <Modal open={!!callPopup} onClose={() => { if (callPopup) setDismissedCallId(callPopup.id); setCallPopup(null); }}>{callPopup && <div className="text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#202027] text-white"><Video size={20} /></div><h2 className="mt-4 text-[18px] font-semibold">Your call is starting soon</h2><p className="mt-1 text-[13px] text-neutral-500">{minutesUntil(callPopup, now) > 0 ? `Starts in ${Math.max(1, Math.ceil(minutesUntil(callPopup, now)))} minutes` : 'Your call window is open now'}</p><div className="mt-5 rounded-lg bg-[#f3f3f1] px-4 py-3 text-left"><p className="text-[12px] font-semibold">{callPopup.visitor_name}</p><p className="mt-1 text-[11px] text-neutral-500">{formatTime(callPopup.start_time.slice(0, 5))} · Video · {callPopup.duration_minutes} min</p></div><Button className="mt-5 h-10 w-full" onClick={() => { setDismissedCallId(callPopup.id); setCallPopup(null); }}><Play size={14} /> Join call</Button><button type="button" onClick={() => { setDismissedCallId(callPopup.id); setCallPopup(null); }} className="mt-3 text-[11px] text-neutral-500 hover:underline">Remind me later</button></div>}</Modal>
    </div>
  );
}
