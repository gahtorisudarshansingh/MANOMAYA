import { useState } from 'react';
import { Bell, Plus, Trash2, Volume2 } from 'lucide-react';
import { SectionHeroBanner } from '../SectionHeroBanner';
import type { PlannerStore } from '../../hooks/usePlannerStore';
import type { GentleReminder, NudgeTone } from '../../types/planner';
import { playGentleChime } from '../../utils/audio';

interface Props {
  store: PlannerStore;
  onNotify: (msg: string) => void;
}

export function RemindersView({ store, onNotify }: Props) {
  const { state } = store;
  const nudges = state.preferences.nudges;

  const [title, setTitle] = useState('');
  const [time, setTime] = useState('14:00');
  const [repeat, setRepeat] = useState<GentleReminder['repeat']>('daily');
  const [category, setCategory] = useState<GentleReminder['category']>('Routine');
  const [message, setMessage] = useState('');

  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });

  const requestNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      onNotify('Browser notifications are unavailable here — in-app gentle toasts remain active.');
      return;
    }
    const res = await Notification.requestPermission();
    setPermission(res);
    if (res === 'granted') {
      onNotify('Gentle notifications enabled on this device.');
    }
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = title.trim();
    if (!cleaned) return;
    store.addReminder({
      title: cleaned,
      time,
      repeat,
      enabled: true,
      category,
      message: message.trim() || `Gentle cue: ${cleaned}.`,
    });
    setTitle('');
    setMessage('');
  };

  const testNudge = () => {
    playGentleChime('soft');
    const sample =
      nudges.tone === 'direct'
        ? 'Check-in: drink water, drop shoulders, return to one task.'
        : nudges.tone === 'playful'
          ? 'Friendly quest update: sip some water and unclench your jaw.'
          : 'Soft pause: drop your shoulders, take one slow breath, and sip a little water.';
    onNotify(sample);
  };

  return (
    <div className="space-y-6 animate-mm-enter">
      <SectionHeroBanner
        imageSrc="/src/assets/images/mindful_glass_objects_1798536302755.jpg"
        imageAlt="Translucent frosted glass spheres resting softly in daylight"
        kicker="Kind cues, zero nagging"
        title="Gentle reminders & nudges"
        subtitle="Low-pressure check-ins that respect your quiet hours — never harsh alarms."
      >
        <button
          type="button"
          onClick={testNudge}
          className="mm-glass-chip px-4 py-2 rounded-full text-xs sm:text-sm font-medium text-white inline-flex items-center gap-2 cursor-pointer hover:bg-white/30 transition-colors"
        >
          <Volume2 className="w-4 h-4" />
          <span>Preview chime</span>
        </button>
      </SectionHeroBanner>

      {/* Smart Nudge Preferences */}
      <section className="mm-surface rounded-[28px] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold" style={{ color: 'var(--mm-ink)' }}>
              Smart nudge cadence
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--mm-ink-muted)' }}>
              Runs 100% locally offline while Steady is open.
            </p>
          </div>
          {permission !== 'granted' && permission !== 'unsupported' && (
            <button
              type="button"
              onClick={requestNotifications}
              className="mm-btn-secondary px-3.5 py-2 rounded-full text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>Enable device alerts</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs mb-1.5" style={{ color: 'var(--mm-ink-muted)' }}>
              Reminder tone
            </label>
            <select
              value={nudges.tone}
              onChange={(e) => store.updateNudges({ tone: e.target.value as NudgeTone })}
              className="mm-input w-full min-h-[42px] px-3 rounded-xl text-sm"
            >
              <option value="warm">Warm &amp; kind</option>
              <option value="direct">Brief &amp; direct</option>
              <option value="playful">Light &amp; playful</option>
            </select>
          </div>

          <div>
            <label className="block text-xs mb-1.5" style={{ color: 'var(--mm-ink-muted)' }}>
              Hydration nudge
            </label>
            <select
              value={nudges.hydrateEveryMin}
              onChange={(e) => store.updateNudges({ hydrateEveryMin: Number(e.target.value) })}
              className="mm-input w-full min-h-[42px] px-3 rounded-xl text-sm tabular-nums"
            >
              <option value={0}>Off</option>
              <option value={45}>Every 45 min</option>
              <option value={60}>Every 60 min</option>
              <option value={90}>Every 90 min</option>
            </select>
          </div>

          <div>
            <label className="block text-xs mb-1.5" style={{ color: 'var(--mm-ink-muted)' }}>
              Quiet hours start
            </label>
            <input
              type="time"
              value={nudges.quietStart}
              onChange={(e) => store.updateNudges({ quietStart: e.target.value })}
              className="mm-input w-full min-h-[42px] px-3 rounded-xl text-sm"
            />
          </div>

          <div>
            <label className="block text-xs mb-1.5" style={{ color: 'var(--mm-ink-muted)' }}>
              Quiet hours end
            </label>
            <input
              type="time"
              value={nudges.quietEnd}
              onChange={(e) => store.updateNudges({ quietEnd: e.target.value })}
              className="mm-input w-full min-h-[42px] px-3 rounded-xl text-sm"
            />
          </div>
        </div>

        <div className="pt-4 border-t grid grid-cols-1 sm:grid-cols-3 gap-4 items-center" style={{ borderColor: 'var(--mm-border)' }}>
          <div>
            <label className="block text-xs mb-1.5" style={{ color: 'var(--mm-ink-muted)' }}>
              Default task buffer
            </label>
            <select
              value={nudges.bufferMinutes}
              onChange={(e) => store.updateNudges({ bufferMinutes: Number(e.target.value) })}
              className="mm-input w-full min-h-[40px] px-3 rounded-xl text-sm tabular-nums"
            >
              <option value={10}>+10 minutes</option>
              <option value={15}>+15 minutes</option>
              <option value={20}>+20 minutes</option>
              <option value={30}>+30 minutes</option>
            </select>
          </div>
          <div>
            <label className="block text-xs mb-1.5" style={{ color: 'var(--mm-ink-muted)' }}>
              Daylight start hour
            </label>
            <select
              value={nudges.wakeHour}
              onChange={(e) => store.updateNudges({ wakeHour: Number(e.target.value) })}
              className="mm-input w-full min-h-[40px] px-3 rounded-xl text-sm tabular-nums"
            >
              {[5, 6, 7, 8, 9, 10].map((h) => (
                <option key={h} value={h}>{h}:00 AM</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs mb-1.5" style={{ color: 'var(--mm-ink-muted)' }}>
              Evening wind-down hour
            </label>
            <select
              value={nudges.sleepHour}
              onChange={(e) => store.updateNudges({ sleepHour: Number(e.target.value) })}
              className="mm-input w-full min-h-[40px] px-3 rounded-xl text-sm tabular-nums"
            >
              {[20, 21, 22, 23].map((h) => (
                <option key={h} value={h}>{h - 12}:00 PM</option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Reminders list */}
      <section className="mm-surface rounded-[28px] p-5 sm:p-6">
        <h2 className="font-display text-base font-semibold mb-4" style={{ color: 'var(--mm-ink)' }}>
          Scheduled gentle cues
        </h2>
        <ul className="divide-y" style={{ borderColor: 'var(--mm-border)' }}>
          {state.reminders.map((r) => (
            <li key={r.id} className="py-3.5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <span className="font-mono-num text-sm font-medium w-14 shrink-0" style={{ color: r.enabled ? 'var(--mm-accent)' : 'var(--mm-ink-subtle)' }}>
                  {r.time}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate" style={{ color: r.enabled ? 'var(--mm-ink)' : 'var(--mm-ink-subtle)' }}>
                    {r.title}
                  </p>
                  <p className="text-xs truncate mt-0.5" style={{ color: 'var(--mm-ink-subtle)' }}>
                    {r.category}
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    {r.repeat}
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    {r.message}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => store.toggleReminder(r.id)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
                  style={{
                    backgroundColor: r.enabled ? 'var(--mm-accent-soft)' : 'var(--mm-surface-muted)',
                    color: r.enabled ? 'var(--mm-accent)' : 'var(--mm-ink-muted)',
                  }}
                >
                  {r.enabled ? 'On' : 'Paused'}
                </button>
                <button
                  type="button"
                  onClick={() => store.deleteReminder(r.id)}
                  className="p-2 rounded-lg cursor-pointer hover:opacity-70"
                  style={{ color: 'var(--mm-ink-subtle)' }}
                  aria-label="Delete reminder"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Add reminder */}
      <form onSubmit={handleAdd} className="mm-surface rounded-[28px] p-5 space-y-3">
        <h3 className="font-display text-sm font-semibold" style={{ color: 'var(--mm-ink)' }}>
          Create a gentle reminder
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Reminder title..."
            className="mm-input sm:col-span-4 min-h-[42px] px-3.5 rounded-xl text-sm"
          />
          <input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="mm-input sm:col-span-2 min-h-[42px] px-3 rounded-xl text-sm"
          />
          <select
            value={repeat}
            onChange={(e) => setRepeat(e.target.value as GentleReminder['repeat'])}
            className="mm-input sm:col-span-3 min-h-[42px] px-3 rounded-xl text-xs"
          >
            <option value="daily">Daily</option>
            <option value="weekdays">Weekdays</option>
            <option value="once">Once</option>
          </select>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as GentleReminder['category'])}
            className="mm-input sm:col-span-3 min-h-[42px] px-3 rounded-xl text-xs"
          >
            {['Routine', 'Hydration', 'Medication', 'Break', 'Meal', 'Finance'].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <input
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Kind message to show yourself..."
          className="mm-input w-full min-h-[42px] px-3.5 rounded-xl text-sm"
        />
        <button
          type="submit"
          className="mm-btn-primary px-5 py-2.5 rounded-full text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Save reminder</span>
        </button>
      </form>
    </div>
  );
}
