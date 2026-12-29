import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, ChevronLeft, ChevronRight, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { SectionHeroBanner } from '../SectionHeroBanner';
import { LIQUID_SPRING, LiquidButton, LiquidGlassCard } from '../liquid/LiquidGlass';
import type { PlannerStore } from '../../hooks/usePlannerStore';
import {
  addDays,
  formatDayNumber,
  formatShortDate,
  formatWeekdayShort,
  getStartOfWeek,
  getWeekDates,
  todayKey,
} from '../../utils/dates';

interface Props {
  store: PlannerStore;
  onOpenDay: (dateKey: string) => void;
}

export function WeeklyView({ store, onOpenDay }: Props) {
  const { state } = store;
  const [anchor, setAnchor] = useState(todayKey());
  const weekStart = getStartOfWeek(anchor);
  const weekDays = useMemo(() => getWeekDates(anchor), [anchor]);
  const today = todayKey();

  const intentions = state.weeklyIntentions[weekStart] ?? [];
  const [newIntention, setNewIntention] = useState('');
  const [addingDay, setAddingDay] = useState<string | null>(null);
  const [dayDraft, setDayDraft] = useState('');
  const [newProjTitle, setNewProjTitle] = useState('');
  const [stepDrafts, setStepDrafts] = useState<Record<string, string>>({});

  const weekTasks = state.tasks.filter((t) => weekDays.includes(t.date));
  const weekCompleted = weekTasks.filter((t) => t.completed).length;

  const handleAddIntention = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newIntention.trim();
    if (!cleaned) return;
    store.setWeeklyIntentions(weekStart, [...intentions, cleaned]);
    setNewIntention('');
  };

  const handleRemoveIntention = (index: number) => {
    store.setWeeklyIntentions(
      weekStart,
      intentions.filter((_, i) => i !== index)
    );
  };

  const handleAddDayTask = (dateKey: string) => {
    const cleaned = dayDraft.trim();
    if (!cleaned) return;
    store.addTask({
      title: cleaned,
      date: dateKey,
      durationMin: 25,
      completed: false,
      priority: 'normal',
      area: 'Personal',
      energy: 'steady',
    });
    setDayDraft('');
    setAddingDay(null);
  };

  return (
    <div className="space-y-6 animate-mm-enter">
      <SectionHeroBanner
        imageSrc="/src/assets/images/weekly_calendar_horizon_1798536298587.jpg"
        imageAlt="Serene mirror-still ocean at dawn under soft lavender-blue sky"
        kicker={`${formatShortDate(weekDays[0])} – ${formatShortDate(weekDays[6])}`}
        title="Weekly rhythm"
        subtitle={`${weekCompleted} of ${weekTasks.length} tasks completed across your seven-day spread.`}
      >
        <div className="mm-glass-chip flex items-center gap-1 p-1 rounded-full">
          <button
            type="button"
            onClick={() => setAnchor(addDays(anchor, -7))}
            className="w-9 h-9 rounded-full flex items-center justify-center text-white hover:bg-white/20 cursor-pointer"
            aria-label="Previous week"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setAnchor(todayKey())}
            className="px-3.5 h-9 rounded-full text-xs font-medium text-white hover:bg-white/20 cursor-pointer"
          >
            This week
          </button>
          <button
            type="button"
            onClick={() => setAnchor(addDays(anchor, 7))}
            className="w-9 h-9 rounded-full flex items-center justify-center text-white hover:bg-white/20 cursor-pointer"
            aria-label="Next week"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </SectionHeroBanner>

      {/* Weekly Intentions */}
      <section className="mm-surface rounded-[28px] p-5 sm:p-6">
        <h2 className="font-display text-base font-semibold mb-1" style={{ color: 'var(--mm-ink)' }}>
          Gentle weekly intentions
        </h2>
        <p className="text-xs mb-4" style={{ color: 'var(--mm-ink-muted)' }}>
          Up to three soft focus themes to anchor your energy this week.
        </p>

        {intentions.length > 0 && (
          <ul className="space-y-2 mb-4">
            {intentions.map((item, idx) => (
              <li
                key={`${item}-${idx}`}
                className="flex items-center justify-between gap-3 py-2 px-3 rounded-xl mm-muted"
              >
                <span className="text-sm" style={{ color: 'var(--mm-ink)' }}>
                  {item}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveIntention(idx)}
                  className="p-1 rounded-md cursor-pointer hover:opacity-70"
                  style={{ color: 'var(--mm-ink-subtle)' }}
                  aria-label="Remove intention"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}

        <form onSubmit={handleAddIntention} className="flex items-center gap-2">
          <input
            type="text"
            value={newIntention}
            onChange={(e) => setNewIntention(e.target.value)}
            placeholder="Add a weekly intention..."
            className="mm-input flex-1 min-h-[42px] px-3.5 rounded-xl text-sm"
          />
          <button
            type="submit"
            className="mm-btn-primary min-h-[42px] px-4 rounded-full text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            Add
          </button>
        </form>
      </section>

      {/* 7-Day Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch">
        {weekDays.map((day) => {
          const isToday = day === today;
          const tasks = state.tasks.filter((t) => t.date === day);
          const events = state.events.filter((e) => e.date === day);
          const habitsDone = state.habits.filter((h) => h.completions.includes(day)).length;

          return (
            <div
              key={day}
              className="mm-surface rounded-[28px] p-4 flex flex-col justify-between"
              style={{
                borderColor: isToday ? 'var(--mm-accent)' : 'var(--mm-border)',
              }}
            >
              <div>
                <div className="flex items-baseline justify-between gap-2 pb-3 border-b" style={{ borderColor: 'var(--mm-border)' }}>
                  <button
                    type="button"
                    onClick={() => onOpenDay(day)}
                    className="text-left cursor-pointer hover:opacity-75"
                  >
                    <span className="text-xs font-medium" style={{ color: isToday ? 'var(--mm-accent)' : 'var(--mm-ink-muted)' }}>
                      {formatWeekdayShort(day)}
                    </span>
                    <div className="font-display text-lg font-semibold tabular-nums" style={{ color: 'var(--mm-ink)' }}>
                      {formatDayNumber(day)}
                    </div>
                  </button>
                  <span className="text-[11px] tabular-nums" style={{ color: 'var(--mm-ink-subtle)' }}>
                    {habitsDone}/{state.habits.length} habits
                  </span>
                </div>

                {events.length > 0 && (
                  <div className="mt-3 space-y-1">
                    {events.map((ev) => (
                      <p key={ev.id} className="text-xs font-medium truncate" style={{ color: 'var(--mm-accent)' }}>
                        {ev.time ? `${ev.time} ` : ''}{ev.title}
                      </p>
                    ))}
                  </div>
                )}

                <ul className="mt-3 space-y-2">
                  {tasks.map((t) => (
                    <li key={t.id} className="flex items-start gap-2">
                      <button
                        type="button"
                        onClick={() => store.toggleTask(t.id)}
                        className="mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 cursor-pointer"
                        style={{
                          backgroundColor: t.completed ? 'var(--mm-accent)' : 'transparent',
                          borderColor: t.completed ? 'var(--mm-accent)' : 'var(--mm-border-strong)',
                          color: t.completed ? 'var(--mm-accent-ink)' : 'transparent',
                        }}
                      >
                        <Check className="w-2.5 h-2.5" />
                      </button>
                      <span
                        className="text-xs leading-snug"
                        style={{
                          color: t.completed ? 'var(--mm-ink-subtle)' : 'var(--mm-ink)',
                          textDecoration: t.completed ? 'line-through' : 'none',
                        }}
                      >
                        {t.title}
                      </span>
                    </li>
                  ))}
                  {tasks.length === 0 && events.length === 0 && (
                    <li className="text-xs py-2" style={{ color: 'var(--mm-ink-subtle)' }}>
                      Open space
                    </li>
                  )}
                </ul>
              </div>

              <div className="mt-4 pt-2">
                {addingDay === day ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      autoFocus
                      value={dayDraft}
                      onChange={(e) => setDayDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleAddDayTask(day);
                        if (e.key === 'Escape') setAddingDay(null);
                      }}
                      placeholder="New task..."
                      className="mm-input flex-1 min-w-0 px-2.5 py-1.5 rounded-lg text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddDayTask(day)}
                      className="mm-btn-primary px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setAddingDay(day);
                      setDayDraft('');
                    }}
                    className="w-full py-1.5 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1 mm-muted cursor-pointer hover:opacity-80"
                    style={{ color: 'var(--mm-ink-muted)' }}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Quick add</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Gentle Projects Hub ("Where I left off" + "I'm stuck" micro-step splitter) */}
      <section className="space-y-4 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold" style={{ color: 'var(--mm-ink)' }}>
              Active projects
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--mm-ink-muted)' }}>
              Save where you left off so restarting takes zero effort.
            </p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newProjTitle.trim()) return;
              store.addProject({
                title: newProjTitle.trim(),
                area: 'Personal',
                leftOffNote: 'Just getting started.',
                steps: [{ id: `ps_${Date.now()}`, text: 'Open doc & write first rough line', done: false }],
              });
              setNewProjTitle('');
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={newProjTitle}
              onChange={(e) => setNewProjTitle(e.target.value)}
              placeholder="New project..."
              className="mm-input min-h-[38px] px-3.5 rounded-full text-xs w-44"
            />
            <LiquidButton type="submit" variant="primary" className="px-4 rounded-full text-xs font-medium cursor-pointer">
              Add
            </LiquidButton>
          </form>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {state.projects.map((proj, idx) => {
            const doneCount = proj.steps.filter((s) => s.done).length;
            const pct = Math.round((doneCount / Math.max(1, proj.steps.length)) * 100);
            return (
              <LiquidGlassCard
                key={proj.id}
                tint={idx % 2 === 0 ? 'lavender' : 'peach'}
                className="rounded-[26px] p-5 space-y-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-mono-num" style={{ color: 'var(--mm-ink-subtle)' }}>
                      {proj.area} · {pct}% DONE
                    </p>
                    <h3 className="font-display text-base font-semibold mt-0.5" style={{ color: 'var(--mm-ink)' }}>
                      {proj.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => store.deleteProject(proj.id)}
                    className="p-1.5 rounded-lg opacity-60 hover:opacity-100 cursor-pointer"
                    aria-label="Delete project"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="h-2 rounded-full overflow-hidden bg-white/45 dark:bg-black/20">
                  <motion.div
                    className="h-full rounded-full"
                    style={{ backgroundColor: 'var(--mm-accent)' }}
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={LIQUID_SPRING}
                  />
                </div>

                <input
                  type="text"
                  value={proj.leftOffNote}
                  onChange={(e) => store.updateProjectNote(proj.id, e.target.value)}
                  placeholder="Where I left off..."
                  className="mm-input w-full min-h-[36px] px-3 rounded-xl text-xs"
                />

                <ul className="space-y-1.5">
                  {proj.steps.map((s) => (
                    <li key={s.id} className="flex items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => store.toggleProjectStep(proj.id, s.id)}
                        className="w-4 h-4 rounded-full border flex items-center justify-center shrink-0 cursor-pointer"
                        style={{
                          backgroundColor: s.done ? 'var(--mm-accent)' : 'transparent',
                          borderColor: s.done ? 'var(--mm-accent)' : 'var(--mm-border-strong)',
                          color: s.done ? 'var(--mm-accent-ink)' : 'transparent',
                        }}
                      >
                        <Check className="w-2.5 h-2.5" />
                      </button>
                      <span className={s.done ? 'line-through opacity-60' : ''} style={{ color: 'var(--mm-ink)' }}>
                        {s.text}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={stepDrafts[proj.id] ?? ''}
                    onChange={(e) => setStepDrafts((d) => ({ ...d, [proj.id]: e.target.value }))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        const val = (stepDrafts[proj.id] ?? '').trim();
                        if (!val) return;
                        store.addProjectStep(proj.id, val);
                        setStepDrafts((d) => ({ ...d, [proj.id]: '' }));
                      }
                    }}
                    placeholder="Add tiny next step..."
                    className="mm-input flex-1 min-h-[34px] px-3 rounded-full text-xs"
                  />
                  <LiquidButton
                    type="button"
                    variant="secondary"
                    onClick={() =>
                      store.addProjectStep(proj.id, 'Set a 5-min timer & do the easiest 10%')
                    }
                    className="px-3 py-1.5 rounded-full text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>I&apos;m stuck</span>
                  </LiquidButton>
                </div>
              </LiquidGlassCard>
            );
          })}
        </div>
      </section>
    </div>
  );
}
