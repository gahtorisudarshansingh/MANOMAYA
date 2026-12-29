import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Moon, Plus, Trash2 } from 'lucide-react';
import { SectionHeroBanner } from '../SectionHeroBanner';
import { LIQUID_SPRING, LiquidGlassCard } from '../liquid/LiquidGlass';
import type { PlannerStore } from '../../hooks/usePlannerStore';
import type { DailyCheckIn, LifeArea } from '../../types/planner';
import {
  addDays,
  formatDayNumber,
  formatWeekdayShort,
  getStreakCount,
  getWeeklyCount,
  todayKey,
} from '../../utils/dates';

interface Props {
  store: PlannerStore;
}

const MOODS: { id: DailyCheckIn['mood']; label: string }[] = [
  { id: 'bright', label: 'Bright' },
  { id: 'grounded', label: 'Grounded' },
  { id: 'scattered', label: 'Scattered' },
  { id: 'tender', label: 'Tender' },
  { id: 'drained', label: 'Drained' },
];

export function HabitsView({ store }: Props) {
  const { state } = store;
  const today = todayKey();
  const checkIn = store.getCheckIn(today);

  const [name, setName] = useState('');
  const [cue, setCue] = useState('');
  const [area, setArea] = useState<LifeArea>('Health');
  const [weeklyTarget, setWeeklyTarget] = useState(5);

  const last7 = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)),
    [today]
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = name.trim();
    if (!cleaned) return;
    store.addHabit({
      name: cleaned,
      area,
      weeklyTarget,
      cue: cue.trim() || undefined,
    });
    setName('');
    setCue('');
  };

  return (
    <div className="space-y-6 animate-mm-enter">
      <SectionHeroBanner
        imageSrc="/src/assets/images/habits_botanical_calm_1798536301830.jpg"
        imageAlt="Crystal clear morning dew droplets glistening on sage eucalyptus leaves"
        kicker="Flexible weekly rhythm"
        title="Habits & energy"
        subtitle="Forgiving weekly targets instead of brittle all-or-nothing streaks."
      />

      {/* Mood & Energy Reflection */}
      <section className="mm-surface rounded-[28px] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold" style={{ color: 'var(--mm-ink)' }}>
              Today&apos;s gentle check-in
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--mm-ink-muted)' }}>
              Notice your weather without judging it.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {MOODS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => store.updateCheckIn(today, { mood: m.id })}
                className="px-3 py-1.5 min-h-[36px] rounded-xl text-xs font-medium cursor-pointer transition-colors"
                style={{
                  backgroundColor: checkIn.mood === m.id ? 'var(--mm-accent)' : 'var(--mm-surface-muted)',
                  color: checkIn.mood === m.id ? 'var(--mm-accent-ink)' : 'var(--mm-ink-muted)',
                }}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <input
          type="text"
          value={checkIn.note}
          onChange={(e) => store.updateCheckIn(today, { note: e.target.value })}
          placeholder="One quiet line about how today feels..."
          className="mm-input w-full min-h-[42px] px-3.5 rounded-xl text-sm"
        />
      </section>

      {/* Sleep Rhythm & Movement Bars */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <LiquidGlassCard tint="sky" className="rounded-[28px] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Moon className="w-4 h-4" style={{ color: 'var(--mm-sub-sky-ink)' }} />
              <h2 className="font-display text-base font-semibold" style={{ color: 'var(--mm-ink)' }}>
                Sleep timeline
              </h2>
            </div>
            <label className="inline-flex items-center gap-2 text-xs">
              <span style={{ color: 'var(--mm-ink-muted)' }}>Last night</span>
              <input
                type="number"
                step="0.5"
                min="0"
                max="16"
                value={checkIn.sleepHours ?? 7}
                onChange={(e) =>
                  store.updateCheckIn(today, { sleepHours: Math.max(0, Number(e.target.value)) })
                }
                className="mm-input w-16 px-2 py-1 rounded-lg text-xs font-mono-num"
              />
              <span style={{ color: 'var(--mm-ink-subtle)' }}>h</span>
            </label>
          </div>
          <div className="flex items-end justify-between gap-2 h-28 pt-2">
            {last7.map((d, i) => {
              const hrs = state.checkIns[d]?.sleepHours ?? 0;
              const hPct = Math.max(8, Math.min(100, Math.round((hrs / 10) * 100)));
              return (
                <div key={`sl-${d}`} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="text-[10px] font-mono-num" style={{ color: 'var(--mm-ink-subtle)' }}>
                    {hrs ? `${hrs.toFixed(1)}h` : '—'}
                  </span>
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${hrs ? hPct : 8}%` }}
                    transition={{ ...LIQUID_SPRING, delay: i * 0.04 }}
                    className="w-full max-w-[30px] rounded-[10px]"
                    style={{
                      background: hrs
                        ? 'linear-gradient(180deg, #5AA3F0 0%, #2F6EC0 100%)'
                        : 'var(--mm-border-strong)',
                      opacity: hrs ? 1 : 0.35,
                    }}
                  />
                  <span className="text-[10px]" style={{ color: 'var(--mm-ink-muted)' }}>
                    {formatWeekdayShort(d).slice(0, 2)}
                  </span>
                </div>
              );
            })}
          </div>
        </LiquidGlassCard>

        <LiquidGlassCard tint="sage" className="rounded-[28px] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold" style={{ color: 'var(--mm-ink)' }}>
              Movement minutes
            </h2>
            <label className="inline-flex items-center gap-2 text-xs">
              <span style={{ color: 'var(--mm-ink-muted)' }}>Today</span>
              <input
                type="number"
                step="5"
                min="0"
                max="240"
                value={checkIn.movementMin ?? 0}
                onChange={(e) =>
                  store.updateCheckIn(today, { movementMin: Math.max(0, Number(e.target.value)) })
                }
                className="mm-input w-16 px-2 py-1 rounded-lg text-xs font-mono-num"
              />
              <span style={{ color: 'var(--mm-ink-subtle)' }}>m</span>
            </label>
          </div>
          <div className="flex items-end justify-between gap-2 h-28 pt-2">
            {last7.map((d, i) => {
              const mins = state.checkIns[d]?.movementMin ?? 0;
              const hPct = Math.max(8, Math.min(100, Math.round((mins / 60) * 100)));
              return (
                <div key={`mv-${d}`} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="text-[10px] font-mono-num" style={{ color: 'var(--mm-ink-subtle)' }}>
                    {mins ? `${mins}m` : '—'}
                  </span>
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${mins ? hPct : 8}%` }}
                    transition={{ ...LIQUID_SPRING, delay: i * 0.04 }}
                    className="w-full max-w-[30px] rounded-[10px]"
                    style={{
                      background: mins
                        ? 'linear-gradient(180deg, #62B582 0%, #2F7D50 100%)'
                        : 'var(--mm-border-strong)',
                      opacity: mins ? 1 : 0.35,
                    }}
                  />
                  <span className="text-[10px]" style={{ color: 'var(--mm-ink-muted)' }}>
                    {formatWeekdayShort(d).slice(0, 2)}
                  </span>
                </div>
              );
            })}
          </div>
        </LiquidGlassCard>
      </section>

      {/* Flexible 7-Day Habit Matrix */}
      <section className="mm-surface rounded-[28px] p-5 sm:p-6 overflow-x-auto">
        <div className="min-w-[600px]">
          <div className="grid grid-cols-[minmax(200px,1.5fr)_repeat(7,minmax(38px,1fr))_90px_36px] gap-2 pb-3 border-b items-center text-xs font-medium" style={{ borderColor: 'var(--mm-border)', color: 'var(--mm-ink-subtle)' }}>
            <span>Habit</span>
            {last7.map((d) => (
              <div key={d} className="text-center tabular-nums" style={{ color: d === today ? 'var(--mm-accent)' : 'var(--mm-ink-subtle)' }}>
                <div>{formatWeekdayShort(d).slice(0, 2)}</div>
                <div className="font-semibold mt-0.5">{formatDayNumber(d)}</div>
              </div>
            ))}
            <span className="text-right">Weekly goal</span>
            <span />
          </div>

          {state.habits.length === 0 ? (
            <p className="py-8 text-center text-sm" style={{ color: 'var(--mm-ink-muted)' }}>
              Add your first gentle habit below. Start tiny — 2 minutes counts.
            </p>
          ) : (
            <ul className="divide-y" style={{ borderColor: 'var(--mm-border)' }}>
              {state.habits.map((h) => {
                const weeklyCount = getWeeklyCount(h.completions, today);
                const streak = getStreakCount(h.completions, today);
                const metGoal = weeklyCount >= h.weeklyTarget;

                return (
                  <li
                    key={h.id}
                    className="grid grid-cols-[minmax(200px,1.5fr)_repeat(7,minmax(38px,1fr))_90px_36px] gap-2 py-3.5 items-center"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="text-sm font-medium truncate" style={{ color: 'var(--mm-ink)' }}>
                        {h.name}
                      </p>
                      <p className="text-[11px] truncate mt-0.5 tabular-nums" style={{ color: 'var(--mm-ink-subtle)' }}>
                        {h.cue || h.area}
                        {streak > 0 && ` · ${streak}d streak`}
                      </p>
                    </div>

                    {last7.map((d) => {
                      const done = h.completions.includes(d);
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => store.toggleHabitDay(h.id, d)}
                          className="w-9 h-9 mx-auto rounded-xl border flex items-center justify-center cursor-pointer transition-colors"
                          style={{
                            backgroundColor: done ? 'var(--mm-accent)' : 'var(--mm-surface-muted)',
                            borderColor: done ? 'var(--mm-accent)' : 'transparent',
                            color: done ? 'var(--mm-accent-ink)' : 'transparent',
                          }}
                          aria-label={`${h.name} on ${d}`}
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      );
                    })}

                    <div className="text-right tabular-nums">
                      <span
                        className="text-xs font-semibold"
                        style={{ color: metGoal ? 'var(--mm-success)' : 'var(--mm-ink)' }}
                      >
                        {weeklyCount} / {h.weeklyTarget}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => store.deleteHabit(h.id)}
                      className="p-2 rounded-lg mx-auto cursor-pointer hover:opacity-70"
                      style={{ color: 'var(--mm-ink-subtle)' }}
                      aria-label={`Delete ${h.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* Add New Habit */}
      <form onSubmit={handleAdd} className="mm-surface rounded-[28px] p-5 sm:p-6">
        <h3 className="font-display text-sm font-semibold mb-3" style={{ color: 'var(--mm-ink)' }}>
          Add a habit
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Habit name (keep it tiny)..."
            className="mm-input sm:col-span-5 min-h-[42px] px-3.5 rounded-xl text-sm"
          />
          <input
            type="text"
            value={cue}
            onChange={(e) => setCue(e.target.value)}
            placeholder="After cue (e.g. after coffee)"
            className="mm-input sm:col-span-3 min-h-[42px] px-3.5 rounded-xl text-sm"
          />
          <select
            value={area}
            onChange={(e) => setArea(e.target.value as LifeArea)}
            className="mm-input sm:col-span-2 min-h-[42px] px-2.5 rounded-xl text-xs"
          >
            {['Health', 'Personal', 'Work', 'Creative', 'Home', 'Rest'].map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
          <select
            value={weeklyTarget}
            onChange={(e) => setWeeklyTarget(Number(e.target.value))}
            className="mm-input sm:col-span-2 min-h-[42px] px-2.5 rounded-xl text-xs tabular-nums"
          >
            {[1, 2, 3, 4, 5, 6, 7].map((n) => (
              <option key={n} value={n}>{n}x / week</option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="mm-btn-primary mt-3 px-5 py-2.5 rounded-full text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add habit</span>
        </button>
      </form>
    </div>
  );
}
