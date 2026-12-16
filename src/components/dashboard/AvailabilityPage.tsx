import { useEffect, useState } from 'react';
import { CalendarOff, Plus, Save, Trash2 } from 'lucide-react';
import { useApp } from '@/lib/AppContext';
import { Button, Field, Input, Select } from '@/components/ui';
import { addBlockedDate, removeBlockedDate, saveAvailability } from '@/lib/db';
import { formatDate, TIMEZONES, todayISO, WEEKDAYS } from '@/lib/time';
import type { AvailabilityRule, TimeSlot } from '@/lib/types';

export function AvailabilityPage() {
  const { availability, blockedDates, profile, refreshBookings, bookings, saveProfile } = useApp();
  const [rules, setRules] = useState<AvailabilityRule[]>(availability);
  const [timezone, setTimezone] = useState(profile?.timezone ?? 'UTC');
  const [buffer, setBuffer] = useState(profile?.buffer_minutes ?? 10);
  const [newBlock, setNewBlock] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setRules(availability);
  }, [availability]);
  useEffect(() => {
    if (profile) {
      setTimezone(profile.timezone);
      setBuffer(profile.buffer_minutes);
    }
  }, [profile]);

  const updateRule = (weekday: number, patch: Partial<AvailabilityRule>) => {
    setSaved(false);
    setRules((prev) => prev.map((r) => (r.weekday === weekday ? { ...r, ...patch } : r)));
  };

  const toggleDay = (rule: AvailabilityRule, active: boolean) => {
    updateRule(rule.weekday, {
      is_active: active,
      slots: active && rule.slots.length === 0 ? [{ start: '09:00', end: '17:00' }] : rule.slots,
    });
  };

  const updateSlot = (weekday: number, index: number, patch: Partial<TimeSlot>) => {
    setSaved(false);
    setRules((prev) =>
      prev.map((r) =>
        r.weekday === weekday
          ? { ...r, slots: r.slots.map((s, i) => (i === index ? { ...s, ...patch } : s)) }
          : r
      )
    );
  };

  const addSlot = (weekday: number) => {
    setSaved(false);
    setRules((prev) =>
      prev.map((r) => (r.weekday === weekday ? { ...r, slots: [...r.slots, { start: '10:00', end: '11:00' }] } : r))
    );
  };

  const removeSlot = (weekday: number, index: number) => {
    setSaved(false);
    setRules((prev) =>
      prev.map((r) => (r.weekday === weekday ? { ...r, slots: r.slots.filter((_, i) => i !== index) } : r))
    );
  };

  const handleSave = async () => {
    for (const r of rules) {
      if (!r.is_active) continue;
      for (const s of r.slots) {
        if (s.start >= s.end) {
          setError(`On ${WEEKDAYS[r.weekday]}, a slot starts after it ends. Fix the times and save again.`);
          return;
        }
      }
    }
    setError('');
    setSaving(true);
    try {
      await saveAvailability(rules);
      await saveProfile({ ...profile!, timezone, buffer_minutes: buffer });
      setSaved(true);
    } catch {
      setError('Could not save availability. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleBlockDate = async () => {
    if (!newBlock) return;
    if (newBlock < todayISO()) {
      setError('You cannot block a date in the past.');
      return;
    }
    setError('');
    try {
      await addBlockedDate(newBlock);
      setNewBlock('');
    } catch {
      setError('Could not block that date. It may already be blocked.');
    }
  };

  const upcoming = bookings
    .filter((b) => b.booking_date >= todayISO() && ['pending', 'accepted'].includes(b.status))
    .slice(0, 4);

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-semibold tracking-tight">Availability</h1>
      <p className="mt-1 text-sm text-neutral-500">Control when visitors can book calls with you.</p>

      <div className="mt-6 rounded-xl border border-neutral-200 bg-white p-6">
        <h2 className="font-semibold">Weekly Schedule</h2>
        <div className="mt-4 space-y-3">
          {rules
            .slice()
            .sort((a, b) => (a.weekday === 0 ? 6 : a.weekday - 1) - (b.weekday === 0 ? 6 : b.weekday - 1))
            .map((rule) => (
              <div
                key={rule.weekday}
                className={`rounded-xl border p-4 transition-colors ${
                  rule.is_active ? 'border-neutral-200 bg-white' : 'border-neutral-100 bg-neutral-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-3 text-sm font-medium">
                    <input
                      type="checkbox"
                      checked={rule.is_active}
                      onChange={(e) => toggleDay(rule, e.target.checked)}
                      className="h-4 w-4 accent-neutral-900"
                    />
                    {WEEKDAYS[rule.weekday]}
                  </label>
                  {!rule.is_active && <span className="text-xs text-neutral-400">Unavailable</span>}
                </div>
                {rule.is_active && (
                  <div className="mt-3 space-y-2">
                    {rule.slots.map((slot, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <Input
                          type="time"
                          value={slot.start}
                          onChange={(e) => updateSlot(rule.weekday, i, { start: e.target.value })}
                          className="w-32"
                        />
                        <span className="text-xs text-neutral-400">to</span>
                        <Input
                          type="time"
                          value={slot.end}
                          onChange={(e) => updateSlot(rule.weekday, i, { end: e.target.value })}
                          className="w-32"
                        />
                        <button
                          onClick={() => removeSlot(rule.weekday, i)}
                          className="ml-1 rounded-md p-1.5 text-neutral-400 transition-colors hover:bg-red-50 hover:text-red-600"
                          aria-label="Remove slot"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                    <button
                      onClick={() => addSlot(rule.weekday)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-neutral-500 hover:text-neutral-900"
                    >
                      <Plus size={12} />
                      Add time slot
                    </button>
                  </div>
                )}
              </div>
            ))}
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-neutral-200 bg-white p-6">
          <Field label="Timezone">
            <Select value={timezone} onChange={(e) => setTimezone(e.target.value)}>
              {TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <div className="rounded-xl border border-neutral-200 bg-white p-6">
          <Field label="Buffer Between Calls" hint="Unlocked time added before and after every call.">
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min={0}
                max={120}
                value={buffer}
                onChange={(e) => setBuffer(Math.max(0, Number(e.target.value)))}
                className="w-24"
              />
              <span className="text-sm text-neutral-500">minutes</span>
            </div>
          </Field>
        </div>
      </div>

      <div className="mt-6 rounded-xl border border-neutral-200 bg-white p-6">
        <h2 className="flex items-center gap-2 font-semibold">
          <CalendarOff size={16} />
          Blocked Dates
        </h2>
        <p className="mt-1 text-sm text-neutral-500">Days visitors can never book, regardless of the weekly schedule.</p>
        <div className="mt-4 flex gap-2">
          <Input type="date" min={todayISO()} value={newBlock} onChange={(e) => setNewBlock(e.target.value)} className="w-48" />
          <Button variant="secondary" onClick={handleBlockDate} disabled={!newBlock}>
            Block Date
          </Button>
        </div>
        {blockedDates.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {blockedDates.map((d) => (
              <span
                key={d}
                className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-neutral-50 py-1 pl-3 pr-1.5 text-xs"
              >
                {formatDate(d)}
                <button
                  onClick={() => removeBlockedDate(d)}
                  className="rounded-full p-1 text-neutral-400 hover:bg-red-50 hover:text-red-600"
                  aria-label={`Unblock ${d}`}
                >
                  <Trash2 size={12} />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="mt-6 rounded-xl border border-neutral-200 bg-white p-6">
        <h2 className="font-semibold">Upcoming Bookings</h2>
        {upcoming.length === 0 ? (
          <p className="mt-3 text-sm text-neutral-500">Nothing booked yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-neutral-100 text-sm">
            {upcoming.map((b) => (
              <li key={b.id} className="flex justify-between py-2.5">
                <span>
                  {b.visitor_name} · {formatDate(b.booking_date)} · {b.start_time.slice(0, 5)}
                </span>
                <span className="capitalize text-neutral-500">{b.status}</span>
              </li>
            ))}
          </ul>
        )}
        <button onClick={() => void refreshBookings()} className="mt-2 text-xs text-neutral-400 hover:text-neutral-700">
          Refresh bookings
        </button>
      </div>

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      <div className="mt-6 flex items-center gap-3">
        <Button onClick={handleSave} disabled={saving}>
          <Save size={15} />
          {saving ? 'Saving…' : 'Save Availability'}
        </Button>
        {saved && <span className="text-sm text-emerald-600">Availability saved.</span>}
      </div>
    </div>
  );
}
