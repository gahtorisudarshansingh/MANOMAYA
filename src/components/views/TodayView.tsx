import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BatteryLow,
  CalendarClock,
  Check,
  Clock,
  Droplets,
  Frown,
  Meh,
  Pill,
  Play,
  Plus,
  SlidersHorizontal,
  Smile,
  Sparkles,
  Sun,
} from 'lucide-react';
import type { PlannerStore } from '../../hooks/usePlannerStore';
import type {
  EnergyLevel,
  HomeCardVisibility,
  NavSection,
  PlannerTask,
  Routine,
} from '../../types/planner';
import {
  formatHour,
  formatLongDate,
  getGreeting,
  getWakingDayProgress,
  todayKey,
} from '../../utils/dates';
import {
  DROPLET_SPRING,
  JELLY_TAP_SPRING,
  LIQUID_SPRING,
  LiquidButton,
  LiquidGlassCard,
  LiquidModal,
  LiquidSegmentedControl,
} from '../liquid/LiquidGlass';
import { RoutinePlayerModal } from '../RoutinePlayerModal';

interface Props {
  store: PlannerStore;
  onNavigate: (section: NavSection) => void;
  onStartFocus: (task?: PlannerTask) => void;
  onOpenCapture: () => void;
}

const ENERGY_OPTIONS: { id: EnergyLevel; label: string }[] = [
  { id: 'low', label: 'Low energy' },
  { id: 'steady', label: 'Steady' },
  { id: 'high', label: 'High focus' },
];

const MOOD_FACES: {
  score: 1 | 2 | 3 | 4 | 5;
  label: string;
  moodKey: 'drained' | 'scattered' | 'tender' | 'grounded' | 'bright';
  color: string;
  icon: typeof Smile;
}[] = [
  { score: 1, label: 'Low', moodKey: 'drained', color: '#9D8EDB', icon: Frown },
  { score: 2, label: 'Meh', moodKey: 'scattered', color: '#E07F42', icon: Frown },
  { score: 3, label: 'Okay', moodKey: 'tender', color: '#BFA79A', icon: Meh },
  { score: 4, label: 'Good', moodKey: 'grounded', color: '#F0BC42', icon: Smile },
  { score: 5, label: 'Bright', moodKey: 'bright', color: '#7BB661', icon: Smile },
];

const ENERGY_BAR_LABELS = ['Empty', 'Low', 'Steady', 'High', 'Full'];

const HOME_CARD_LABELS: { key: keyof HomeCardVisibility; label: string }[] = [
  { key: 'nowStrip', label: 'Now / Next / Dinner strip' },
  { key: 'moodCheck', label: 'Mood & Energy check-in' },
  { key: 'topThree', label: 'Top 3 priorities' },
  { key: 'meds', label: "Today's doses & meds" },
  { key: 'routines', label: 'Step-by-step routines' },
  { key: 'countdowns', label: 'Upcoming countdowns' },
];

function daysUntil(targetDate: string): number {
  const now = new Date(`${todayKey()}T12:00:00`);
  const target = new Date(`${targetDate}T12:00:00`);
  return Math.round((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

export function TodayView({ store, onNavigate, onStartFocus, onOpenCapture }: Props) {
  const { state } = store;
  const today = todayKey();
  const checkIn = store.getCheckIn(today);
  const vis = state.preferences.homeCards;
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [showAllTasks, setShowAllTasks] = useState(false);
  const [editHomeOpen, setEditHomeOpen] = useState(false);
  const [activeRoutine, setActiveRoutine] = useState<Routine | null>(null);

  const dayProgress = useMemo(
    () => getWakingDayProgress(state.preferences.nudges.wakeHour, state.preferences.nudges.sleepHour),
    [state.preferences.nudges.wakeHour, state.preferences.nudges.sleepHour]
  );

  const todayTasks = useMemo(
    () => state.tasks.filter((t) => t.date === today),
    [state.tasks, today]
  );

  const mitTasks = todayTasks.filter((t) => t.priority === 'mit');
  const otherTasks = todayTasks.filter((t) => t.priority !== 'mit');
  const completedCount = todayTasks.filter((t) => t.completed).length;

  const openMit = mitTasks.filter((t) => !t.completed);
  const nowTask = openMit[0];
  const nextTask = openMit[1];
  const dinnerMeal = state.meals.find((m) => m.date === today && m.slot === 'dinner');

  const todayEvents = useMemo(
    () => state.events.filter((e) => e.date === today).sort((a, b) => (a.time || '').localeCompare(b.time || '')),
    [state.events, today]
  );

  const habitsToday = useMemo(
    () => state.habits.map((h) => ({ ...h, done: h.completions.includes(today) })),
    [state.habits, today]
  );

  const starters = state.dopamineMenu.filter((d) => d.section === 'starter').slice(0, 3);
  const takenMedsCount = state.medDoses.filter((m) => m.takenDates.includes(today)).length;

  const currentMoodScore =
    checkIn.moodScore ??
    (checkIn.mood === 'bright'
      ? 5
      : checkIn.mood === 'grounded'
        ? 4
        : checkIn.mood === 'tender'
          ? 3
          : checkIn.mood === 'scattered'
            ? 2
            : 1);
  const currentEnergyScore =
    checkIn.energyScore ?? (checkIn.energy === 'high' ? 4 : checkIn.energy === 'steady' ? 3 : 2);

  const gentleNudge = useMemo(() => {
    const tone = state.preferences.nudges.tone;
    if (checkIn.energy === 'low') {
      return {
        title: tone === 'direct' ? 'Low-energy plan active.' : 'Be gentle with your pace today.',
        body: 'Pick one tiny win and let the rest wait safely. Low Battery mode shrinks Today to just essentials.',
        cta: 'Open Low Battery',
        action: () => store.setMode('lowbattery'),
      };
    }
    if (checkIn.waterGlasses < 3 && new Date().getHours() >= 11) {
      return {
        title: tone === 'direct' ? 'Hydration reminder.' : 'Quick pause for water.',
        body: 'Refilling your glass resets focus faster than pushing through dry-brain fog.',
        cta: 'Log glass',
        action: () =>
          store.updateCheckIn(today, { waterGlasses: Math.min(20, checkIn.waterGlasses + 1) }),
      };
    }
    if (openMit.length > 0) {
      const next = openMit[0];
      return {
        title: tone === 'direct' ? 'Ready for a focus sprint?' : 'One thing at a time.',
        body: `Start softly with "${next.title}" for just ${next.durationMin} minutes.`,
        cta: 'Start timer',
        action: () => onStartFocus(next),
      };
    }
    return {
      title: 'Your essentials are clear.',
      body: 'Take a breath, enjoy something nourishing, or jot stray ideas into Mind & Dump.',
      cta: 'Open Mind & Dump',
      action: () => onNavigate('dump'),
    };
  }, [checkIn.energy, checkIn.waterGlasses, openMit, onNavigate, onStartFocus, state.preferences.nudges.tone, store, today]);

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTaskTitle.trim();
    if (!trimmed) return;
    store.addTask({
      title: trimmed,
      date: today,
      durationMin: 25,
      completed: false,
      priority: openMit.length < 3 ? 'mit' : 'normal',
      area: 'Personal',
      energy: checkIn.energy,
    });
    setNewTaskTitle('');
  };

  const displayName = state.preferences.name.trim();

  return (
    <div className="space-y-6">
      {/* Hero Banner with morphing Liquid Glass droplet energy toggle */}
      <section className="relative rounded-[30px] overflow-hidden mm-surface">
        <div className="relative min-h-[212px] sm:min-h-[234px] p-6 sm:p-8 flex flex-col justify-between gap-6">
          <img
            src="/src/assets/images/today_hero_glass_1798536297357.jpg"
            alt="Translucent frosted liquid glass ribbons floating in calm morning light"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(125deg, rgba(16, 26, 44, 0.58) 0%, rgba(22, 36, 62, 0.36) 55%, rgba(20, 32, 54, 0.24) 100%)',
            }}
          />
          <div
            className="absolute inset-0 pointer-events-none rounded-[30px]"
            style={{
              boxShadow:
                'inset 0 1.5px 0.5px rgba(255, 255, 255, 0.65), inset 0 -1px 0.5px rgba(255, 255, 255, 0.2)',
            }}
          />

          <div className="relative flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs sm:text-sm font-medium text-white/95">
              {formatLongDate(today)}
              <span className="mx-2 opacity-70" aria-hidden="true">·</span>
              <span className="tabular-nums">
                {completedCount} of {todayTasks.length} done
              </span>
            </p>
            <div className="flex items-center gap-2">
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                transition={JELLY_TAP_SPRING}
                onClick={() => store.setMode('foggy')}
                className="mm-glass-chip px-3 py-1.5 rounded-full text-xs font-medium text-white cursor-pointer hover:bg-white/30 transition-colors whitespace-nowrap shrink-0"
              >
                Foggy day
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                transition={JELLY_TAP_SPRING}
                onClick={() => store.setMode('lowbattery')}
                className="mm-glass-chip px-3 py-1.5 rounded-full text-xs font-medium text-white cursor-pointer hover:bg-white/30 transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <BatteryLow className="w-3.5 h-3.5" />
                <span>Low battery</span>
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                transition={JELLY_TAP_SPRING}
                onClick={() => setEditHomeOpen(true)}
                className="mm-glass-chip px-3 py-1.5 rounded-full text-xs font-medium text-white cursor-pointer hover:bg-white/30 transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Edit home</span>
              </motion.button>
            </div>
          </div>

          <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div className="max-w-2xl">
              <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-white text-balance">
                {getGreeting()}
                {displayName ? `, ${displayName}` : ''}.
              </h1>
              <p className="text-sm sm:text-base mt-2 text-white/90 leading-relaxed">
                {state.preferences.mode === 'guard'
                  ? 'Hyperfocus Guard is watching your pacing with gentle check-ins.'
                  : 'Small steps still count. Focus on just three calm anchors today.'}
              </p>
            </div>

            {/* Convex Refractive Liquid Glass Droplet Energy Selector */}
            <LiquidSegmentedControl
              layoutId="hero-energy-droplet"
              variant="hero"
              value={checkIn.energy}
              onChange={(opt) =>
                store.updateCheckIn(today, {
                  energy: opt,
                  energyScore: opt === 'low' ? 2 : opt === 'steady' ? 3 : 5,
                })
              }
              options={ENERGY_OPTIONS.map((o) => ({ value: o.id, label: o.label }))}
              className="self-start lg:self-auto"
            />
          </div>
        </div>
      </section>

      {/* Time-Blindness Daylight Progress Bar */}
      <LiquidGlassCard className="rounded-[26px] px-5 sm:px-6 py-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2 text-sm font-medium" style={{ color: 'var(--mm-ink)' }}>
            <Clock className="w-4 h-4" style={{ color: 'var(--mm-accent)' }} />
            <span>
              {dayProgress.state === 'after'
                ? 'Rest window'
                : `${dayProgress.hoursLeft}h ${String(dayProgress.minutesLeft).padStart(2, '0')}m left today`}
            </span>
          </div>
          <span className="text-xs font-mono-num" style={{ color: 'var(--mm-ink-subtle)' }}>
            {formatHour(state.preferences.nudges.wakeHour)} → {formatHour(state.preferences.nudges.sleepHour)} · {dayProgress.percentElapsed}% elapsed
          </span>
        </div>
        <div className="h-2.5 w-full rounded-full overflow-hidden mm-muted">
          <motion.div
            className="h-full rounded-full"
            style={{
              background:
                'linear-gradient(90deg, var(--mm-accent) 0%, color-mix(in srgb, var(--mm-accent) 72%, #E8965A 28%) 100%)',
            }}
            initial={{ width: 0 }}
            animate={{ width: `${dayProgress.percentElapsed}%` }}
            transition={{ type: 'spring', stiffness: 120, damping: 22 }}
          />
        </div>
      </LiquidGlassCard>

      {/* Subsurface-Scattering NOW / NEXT / DINNER TONIGHT 3-Card Strip */}
      {vis.nowStrip && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <LiquidGlassCard tint="peach" interactive className="rounded-[26px] p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--mm-sub-peach-ink)' }}>
              Now
            </p>
            <p className="font-display text-base font-semibold mt-1 leading-snug line-clamp-2" style={{ color: 'var(--mm-ink)' }}>
              {nowTask ? nowTask.title : 'Open breathing room'}
            </p>
            <p className="text-xs mt-1.5 font-mono-num" style={{ color: 'var(--mm-ink-muted)' }}>
              {nowTask ? `${nowTask.durationMin}m focus block` : 'Pick a tiny starter or rest'}
            </p>
            {nowTask && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => onStartFocus(nowTask)}
                className="mt-3 self-start inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
                style={{ color: 'var(--mm-sub-peach-ink)' }}
              >
                <Play className="w-3.5 h-3.5" />
                <span>Start focus</span>
              </motion.button>
            )}
          </LiquidGlassCard>

          <LiquidGlassCard tint="sky" interactive className="rounded-[26px] p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--mm-sub-sky-ink)' }}>
              Next up
            </p>
            <p className="font-display text-base font-semibold mt-1 leading-snug line-clamp-2" style={{ color: 'var(--mm-ink)' }}>
              {nextTask ? nextTask.title : todayEvents[0]?.title || 'Stretch & sip water'}
            </p>
            <p className="text-xs mt-1.5 font-mono-num" style={{ color: 'var(--mm-ink-muted)' }}>
              {nextTask
                ? `${nextTask.durationMin}m · ${nextTask.startHour !== undefined ? formatHour(nextTask.startHour) : 'Flexible'}`
                : todayEvents[0]?.time || 'Soft transition buffer'}
            </p>
          </LiquidGlassCard>

          <LiquidGlassCard tint="sage" interactive className="rounded-[26px] p-5">
            <button
              type="button"
              onClick={() => onNavigate('meals')}
              className="text-left w-full cursor-pointer"
            >
              <p className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: 'var(--mm-sub-sage-ink)' }}>
                Dinner tonight
              </p>
              <p className="font-display text-base font-semibold mt-1 leading-snug line-clamp-2" style={{ color: 'var(--mm-ink)' }}>
                {dinnerMeal ? dinnerMeal.title : 'Tap to pick a low-effort meal'}
              </p>
              <p className="text-xs mt-1.5" style={{ color: 'var(--mm-ink-muted)' }}>
                {dinnerMeal ? 'Already decided. One less thing.' : 'Safe Foods ready in 5 min.'}
              </p>
            </button>
          </LiquidGlassCard>
        </section>
      )}

      {/* Interactive Mood Faces + Segmented Energy Bar & Gentle Nudge (Rose subsurface!) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {vis.moodCheck && (
          <LiquidGlassCard className="lg:col-span-7 rounded-[28px] p-5 sm:p-6 justify-between gap-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-medium" style={{ color: 'var(--mm-ink-subtle)' }}>
                  TEN SECONDS, ONCE A DAY
                </p>
                <h2 className="font-display text-lg font-semibold" style={{ color: 'var(--mm-ink)' }}>
                  How are you feeling?
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('insights')}
                className="text-xs font-medium inline-flex items-center gap-1 cursor-pointer hover:opacity-80"
                style={{ color: 'var(--mm-accent)' }}
              >
                <span>Trends</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {MOOD_FACES.map((face) => {
                const Icon = face.icon;
                const active = currentMoodScore === face.score;
                return (
                  <motion.button
                    key={face.score}
                    type="button"
                    whileHover={{ y: -2, scale: 1.06 }}
                    whileTap={{ scale: 0.88 }}
                    transition={JELLY_TAP_SPRING}
                    onClick={() =>
                      store.updateCheckIn(today, {
                        mood: face.moodKey,
                        moodScore: face.score,
                      })
                    }
                    className="flex flex-col items-center gap-1.5 cursor-pointer"
                  >
                    <span
                      className="w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center border-2 transition-shadow"
                      style={{
                        backgroundColor: active ? face.color : 'var(--mm-surface-muted)',
                        borderColor: active ? 'var(--mm-ink)' : 'var(--mm-border-subtle)',
                        color: active ? '#FFFFFF' : 'var(--mm-ink-muted)',
                        boxShadow: active ? `0 10px 22px -6px ${face.color}` : 'none',
                      }}
                    >
                      <Icon className="w-5 h-5" />
                    </span>
                    <span
                      className="text-[11px] font-medium"
                      style={{ color: active ? 'var(--mm-ink)' : 'var(--mm-ink-subtle)' }}
                    >
                      {face.label}
                    </span>
                  </motion.button>
                );
              })}
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-medium" style={{ color: 'var(--mm-ink-subtle)' }}>
                ENERGY
              </p>
              <div className="grid grid-cols-5 gap-1.5">
                {ENERGY_BAR_LABELS.map((lbl, idx) => {
                  const lvl = (idx + 1) as 1 | 2 | 3 | 4 | 5;
                  const active = lvl <= currentEnergyScore;
                  const barColors = ['#E07F42', '#E59F4E', '#BFA79A', '#88B470', '#5E9B56'];
                  return (
                    <motion.button
                      key={lbl}
                      type="button"
                      whileTap={{ scale: 0.93 }}
                      transition={JELLY_TAP_SPRING}
                      onClick={() =>
                        store.updateCheckIn(today, {
                          energyScore: lvl,
                          energy: lvl <= 2 ? 'low' : lvl === 3 ? 'steady' : 'high',
                        })
                      }
                      className="flex flex-col items-center gap-1 cursor-pointer"
                    >
                      <span
                        className="w-full h-3.5 rounded-full transition-all"
                        style={{
                          backgroundColor: active ? barColors[idx] : 'var(--mm-surface-muted)',
                          border: active ? '1px solid rgba(255,255,255,0.6)' : '1px solid var(--mm-border-subtle)',
                        }}
                      />
                      <span className="text-[10px]" style={{ color: 'var(--mm-ink-subtle)' }}>
                        {lbl}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </LiquidGlassCard>
        )}

        <LiquidGlassCard tint="rose" className={`${vis.moodCheck ? 'lg:col-span-5' : 'lg:col-span-12'} rounded-[28px] p-5 sm:p-6 justify-between`}>
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--mm-sub-rose-ink)' }}>
              <Sparkles className="w-3.5 h-3.5" />
              <span>Gentle nudge</span>
            </div>
            <h2 className="font-display text-lg font-semibold mt-1.5" style={{ color: 'var(--mm-ink)' }}>
              {gentleNudge.title}
            </h2>
            <p className="text-sm mt-1.5 leading-relaxed" style={{ color: 'var(--mm-ink-muted)' }}>
              {gentleNudge.body}
            </p>
          </div>
          <LiquidButton
            variant="secondary"
            onClick={gentleNudge.action}
            className="mt-4 self-start px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>{gentleNudge.cta}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </LiquidButton>
        </LiquidGlassCard>
      </section>

      {/* Main Two-Column Workspace */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Top 3 Priorities + Routines */}
        <div className="lg:col-span-7 space-y-5">
          {vis.topThree && (
            <LiquidGlassCard tint="amber" className="rounded-[28px] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-4 mb-4">
                <div>
                  <p className="text-[11px] font-medium" style={{ color: 'var(--mm-sub-amber-ink)' }}>
                    IF ONLY THESE HAPPEN, IT&apos;S A GOOD DAY
                  </p>
                  <h2 className="font-display text-lg font-semibold" style={{ color: 'var(--mm-ink)' }}>
                    Top three
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('daily')}
                  className="text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer hover:opacity-75"
                  style={{ color: 'var(--mm-accent)' }}
                >
                  All tasks
                </button>
              </div>

              {mitTasks.length === 0 ? (
                <p className="py-6 text-center text-sm" style={{ color: 'var(--mm-ink-muted)' }}>
                  No top priorities yet. Add just one gentle anchor below.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {mitTasks.map((task, idx) => (
                    <motion.li
                      key={task.id}
                      layout
                      transition={LIQUID_SPRING}
                      className="rounded-[20px] bg-white/55 dark:bg-black/20 px-4 py-3 flex items-start gap-3 border border-white/60 dark:border-white/10"
                    >
                      <span className="text-xs font-mono-num pt-1" style={{ color: 'var(--mm-ink-subtle)' }}>
                        {idx + 1}
                      </span>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.8 }}
                        transition={JELLY_TAP_SPRING}
                        onClick={() => store.toggleTask(task.id)}
                        className="mt-0.5 w-6 h-6 min-w-[24px] rounded-full border-2 flex items-center justify-center cursor-pointer transition-colors"
                        style={{
                          backgroundColor: task.completed ? 'var(--mm-accent)' : 'transparent',
                          borderColor: task.completed ? 'var(--mm-accent)' : 'var(--mm-border-strong)',
                          color: task.completed ? 'var(--mm-accent-ink)' : 'transparent',
                        }}
                        aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </motion.button>

                      <div className="flex-1 min-w-0">
                        <p
                          className="text-sm sm:text-[15px] font-medium leading-snug"
                          style={{
                            color: task.completed ? 'var(--mm-ink-subtle)' : 'var(--mm-ink)',
                            textDecoration: task.completed ? 'line-through' : 'none',
                          }}
                        >
                          {task.title}
                        </p>
                        <p className="text-xs mt-1 tabular-nums" style={{ color: 'var(--mm-ink-subtle)' }}>
                          {task.area} · {task.durationMin} min
                          {state.preferences.nudges.showBufferHint && (
                            <span> ({task.durationMin + state.preferences.nudges.bufferMinutes}m w/ buffer)</span>
                          )}
                        </p>
                      </div>

                      {!task.completed && (
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.88 }}
                          onClick={() => onStartFocus(task)}
                          className="p-2 rounded-full bg-white/60 dark:bg-white/10 cursor-pointer"
                          style={{ color: 'var(--mm-ink)' }}
                          aria-label={`Focus on ${task.title}`}
                        >
                          <Play className="w-4 h-4" />
                        </motion.button>
                      )}
                    </motion.li>
                  ))}
                </ul>
              )}

              <form onSubmit={handleQuickAdd} className="mt-4 flex items-center gap-2">
                <input
                  type="text"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="Add a tiny priority for today..."
                  className="mm-input flex-1 min-h-[44px] px-4 rounded-full text-sm"
                />
                <LiquidButton
                  type="submit"
                  variant="primary"
                  className="min-h-[44px] px-4 rounded-full text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add</span>
                </LiquidButton>
              </form>
            </LiquidGlassCard>
          )}

          {otherTasks.length > 0 && (
            <LiquidGlassCard className="rounded-[26px] p-5 sm:p-6">
              <button
                type="button"
                onClick={() => setShowAllTasks((v) => !v)}
                className="w-full flex items-center justify-between text-left cursor-pointer"
              >
                <div>
                  <h3 className="font-display text-sm font-semibold" style={{ color: 'var(--mm-ink)' }}>
                    Extra energy tasks ({otherTasks.filter((t) => !t.completed).length} left)
                  </h3>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--mm-ink-subtle)' }}>
                    Zero pressure if these wait until tomorrow
                  </p>
                </div>
                <span className="text-xs font-medium" style={{ color: 'var(--mm-accent)' }}>
                  {showAllTasks ? 'Hide' : 'Show'}
                </span>
              </button>
              {showAllTasks && (
                <ul className="mt-4 divide-y mm-divider">
                  {otherTasks.map((task) => (
                    <li key={task.id} className="py-2.5 flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => store.toggleTask(task.id)}
                        className="w-5 h-5 rounded-full border flex items-center justify-center cursor-pointer"
                        style={{
                          backgroundColor: task.completed ? 'var(--mm-accent)' : 'transparent',
                          borderColor: task.completed ? 'var(--mm-accent)' : 'var(--mm-border-strong)',
                          color: task.completed ? 'var(--mm-accent-ink)' : 'transparent',
                        }}
                      >
                        <Check className="w-3 h-3" />
                      </button>
                      <span
                        className="text-sm flex-1"
                        style={{
                          color: task.completed ? 'var(--mm-ink-subtle)' : 'var(--mm-ink)',
                          textDecoration: task.completed ? 'line-through' : 'none',
                        }}
                      >
                        {task.title}
                      </span>
                      <span className="text-xs tabular-nums" style={{ color: 'var(--mm-ink-subtle)' }}>
                        {task.durationMin}m
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </LiquidGlassCard>
          )}

          {vis.routines && state.routines.length > 0 && (
            <LiquidGlassCard className="rounded-[28px] p-5 sm:p-6 space-y-3">
              <h2 className="font-display text-base font-semibold" style={{ color: 'var(--mm-ink)' }}>
                Step-by-step routines
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {state.routines.map((rt) => {
                  const doneToday = rt.completedDates.includes(today);
                  return (
                    <div
                      key={rt.id}
                      className="rounded-[20px] mm-muted p-4 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-semibold" style={{ color: 'var(--mm-ink)' }}>
                          {rt.name}
                        </p>
                        <p className="text-xs mt-0.5 tabular-nums" style={{ color: 'var(--mm-ink-subtle)' }}>
                          {rt.steps.length} tiny steps · {doneToday ? 'Done today' : `${rt.steps.reduce((s, x) => s + x.minutes, 0)}m total`}
                        </p>
                      </div>
                      <LiquidButton
                        variant={doneToday ? 'secondary' : 'primary'}
                        onClick={() => setActiveRoutine(rt)}
                        className="self-start px-4 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Play className="w-3 h-3" />
                        <span>{doneToday ? 'Run again' : 'Start player'}</span>
                      </LiquidButton>
                    </div>
                  );
                })}
              </div>
            </LiquidGlassCard>
          )}
        </div>

        {/* Right: Meds & Doses, Hydration, Habits, Countdowns, Dopamine */}
        <div className="lg:col-span-5 space-y-5">
          {vis.meds && (
            <LiquidGlassCard tint="lavender" className="rounded-[28px] p-5 sm:p-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-mono-num" style={{ color: 'var(--mm-sub-lavender-ink)' }}>
                    {takenMedsCount} OF {state.medDoses.length} TAKEN
                  </p>
                  <h2 className="font-display text-base font-semibold" style={{ color: 'var(--mm-ink)' }}>
                    Today&apos;s doses
                  </h2>
                </div>
                <Pill className="w-5 h-5" style={{ color: 'var(--mm-sub-lavender-ink)' }} />
              </div>

              <div className="space-y-2">
                {state.medDoses.map((med) => {
                  const taken = med.takenDates.includes(today);
                  return (
                    <motion.button
                      key={med.id}
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      transition={JELLY_TAP_SPRING}
                      onClick={() => store.toggleMedDose(med.id, today)}
                      className="w-full rounded-[18px] bg-white/55 dark:bg-black/20 px-3.5 py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer border border-white/60 dark:border-white/10"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: taken ? 'var(--mm-success)' : 'transparent',
                            borderColor: taken ? 'var(--mm-success)' : 'var(--mm-border-strong)',
                            color: taken ? '#FFFFFF' : 'transparent',
                          }}
                        >
                          <Check className="w-3 h-3" />
                        </span>
                        <div className="min-w-0">
                          <p
                            className={`text-sm font-medium truncate ${taken ? 'line-through opacity-65' : ''}`}
                            style={{ color: 'var(--mm-ink)' }}
                          >
                            {med.name}
                          </p>
                          <p className="text-[11px] font-mono-num" style={{ color: 'var(--mm-ink-subtle)' }}>
                            {med.dose} · {med.time}
                          </p>
                        </div>
                      </div>
                      <span
                        className="text-[11px] font-semibold shrink-0"
                        style={{ color: taken ? 'var(--mm-success)' : 'var(--mm-sub-lavender-ink)' }}
                      >
                        {taken ? 'Taken' : 'Log'}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </LiquidGlassCard>
          )}

          {/* Hydration */}
          <LiquidGlassCard className="rounded-[28px] p-5 sm:p-6">
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="font-display text-base font-semibold" style={{ color: 'var(--mm-ink)' }}>
                Hydration
              </h2>
              <span className="text-xs font-mono-num" style={{ color: 'var(--mm-ink-muted)' }}>
                {checkIn.waterGlasses} / {checkIn.waterGoal} glasses
              </span>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {Array.from({ length: checkIn.waterGoal }).map((_, i) => {
                const filled = i < checkIn.waterGlasses;
                return (
                  <motion.button
                    key={i}
                    type="button"
                    whileTap={{ scale: 0.84 }}
                    transition={JELLY_TAP_SPRING}
                    onClick={() =>
                      store.updateCheckIn(today, {
                        waterGlasses: filled && i === checkIn.waterGlasses - 1 ? i : i + 1,
                      })
                    }
                    className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-colors"
                    style={{
                      backgroundColor: filled ? 'var(--mm-accent)' : 'var(--mm-surface-muted)',
                      color: filled ? 'var(--mm-accent-ink)' : 'var(--mm-ink-subtle)',
                      boxShadow: filled ? '0 6px 14px -4px var(--mm-accent-glow)' : 'none',
                    }}
                    aria-label={`Set water intake to ${i + 1} glasses`}
                  >
                    <Droplets className="w-4 h-4" />
                  </motion.button>
                );
              })}
            </div>
          </LiquidGlassCard>

          {/* Habits quick check */}
          <LiquidGlassCard className="rounded-[28px] p-5 sm:p-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-base font-semibold" style={{ color: 'var(--mm-ink)' }}>
                Gentle habits
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('habits')}
                className="text-xs font-medium cursor-pointer hover:opacity-75"
                style={{ color: 'var(--mm-accent)' }}
              >
                Tracker
              </button>
            </div>
            <ul className="space-y-1.5">
              {habitsToday.slice(0, 4).map((h) => (
                <li key={h.id}>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    transition={JELLY_TAP_SPRING}
                    onClick={() => store.toggleHabitDay(h.id, today)}
                    className="w-full py-2.5 px-2.5 rounded-[16px] flex items-center gap-3 text-left cursor-pointer transition-colors"
                    style={{
                      backgroundColor: h.done ? 'var(--mm-accent-soft)' : 'transparent',
                    }}
                  >
                    <span
                      className="w-5 h-5 rounded-md border flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: h.done ? 'var(--mm-accent)' : 'transparent',
                        borderColor: h.done ? 'var(--mm-accent)' : 'var(--mm-border-strong)',
                        color: h.done ? 'var(--mm-accent-ink)' : 'transparent',
                      }}
                    >
                      <Check className="w-3.5 h-3.5" />
                    </span>
                    <span
                      className="text-sm truncate flex-1"
                      style={{
                        color: h.done ? 'var(--mm-ink-muted)' : 'var(--mm-ink)',
                        textDecoration: h.done ? 'line-through' : 'none',
                      }}
                    >
                      {h.name}
                    </span>
                  </motion.button>
                </li>
              ))}
            </ul>
          </LiquidGlassCard>

          {/* Countdowns */}
          {vis.countdowns && state.countdowns.length > 0 && (
            <LiquidGlassCard className="rounded-[26px] p-5 sm:p-6 space-y-3">
              <div className="flex items-center gap-2">
                <CalendarClock className="w-4 h-4" style={{ color: 'var(--mm-accent)' }} />
                <h2 className="font-display text-base font-semibold" style={{ color: 'var(--mm-ink)' }}>
                  Countdowns
                </h2>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {state.countdowns.slice(0, 4).map((cd) => {
                  const left = daysUntil(cd.date);
                  return (
                    <div key={cd.id} className="rounded-[18px] mm-muted p-3">
                      <p className="font-display text-xl font-semibold tabular-nums" style={{ color: 'var(--mm-accent)' }}>
                        {left <= 0 ? 'Today' : `${left}d`}
                      </p>
                      <p className="text-xs font-medium mt-0.5 truncate" style={{ color: 'var(--mm-ink)' }}>
                        {cd.title}
                      </p>
                    </div>
                  );
                })}
              </div>
            </LiquidGlassCard>
          )}

          {/* Quick Dopamine Starters */}
          <LiquidGlassCard className="rounded-[26px] p-5 sm:p-6">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Sun className="w-4 h-4" style={{ color: 'var(--mm-accent)' }} />
                <h2 className="font-display text-base font-semibold" style={{ color: 'var(--mm-ink)' }}>
                  Dopamine starters
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('dump')}
                className="text-xs font-medium cursor-pointer"
                style={{ color: 'var(--mm-accent)' }}
              >
                Full menu
              </button>
            </div>
            <ul className="space-y-2 text-sm" style={{ color: 'var(--mm-ink-muted)' }}>
              {starters.map((item) => (
                <li key={item.id} className="flex items-baseline justify-between gap-3">
                  <span>{item.title}</span>
                  <span className="text-xs tabular-nums shrink-0" style={{ color: 'var(--mm-ink-subtle)' }}>
                    {item.minutes}m
                  </span>
                </li>
              ))}
            </ul>
            <LiquidButton
              variant="secondary"
              onClick={onOpenCapture}
              className="w-full mt-4 py-2.5 rounded-full text-xs font-medium cursor-pointer"
            >
              Unload a stray thought
            </LiquidButton>
          </LiquidGlassCard>
        </div>
      </section>

      {/* Edit Home Customization Modal */}
      <LiquidModal
        open={editHomeOpen}
        onClose={() => setEditHomeOpen(false)}
        maxWidthClass="max-w-md"
        ariaLabel="Edit home cards"
      >
        <div className="p-6 space-y-4">
          <div>
            <h2 className="font-display text-lg font-semibold" style={{ color: 'var(--mm-ink)' }}>
              Edit Home
            </h2>
            <p className="text-xs mt-1" style={{ color: 'var(--mm-ink-muted)' }}>
              Keep only the cards that calm your mind today.
            </p>
          </div>
          <div className="space-y-2">
            {HOME_CARD_LABELS.map((item) => {
              const on = vis[item.key];
              return (
                <motion.button
                  key={item.key}
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => store.toggleHomeCard(item.key)}
                  className="w-full px-4 py-3 rounded-[18px] mm-muted flex items-center justify-between cursor-pointer"
                >
                  <span className="text-sm font-medium" style={{ color: 'var(--mm-ink)' }}>
                    {item.label}
                  </span>
                  <span
                    className="w-11 h-6 rounded-full p-0.5 transition-colors flex items-center"
                    style={{
                      backgroundColor: on ? 'var(--mm-accent)' : 'var(--mm-border-strong)',
                      justifyContent: on ? 'flex-end' : 'flex-start',
                    }}
                  >
                    <motion.span layout transition={DROPLET_SPRING} className="w-5 h-5 rounded-full bg-white shadow-sm" />
                  </span>
                </motion.button>
              );
            })}
          </div>
          <LiquidButton
            variant="primary"
            onClick={() => setEditHomeOpen(false)}
            className="w-full py-2.5 rounded-full text-sm font-medium cursor-pointer"
          >
            Done
          </LiquidButton>
        </div>
      </LiquidModal>

      {/* Step-by-step Routine Player */}
      <RoutinePlayerModal
        routine={activeRoutine}
        open={Boolean(activeRoutine)}
        onClose={() => setActiveRoutine(null)}
        onComplete={(id) => store.toggleRoutineComplete(id, today)}
      />
    </div>
  );
}
