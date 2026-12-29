import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import { SectionHeroBanner } from '../SectionHeroBanner';
import type { PlannerStore } from '../../hooks/usePlannerStore';
import type { EnergyLevel, LifeArea, PlannerTask } from '../../types/planner';
import { addDays, formatHour, formatLongDate, todayKey } from '../../utils/dates';

interface Props {
  store: PlannerStore;
  selectedDate: string;
  onSelectDate: (dateKey: string) => void;
  onStartFocus: (task: PlannerTask) => void;
  onNotify: (msg: string) => void;
}

const HOURS = Array.from({ length: 17 }, (_, i) => i + 6); // 6 AM .. 10 PM

export function DailyView({ store, selectedDate, onSelectDate, onStartFocus, onNotify }: Props) {
  const { state } = store;
  const buffer = state.preferences.nudges.bufferMinutes;
  const showBuffer = state.preferences.nudges.showBufferHint;

  const [title, setTitle] = useState('');
  const [startHour, setStartHour] = useState<string>('');
  const [durationMin, setDurationMin] = useState(30);
  const [area, setArea] = useState<LifeArea>('Personal');
  const [energy, setEnergy] = useState<EnergyLevel>('steady');
  const [priority, setPriority] = useState<'mit' | 'normal'>('normal');

  const dayTasks = useMemo(
    () => state.tasks.filter((t) => t.date === selectedDate),
    [state.tasks, selectedDate]
  );

  const scheduled = useMemo(
    () =>
      dayTasks
        .filter((t) => t.startHour !== undefined)
        .sort((a, b) => (a.startHour ?? 0) - (b.startHour ?? 0)),
    [dayTasks]
  );

  const unscheduled = useMemo(
    () => dayTasks.filter((t) => t.startHour === undefined),
    [dayTasks]
  );

  const totalPlannedMin = dayTasks.reduce((acc, t) => acc + t.durationMin, 0);
  const totalRealisticMin = showBuffer
    ? totalPlannedMin + dayTasks.filter((t) => !t.completed).length * buffer
    : totalPlannedMin;

  const unfinishedCount = dayTasks.filter((t) => !t.completed).length;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = title.trim();
    if (!cleaned) return;
    store.addTask({
      title: cleaned,
      date: selectedDate,
      startHour: startHour === '' ? undefined : parseFloat(startHour),
      durationMin,
      completed: false,
      priority,
      area,
      energy,
    });
    setTitle('');
    setStartHour('');
  };

  return (
    <div className="space-y-6 animate-mm-enter">
      {/* Daily Morning Desk Hero Banner */}
      <SectionHeroBanner
        imageSrc="/src/assets/images/daily_morning_desk_1798536298938.jpg"
        imageAlt="Sunlit minimalist oak desk with ribbed glass water carafe and linen notebook"
        kicker={formatLongDate(selectedDate)}
        title="Daily planner"
        subtitle={`${Math.round((totalRealisticMin / 60) * 10) / 10}h realistic load${showBuffer ? ` (incl. +${buffer}m transition buffers)` : ''}`}
      >
        <div className="mm-glass-chip flex items-center gap-1 p-1 rounded-full">
          <button
            type="button"
            onClick={() => onSelectDate(addDays(selectedDate, -1))}
            className="w-9 h-9 rounded-full flex items-center justify-center text-white hover:bg-white/20 cursor-pointer"
            aria-label="Previous day"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onSelectDate(todayKey())}
            className="px-3.5 h-9 rounded-full text-xs font-medium text-white hover:bg-white/20 cursor-pointer"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => onSelectDate(addDays(selectedDate, 1))}
            className="w-9 h-9 rounded-full flex items-center justify-center text-white hover:bg-white/20 cursor-pointer"
            aria-label="Next day"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </SectionHeroBanner>

      {/* Add Task / Time Block Bar */}
      <form onSubmit={handleAdd} className="mm-surface rounded-[28px] p-4 sm:p-5 space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Add a task or time block..."
            className="mm-input flex-1 min-h-[44px] px-4 rounded-xl text-sm"
          />
          <button
            type="submit"
            className="mm-btn-primary min-h-[44px] px-5 rounded-full text-sm font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add block</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={startHour}
            onChange={(e) => setStartHour(e.target.value)}
            className="mm-input min-h-[36px] px-2.5 rounded-lg"
            aria-label="Start time"
          >
            <option value="">Flexible (unscheduled)</option>
            {HOURS.map((h) => (
              <option key={h} value={h}>
                {formatHour(h)}
              </option>
            ))}
            {HOURS.map((h) => (
              <option key={`${h}.5`} value={h + 0.5}>
                {formatHour(h + 0.5)}
              </option>
            ))}
          </select>

          <select
            value={durationMin}
            onChange={(e) => setDurationMin(Number(e.target.value))}
            className="mm-input min-h-[36px] px-2.5 rounded-lg tabular-nums"
            aria-label="Duration"
          >
            {[15, 25, 30, 45, 60, 90, 120].map((m) => (
              <option key={m} value={m}>
                {m} min
              </option>
            ))}
          </select>

          <select
            value={area}
            onChange={(e) => setArea(e.target.value as LifeArea)}
            className="mm-input min-h-[36px] px-2.5 rounded-lg"
            aria-label="Area"
          >
            {['Personal', 'Work', 'Health', 'Creative', 'Home', 'Rest'].map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>

          <select
            value={energy}
            onChange={(e) => setEnergy(e.target.value as EnergyLevel)}
            className="mm-input min-h-[36px] px-2.5 rounded-lg"
            aria-label="Energy required"
          >
            <option value="low">Low energy</option>
            <option value="steady">Steady energy</option>
            <option value="high">Deep focus</option>
          </select>

          <button
            type="button"
            onClick={() => setPriority((p) => (p === 'mit' ? 'normal' : 'mit'))}
            className="px-3 min-h-[36px] rounded-lg font-medium cursor-pointer"
            style={{
              backgroundColor: priority === 'mit' ? 'var(--mm-accent-soft)' : 'var(--mm-surface-muted)',
              color: priority === 'mit' ? 'var(--mm-accent)' : 'var(--mm-ink-muted)',
            }}
          >
            {priority === 'mit' ? 'Top 3 anchor' : 'Mark Top 3'}
          </button>

          <button
            type="button"
            onClick={() => store.updateNudges({ showBufferHint: !showBuffer })}
            className="px-3 min-h-[36px] rounded-lg font-medium ml-auto cursor-pointer"
            style={{
              backgroundColor: showBuffer ? 'var(--mm-accent-soft)' : 'var(--mm-surface-muted)',
              color: showBuffer ? 'var(--mm-accent)' : 'var(--mm-ink-muted)',
            }}
          >
            Buffer reality check: {showBuffer ? 'On' : 'Off'}
          </button>
        </div>
      </form>

      {/* Two Column Schedule & Flexible List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Timeline */}
        <section className="lg:col-span-7 mm-surface rounded-[28px] p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold" style={{ color: 'var(--mm-ink)' }}>
              Visual timeline
            </h2>
            {unfinishedCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  store.rolloverTasks(selectedDate);
                  onNotify(`Moved ${unfinishedCount} open task${unfinishedCount > 1 ? 's' : ''} gently to tomorrow.`);
                }}
                className="text-xs font-medium inline-flex items-center gap-1 cursor-pointer hover:opacity-75"
                style={{ color: 'var(--mm-accent)' }}
              >
                <span>Move open to tomorrow</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {scheduled.length === 0 ? (
            <div className="py-10 text-center">
              <CalendarDays className="w-6 h-6 mx-auto mb-2" style={{ color: 'var(--mm-ink-subtle)' }} />
              <p className="text-sm" style={{ color: 'var(--mm-ink-muted)' }}>
                No timed blocks yet. Assign a start hour above or keep tasks flexible on the right.
              </p>
            </div>
          ) : (
            <ul className="divide-y" style={{ borderColor: 'var(--mm-border)' }}>
              {scheduled.map((task) => {
                const start = task.startHour ?? 9;
                const end = start + task.durationMin / 60;
                return (
                  <li key={task.id} className="py-4 flex items-start gap-4">
                    <div className="w-20 shrink-0 pt-0.5 text-right font-mono-num">
                      <p className="text-xs font-medium" style={{ color: 'var(--mm-ink)' }}>
                        {formatHour(start)}
                      </p>
                      <p className="text-[11px] mt-0.5" style={{ color: 'var(--mm-ink-subtle)' }}>
                        {formatHour(end)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => store.toggleTask(task.id)}
                      className="mt-0.5 w-6 h-6 rounded-full border flex items-center justify-center shrink-0 cursor-pointer"
                      style={{
                        backgroundColor: task.completed ? 'var(--mm-accent)' : 'transparent',
                        borderColor: task.completed ? 'var(--mm-accent)' : 'var(--mm-border-strong)',
                        color: task.completed ? 'var(--mm-accent-ink)' : 'transparent',
                      }}
                      aria-label="Toggle complete"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>

                    <div className="flex-1 min-w-0">
                      <p
                        className="text-sm font-medium leading-snug"
                        style={{
                          color: task.completed ? 'var(--mm-ink-subtle)' : 'var(--mm-ink)',
                          textDecoration: task.completed ? 'line-through' : 'none',
                        }}
                      >
                        {task.title}
                      </p>
                      <p className="text-xs mt-1 tabular-nums" style={{ color: 'var(--mm-ink-subtle)' }}>
                        {task.area}
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        {task.priority === 'mit' ? 'Top 3' : 'Standard'}
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        {task.durationMin}m
                        {showBuffer && ` (+${buffer}m transition)`}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {!task.completed && (
                        <button
                          type="button"
                          onClick={() => onStartFocus(task)}
                          className="p-2 rounded-lg mm-muted cursor-pointer hover:opacity-80"
                          style={{ color: 'var(--mm-ink)' }}
                          aria-label="Start focus timer"
                        >
                          <Play className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => store.deleteTask(task.id)}
                        className="p-2 rounded-lg cursor-pointer hover:opacity-80"
                        style={{ color: 'var(--mm-ink-subtle)' }}
                        aria-label="Delete task"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Flexible Unscheduled List */}
        <section className="lg:col-span-5 mm-surface rounded-[28px] p-5 sm:p-6">
          <h2 className="font-display text-base font-semibold mb-1" style={{ color: 'var(--mm-ink)' }}>
            Flexible tasks
          </h2>
          <p className="text-xs mb-4" style={{ color: 'var(--mm-ink-muted)' }}>
            Do these in any order that matches your energy.
          </p>

          {unscheduled.length === 0 ? (
            <p className="text-sm py-4" style={{ color: 'var(--mm-ink-subtle)' }}>
              All tasks for this day are placed on the timeline.
            </p>
          ) : (
            <ul className="divide-y" style={{ borderColor: 'var(--mm-border)' }}>
              {unscheduled.map((task) => (
                <li key={task.id} className="py-3 flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => store.toggleTask(task.id)}
                    className="mt-0.5 w-5 h-5 rounded-full border flex items-center justify-center shrink-0 cursor-pointer"
                    style={{
                      backgroundColor: task.completed ? 'var(--mm-accent)' : 'transparent',
                      borderColor: task.completed ? 'var(--mm-accent)' : 'var(--mm-border-strong)',
                      color: task.completed ? 'var(--mm-accent-ink)' : 'transparent',
                    }}
                  >
                    <Check className="w-3 h-3" />
                  </button>
                  <div className="flex-1 min-w-0">
                    <p
                      className="text-sm"
                      style={{
                        color: task.completed ? 'var(--mm-ink-subtle)' : 'var(--mm-ink)',
                        textDecoration: task.completed ? 'line-through' : 'none',
                      }}
                    >
                      {task.title}
                    </p>
                    <p className="text-xs mt-0.5 tabular-nums" style={{ color: 'var(--mm-ink-subtle)' }}>
                      {task.area}
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      {task.durationMin}m
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    {!task.completed && (
                      <button
                        type="button"
                        onClick={() => store.updateTask(task.id, { startHour: 10 })}
                        className="px-2 py-1 rounded-md text-[11px] font-medium mm-muted cursor-pointer"
                        style={{ color: 'var(--mm-ink-muted)' }}
                        title="Schedule at 10 AM"
                      >
                        Place
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => store.deleteTask(task.id)}
                      className="p-1.5 rounded-lg cursor-pointer hover:opacity-70"
                      style={{ color: 'var(--mm-ink-subtle)' }}
                      aria-label="Delete task"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
