import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Printer, Sparkles } from 'lucide-react';
import type { PlannerStore } from '../../hooks/usePlannerStore';
import { addDays, todayKey } from '../../utils/dates';
import { MoodBubbleChart } from '../charts/Infographics';
import {
  LIQUID_SPRING,
  LiquidButton,
  LiquidGlassCard,
  LiquidSegmentedControl,
} from '../liquid/LiquidGlass';

const MOOD_META: Record<number, { label: string; color: string; glow: string }> = {
  5: { label: 'Bright', color: '#7BB661', glow: '#4E8C3A' },
  4: { label: 'Good', color: '#F0BC42', glow: '#C48E1A' },
  3: { label: 'Okay', color: '#BFA79A', glow: '#8F776B' },
  2: { label: 'Meh', color: '#E07F42', glow: '#B3551D' },
  1: { label: 'Low', color: '#9D8EDB', glow: '#6B5BA8' },
};

const MOOD_FALLBACK_SCORE: Record<string, number> = {
  bright: 5,
  grounded: 4,
  tender: 3,
  scattered: 2,
  drained: 1,
};

const ENERGY_FALLBACK_SCORE: Record<string, number> = {
  high: 4,
  steady: 3,
  low: 2,
};

export function LookBackView({ store }: { store: PlannerStore }) {
  const [range, setRange] = useState<'week' | 'month' | 'quarter'>('month');
  const today = todayKey();
  const cutoff = addDays(today, range === 'week' ? -7 : range === 'month' ? -30 : -90);

  const checkIns = useMemo(
    () =>
      Object.values(store.state.checkIns).filter((c) => c.date >= cutoff && c.date <= today),
    [store.state.checkIns, cutoff, today]
  );

  const moodStats = useMemo(() => {
    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let moodSum = 0;
    let energySum = 0;
    checkIns.forEach((c) => {
      const m = c.moodScore ?? MOOD_FALLBACK_SCORE[c.mood] ?? 3;
      const e = c.energyScore ?? ENERGY_FALLBACK_SCORE[c.energy] ?? 3;
      counts[m] = (counts[m] || 0) + 1;
      moodSum += m;
      energySum += e;
    });
    const avgMood = checkIns.length ? moodSum / checkIns.length : 0;
    const avgEnergy = checkIns.length ? energySum / checkIns.length : 0;
    const bubbles = [5, 4, 3, 2, 1].map((score) => ({
      key: String(score),
      label: MOOD_META[score].label,
      count: counts[score] || 0,
      color: MOOD_META[score].color,
      glow: MOOD_META[score].glow,
    }));
    return { bubbles, avgMood, avgEnergy };
  }, [checkIns]);

  const tasksDone = store.state.tasks.filter((t) => t.completed).length;
  const habitsTicked = store.state.habits.reduce((acc, h) => acc + h.completions.length, 0);
  const sleepEntries = checkIns.filter((c) => typeof c.sleepHours === 'number');
  const avgSleep = sleepEntries.length
    ? (sleepEntries.reduce((s, c) => s + (c.sleepHours ?? 0), 0) / sleepEntries.length).toFixed(1)
    : '—';
  const totalMovement = checkIns.reduce((s, c) => s + (c.movementMin ?? 0), 0);

  // Activity bar chart by day of week (last 7 days or aggregated)
  const weeklyBars = useMemo(() => {
    return Array.from({ length: 7 }).map((_, i) => {
      const key = addDays(today, -(6 - i));
      const d = new Date(`${key}T12:00:00`);
      const label = d.toLocaleDateString('en-US', { weekday: 'short' });
      const habitHits = store.state.habits.filter((h) => h.completions.includes(key)).length;
      const ci = store.state.checkIns[key];
      const sleepH = ci?.sleepHours ?? 0;
      const moveM = ci?.movementMin ?? 0;
      return { key, label, habitHits, sleepH, moveM };
    });
  }, [store.state.habits, store.state.checkIns, today]);

  const maxHabit = Math.max(1, ...weeklyBars.map((b) => b.habitHits));
  const maxMove = Math.max(15, ...weeklyBars.map((b) => b.moveM));

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium" style={{ color: 'var(--mm-accent)' }}>
            Look back
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight mt-0.5" style={{ color: 'var(--mm-ink)' }}>
            Your gentle progress, in pictures
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--mm-ink-muted)' }}>
            No streaks to break — just quiet patterns of what lifts you up.
          </p>
        </div>
        <div className="flex items-center gap-2 print-hide">
          <LiquidSegmentedControl
            layoutId="lookback-range"
            size="sm"
            value={range}
            onChange={setRange}
            options={[
              { value: 'week', label: 'Week' },
              { value: 'month', label: 'Month' },
              { value: 'quarter', label: '3 months' },
            ]}
          />
          <LiquidButton
            variant="secondary"
            onClick={() => window.print()}
            className="px-3.5 py-2 rounded-full text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print</span>
          </LiquidButton>
        </div>
      </div>

      {/* Headline Infographic Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          { tint: 'peach' as const, label: 'Tasks finished', val: tasksDone, sub: 'small steps counted' },
          { tint: 'sage' as const, label: 'Habit check-ins', val: habitsTicked, sub: 'gentle wins' },
          { tint: 'sky' as const, label: 'Average sleep', val: avgSleep === '—' ? '—' : `${avgSleep}h`, sub: 'rested nights' },
          { tint: 'lavender' as const, label: 'Movement logged', val: `${totalMovement}m`, sub: 'kind to your body' },
        ].map((item, i) => (
          <motion.div
            key={item.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...LIQUID_SPRING, delay: i * 0.04 }}
          >
            <LiquidGlassCard tint={item.tint} className="rounded-[24px] p-4 sm:p-5 h-full">
              <p className="text-xs font-medium" style={{ color: 'var(--mm-ink-muted)' }}>
                {item.label}
              </p>
              <p className="font-display text-3xl font-semibold tabular-nums mt-1" style={{ color: 'var(--mm-ink)' }}>
                {item.val}
              </p>
              <p className="text-[11px] mt-1" style={{ color: 'var(--mm-ink-subtle)' }}>
                {item.sub}
              </p>
            </LiquidGlassCard>
          </motion.div>
        ))}
      </div>

      {/* Mood Overview Bubble Chart + Averages */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <LiquidGlassCard className="lg:col-span-7 rounded-[28px] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-mono-num" style={{ color: 'var(--mm-ink-subtle)' }}>
                {checkIns.length} CHECK-INS
              </p>
              <h2 className="font-display text-xl font-semibold" style={{ color: 'var(--mm-ink)' }}>
                Mood overview
              </h2>
            </div>
            <Sparkles className="w-5 h-5" style={{ color: 'var(--mm-accent)' }} />
          </div>

          <MoodBubbleChart data={moodStats.bubbles} />

          <div className="grid grid-cols-2 gap-3 pt-2 border-t mm-divider">
            <div className="mm-muted rounded-[18px] p-3.5">
              <p className="text-[11px]" style={{ color: 'var(--mm-ink-subtle)' }}>
                Average mood
              </p>
              <p className="font-display text-2xl font-semibold tabular-nums mt-0.5" style={{ color: 'var(--mm-ink)' }}>
                {moodStats.avgMood ? moodStats.avgMood.toFixed(1) : '—'}
                <span className="text-xs font-normal ml-1" style={{ color: 'var(--mm-ink-subtle)' }}>/ 5</span>
              </p>
            </div>
            <div className="mm-muted rounded-[18px] p-3.5">
              <p className="text-[11px]" style={{ color: 'var(--mm-ink-subtle)' }}>
                Average energy
              </p>
              <p className="font-display text-2xl font-semibold tabular-nums mt-0.5" style={{ color: 'var(--mm-ink)' }}>
                {moodStats.avgEnergy ? moodStats.avgEnergy.toFixed(1) : '—'}
                <span className="text-xs font-normal ml-1" style={{ color: 'var(--mm-ink-subtle)' }}>/ 5</span>
              </p>
            </div>
          </div>
        </LiquidGlassCard>

        {/* Weekly Rhythm Charts */}
        <LiquidGlassCard className="lg:col-span-5 rounded-[28px] p-5 sm:p-6 space-y-6">
          <div>
            <h2 className="font-display text-lg font-semibold" style={{ color: 'var(--mm-ink)' }}>
              7-day habit rhythm
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--mm-ink-muted)' }}>
              Notice your natural flow across the week.
            </p>
            <div className="flex items-end justify-between gap-2 h-32 pt-4">
              {weeklyBars.map((b, i) => {
                const hPct = Math.max(10, Math.round((b.habitHits / maxHabit) * 100));
                return (
                  <div key={b.key} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="text-[10px] font-mono-num" style={{ color: 'var(--mm-ink-subtle)' }}>
                      {b.habitHits}
                    </span>
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${hPct}%` }}
                      transition={{ ...LIQUID_SPRING, delay: i * 0.04 }}
                      className="w-full max-w-[28px] rounded-[10px]"
                      style={{
                        background:
                          'linear-gradient(180deg, color-mix(in srgb, var(--mm-accent) 88%, white 18%) 0%, var(--mm-accent) 100%)',
                        boxShadow: 'inset 0 1px 0.5px rgba(255,255,255,0.45)',
                      }}
                    />
                    <span className="text-[11px]" style={{ color: 'var(--mm-ink-muted)' }}>
                      {b.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t mm-divider">
            <h3 className="font-display text-sm font-semibold" style={{ color: 'var(--mm-ink)' }}>
              Movement minutes
            </h3>
            <div className="flex items-end justify-between gap-2 h-24 pt-3">
              {weeklyBars.map((b, i) => {
                const hPct = Math.max(8, Math.round((b.moveM / maxMove) * 100));
                return (
                  <div key={`mv-${b.key}`} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${hPct}%` }}
                      transition={{ ...LIQUID_SPRING, delay: i * 0.045 }}
                      className="w-full max-w-[26px] rounded-[9px]"
                      style={{
                        background:
                          'linear-gradient(180deg, color-mix(in srgb, var(--mm-success) 82%, white 18%) 0%, var(--mm-success) 100%)',
                      }}
                    />
                    <span className="text-[10px] font-mono-num" style={{ color: 'var(--mm-ink-subtle)' }}>
                      {b.moveM}m
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </LiquidGlassCard>
      </div>

      {/* Gentle Takeaways */}
      <LiquidGlassCard tint="amber" className="rounded-[26px] p-5 sm:p-6">
        <h2 className="font-display text-base font-semibold" style={{ color: 'var(--mm-ink)' }}>
          What lifted you most
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
          {store.state.triggers.slice(0, 3).map((t) => (
            <div key={t.id} className="rounded-[18px] bg-white/45 dark:bg-black/20 p-3.5 text-sm">
              <p className="text-[11px] font-medium" style={{ color: 'var(--mm-sub-amber-ink)' }}>
                {t.trigger}
              </p>
              <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--mm-ink)' }}>
                {t.coping}
              </p>
            </div>
          ))}
        </div>
      </LiquidGlassCard>
    </div>
  );
}
