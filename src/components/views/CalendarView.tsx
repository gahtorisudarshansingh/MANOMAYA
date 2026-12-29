import { useMemo, useState } from 'react';
import { CalendarPlus, ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { SectionHeroBanner } from '../SectionHeroBanner';
import type { PlannerStore } from '../../hooks/usePlannerStore';
import type { LifeArea } from '../../types/planner';
import { downloadEventICS } from '../../utils/ics';
import {
  formatLongDate,
  formatMonthYear,
  getMonthMatrix,
  parseDateKey,
  todayKey,
} from '../../utils/dates';

interface Props {
  store: PlannerStore;
  onOpenDay: (dateKey: string) => void;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function CalendarView({ store, onOpenDay }: Props) {
  const { state } = store;
  const today = todayKey();
  const initialDate = parseDateKey(today);

  const [year, setYear] = useState(initialDate.getFullYear());
  const [month, setMonth] = useState(initialDate.getMonth());
  const [selectedDay, setSelectedDay] = useState(today);

  const [evTitle, setEvTitle] = useState('');
  const [evTime, setEvTime] = useState('10:00');
  const [evArea, setEvArea] = useState<LifeArea>('Personal');

  const matrix = useMemo(() => getMonthMatrix(year, month), [year, month]);

  const shiftMonth = (delta: number) => {
    const next = new Date(year, month + delta, 1);
    setYear(next.getFullYear());
    setMonth(next.getMonth());
  };

  const selectedEvents = state.events
    .filter((e) => e.date === selectedDay)
    .sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  const selectedTasks = state.tasks.filter((t) => t.date === selectedDay);

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = evTitle.trim();
    if (!cleaned) return;
    store.addEvent({
      title: cleaned,
      date: selectedDay,
      time: evTime || undefined,
      area: evArea,
    });
    setEvTitle('');
  };

  return (
    <div className="space-y-6 animate-mm-enter">
      <SectionHeroBanner
        imageSrc="/src/assets/images/weekly_calendar_horizon_1798536298587.jpg"
        imageAlt="Glassy calm horizon sky meeting still dawn water"
        kicker="Unlimited · Any year ahead"
        title="Monthly calendar"
        subtitle="Undated and effortless — plan 2026, 2027, and every season offline."
      >
        <div className="mm-glass-chip flex items-center gap-1 p-1 rounded-full">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            className="w-9 h-9 rounded-full flex items-center justify-center text-white hover:bg-white/20 cursor-pointer"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="font-display text-xs sm:text-sm font-semibold min-w-[132px] text-center tabular-nums text-white px-1">
            {formatMonthYear(year, month)}
          </span>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            className="w-9 h-9 rounded-full flex items-center justify-center text-white hover:bg-white/20 cursor-pointer"
            aria-label="Next month"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              const d = parseDateKey(todayKey());
              setYear(d.getFullYear());
              setMonth(d.getMonth());
              setSelectedDay(todayKey());
            }}
            className="px-3 h-9 rounded-full text-xs font-medium text-white hover:bg-white/20 cursor-pointer"
          >
            Today
          </button>
        </div>
      </SectionHeroBanner>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Month Grid */}
        <section className="lg:col-span-8 mm-surface rounded-[28px] p-4 sm:p-6">
          <div className="grid grid-cols-7 mb-2">
            {WEEKDAYS.map((wd) => (
              <div key={wd} className="text-center text-xs font-medium py-2" style={{ color: 'var(--mm-ink-subtle)' }}>
                {wd}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {matrix.map(({ dateKey, inMonth }) => {
              const isToday = dateKey === today;
              const isSelected = dateKey === selectedDay;
              const evCount = state.events.filter((e) => e.date === dateKey).length;
              const taskCount = state.tasks.filter((t) => t.date === dateKey && !t.completed).length;
              const dayNum = parseDateKey(dateKey).getDate();

              return (
                <button
                  key={dateKey}
                  type="button"
                  onClick={() => setSelectedDay(dateKey)}
                  className="min-h-[54px] sm:min-h-[68px] p-1.5 sm:p-2 rounded-xl flex flex-col items-start justify-between text-left cursor-pointer transition-colors border"
                  style={{
                    backgroundColor: isSelected
                      ? 'var(--mm-accent-soft)'
                      : inMonth
                        ? 'var(--mm-surface)'
                        : 'transparent',
                    borderColor: isSelected
                      ? 'var(--mm-accent)'
                      : isToday
                        ? 'var(--mm-border-strong)'
                        : 'var(--mm-border)',
                    opacity: inMonth ? 1 : 0.45,
                  }}
                >
                  <span
                    className="text-xs sm:text-sm font-medium tabular-nums"
                    style={{
                      color: isToday || isSelected ? 'var(--mm-accent)' : 'var(--mm-ink)',
                    }}
                  >
                    {dayNum}
                  </span>

                  <div className="flex items-center gap-1 flex-wrap text-[10px] tabular-nums" style={{ color: 'var(--mm-ink-muted)' }}>
                    {evCount > 0 && <span className="font-medium" style={{ color: 'var(--mm-accent)' }}>{evCount}e</span>}
                    {taskCount > 0 && <span>{taskCount}t</span>}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Selected Day Agenda */}
        <section className="lg:col-span-4 mm-surface rounded-[28px] p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold" style={{ color: 'var(--mm-ink)' }}>
                {formatLongDate(selectedDay)}
              </h2>
              <p className="text-xs mt-0.5 tabular-nums" style={{ color: 'var(--mm-ink-subtle)' }}>
                {selectedEvents.length} events
                <span className="mx-1.5" aria-hidden="true">·</span>
                {selectedTasks.length} tasks
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenDay(selectedDay)}
              className="text-xs font-medium shrink-0 cursor-pointer hover:opacity-75"
              style={{ color: 'var(--mm-accent)' }}
            >
              Plan day
            </button>
          </div>

          <form onSubmit={handleAddEvent} className="space-y-2.5">
            <input
              type="text"
              value={evTitle}
              onChange={(e) => setEvTitle(e.target.value)}
              placeholder="Add event or appointment..."
              className="mm-input w-full min-h-[42px] px-3.5 rounded-xl text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="time"
                value={evTime}
                onChange={(e) => setEvTime(e.target.value)}
                className="mm-input min-h-[40px] px-3 rounded-xl text-xs"
              />
              <select
                value={evArea}
                onChange={(e) => setEvArea(e.target.value as LifeArea)}
                className="mm-input min-h-[40px] px-2.5 rounded-xl text-xs"
              >
                {['Personal', 'Work', 'Health', 'Creative', 'Home', 'Rest'].map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="mm-btn-primary w-full min-h-[40px] rounded-full text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add to calendar</span>
            </button>
          </form>

          <div className="pt-3 border-t space-y-3" style={{ borderColor: 'var(--mm-border)' }}>
            {selectedEvents.length === 0 && selectedTasks.length === 0 ? (
              <p className="text-xs py-2" style={{ color: 'var(--mm-ink-subtle)' }}>
                Clear day — no events or tasks scheduled.
              </p>
            ) : (
              <>
                {selectedEvents.map((ev) => (
                  <div key={ev.id} className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium" style={{ color: 'var(--mm-ink)' }}>
                        {ev.title}
                      </p>
                      <p className="text-xs mt-0.5 tabular-nums" style={{ color: 'var(--mm-ink-subtle)' }}>
                        {ev.time || 'All day'}
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        {ev.area}
                        {ev.location ? ` · ${ev.location}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => downloadEventICS(ev)}
                        className="p-1.5 rounded-lg cursor-pointer hover:opacity-80"
                        style={{ color: 'var(--mm-accent)' }}
                        title="Add to Apple / Google / Outlook Calendar (.ics)"
                        aria-label="Export event to calendar"
                      >
                        <CalendarPlus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => store.deleteEvent(ev.id)}
                        className="p-1.5 rounded-lg cursor-pointer hover:opacity-70"
                        style={{ color: 'var(--mm-ink-subtle)' }}
                        aria-label="Delete event"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
                {selectedTasks.map((t) => (
                  <div key={t.id} className="flex items-baseline justify-between gap-2 text-xs" style={{ color: 'var(--mm-ink-muted)' }}>
                    <span className={t.completed ? 'line-through opacity-60' : ''}>{t.title}</span>
                    <span className="tabular-nums shrink-0" style={{ color: 'var(--mm-ink-subtle)' }}>{t.durationMin}m</span>
                  </div>
                ))}
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
