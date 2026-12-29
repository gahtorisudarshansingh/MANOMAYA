import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, LayoutGroup, MotionConfig, motion } from 'framer-motion';
import {
  BatteryLow,
  Bell,
  Calendar,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  CloudFog,
  Inbox,
  LayoutGrid,
  PieChart,
  Plus,
  Settings,
  Shield,
  Sun,
  Target,
  Utensils,
  Volume2,
  VolumeX,
  Wallet,
  X,
} from 'lucide-react';
import {
  JELLY_TAP_SPRING,
  LIQUID_SPRING,
  LiquidButton,
  LiquidDockSurface,
  LiquidGlassFilterDefs,
  LiquidLensIndicator,
  LiquidPageTransition,
  useLiquidRipple,
} from './components/liquid/LiquidGlass';
import { InstallPromptBanner } from './components/InstallPromptBanner';
import { PWAInstallButton } from './components/PWAInstallButton';
import { QuickCaptureModal } from './components/QuickCaptureModal';
import { UpdatePrompt } from './components/UpdatePrompt';
import { BrainDumpView } from './components/views/BrainDumpView';
import { BudgetView } from './components/views/BudgetView';
import { CalendarView } from './components/views/CalendarView';
import { DailyView } from './components/views/DailyView';
import { FocusModeView } from './components/views/FocusModeView';
import { FoggyModeView } from './components/views/FoggyModeView';
import { HabitsView } from './components/views/HabitsView';
import { LookBackView } from './components/views/LookBackView';
import { LowBatteryModeView } from './components/views/LowBatteryModeView';
import { MealsView } from './components/views/MealsView';
import { RemindersView } from './components/views/RemindersView';
import { SettingsView } from './components/views/SettingsView';
import { TodayView } from './components/views/TodayView';
import { WeeklyView } from './components/views/WeeklyView';
import { THEMES } from './data/seedData';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { usePlannerStore } from './hooks/usePlannerStore';
import type { NavSection, PlannerMode, PlannerTask } from './types/planner';
import {
  getModeSoundsEnabled,
  playGentleChime,
  playModeTransitionSound,
  setModeSoundsEnabled,
} from './utils/audio';
import { isWithinQuietHours, todayKey } from './utils/dates';

const NAV_GROUPS: {
  label: string;
  items: { id: NavSection; label: string; icon: typeof Sun }[];
}[] = [
  {
    label: 'Plan',
    items: [
      { id: 'today', label: 'Today', icon: Sun },
      { id: 'daily', label: 'Daily', icon: CalendarDays },
      { id: 'weekly', label: 'Weekly', icon: CalendarRange },
      { id: 'calendar', label: 'Calendar', icon: Calendar },
    ],
  },
  {
    label: 'Life',
    items: [
      { id: 'habits', label: 'Habits', icon: CheckCircle2 },
      { id: 'meals', label: 'Meals', icon: Utensils },
      { id: 'budget', label: 'Budget', icon: Wallet },
      { id: 'dump', label: 'Mind & Dump', icon: Inbox },
    ],
  },
  {
    label: 'Reflect',
    items: [
      { id: 'insights', label: 'Look back', icon: PieChart },
      { id: 'reminders', label: 'Reminders', icon: Bell },
      { id: 'settings', label: 'Settings', icon: Settings },
    ],
  },
];

const MODE_OPTIONS: { id: PlannerMode; label: string; icon: typeof Sun }[] = [
  { id: 'standard', label: 'Standard', icon: Sun },
  { id: 'focus', label: 'Focus', icon: Target },
  { id: 'foggy', label: 'Foggy', icon: CloudFog },
  { id: 'lowbattery', label: 'Low Batt', icon: BatteryLow },
  { id: 'guard', label: 'Guard', icon: Shield },
];

const SECTION_TITLES: Record<NavSection, string> = {
  today: 'Today',
  daily: 'Daily Planner',
  weekly: 'Weekly Planner',
  calendar: 'Calendar',
  habits: 'Habits & Energy',
  meals: 'Meals & Groceries',
  budget: 'Mindful Budget',
  dump: 'Mind & Brain Dump',
  insights: 'Look Back',
  reminders: 'Gentle Reminders',
  settings: 'Settings',
};

function LiquidSidebarItem({
  active,
  label,
  icon: Icon,
  onClick,
}: {
  active: boolean;
  label: string;
  icon: typeof Sun;
  onClick: () => void;
}) {
  const { triggerRipple, rippleLayer } = useLiquidRipple();
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.95 }}
      transition={JELLY_TAP_SPRING}
      onClick={(e) => {
        triggerRipple(e);
        onClick();
      }}
      className="relative overflow-hidden w-full px-3 py-2 rounded-full flex items-center gap-2.5 text-sm font-medium cursor-pointer transition-colors duration-200"
      style={{
        color: active ? 'var(--mm-accent)' : 'var(--mm-ink-muted)',
      }}
    >
      {active && <LiquidLensIndicator layoutId="sidebar-nav-droplet" variant="dock" />}
      {rippleLayer}
      <motion.span layout="position" className="relative z-[1] flex items-center gap-2.5 min-w-0">
        <Icon className="w-4 h-4 shrink-0" />
        <span className="whitespace-nowrap truncate">{label}</span>
      </motion.span>
    </motion.button>
  );
}

function LiquidModeItem({
  active,
  label,
  icon: Icon,
  spanFull,
  onClick,
}: {
  active: boolean;
  label: string;
  icon: typeof Sun;
  spanFull: boolean;
  onClick: () => void;
}) {
  const { triggerRipple, rippleLayer } = useLiquidRipple();
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.92 }}
      transition={JELLY_TAP_SPRING}
      onClick={(e) => {
        triggerRipple(e);
        onClick();
      }}
      className={`relative overflow-hidden px-2 py-1.5 rounded-full text-[11px] font-medium inline-flex items-center justify-center gap-1 cursor-pointer transition-colors duration-200 ${
        spanFull ? 'col-span-2' : ''
      }`}
      style={{
        color: active ? 'var(--mm-accent-ink)' : 'var(--mm-ink-muted)',
      }}
    >
      {active && <LiquidLensIndicator layoutId="mode-switch-droplet" variant="mode" />}
      {rippleLayer}
      <motion.span layout="position" className="relative z-[1] inline-flex items-center gap-1 truncate">
        <Icon className="w-3 h-3 shrink-0" />
        <span className="truncate">{label}</span>
      </motion.span>
    </motion.button>
  );
}

function LiquidMobileDockTab({
  active,
  label,
  icon: Icon,
  onClick,
}: {
  active: boolean;
  label: string;
  icon: typeof Sun;
  onClick: () => void;
}) {
  const { triggerRipple, rippleLayer } = useLiquidRipple();
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.88 }}
      transition={JELLY_TAP_SPRING}
      onClick={(e) => {
        triggerRipple(e);
        onClick();
      }}
      className="relative overflow-hidden flex flex-col items-center justify-center min-h-[48px] mx-0.5 rounded-full cursor-pointer transition-colors duration-200"
      style={{
        color: active ? 'var(--mm-accent)' : 'var(--mm-ink-muted)',
      }}
    >
      {active && <LiquidLensIndicator layoutId="mobile-dock-droplet" variant="dock" />}
      {rippleLayer}
      <motion.span layout="position" className="relative z-[1] flex flex-col items-center justify-center">
        <Icon className="w-[19px] h-[19px]" />
        <span className="text-[10px] font-medium mt-0.5">{label}</span>
      </motion.span>
    </motion.button>
  );
}

export default function App() {
  const store = usePlannerStore();
  const isOnline = useOnlineStatus();
  const { preferences } = store.state;

  const [activeSection, setActiveSection] = useState<NavSection>('today');
  const [selectedDate, setSelectedDate] = useState<string>(todayKey());
  const [focusTask, setFocusTask] = useState<PlannerTask | null>(null);
  const [captureOpen, setCaptureOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [modeSoundsOn, setModeSoundsOn] = useState<boolean>(() => getModeSoundsEnabled());
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const firedRemindersRef = useRef<Set<string>>(new Set());
  const mobileScrollRef = useRef<HTMLDivElement>(null);

  const switchMode = useCallback(
    (nextMode: PlannerMode) => {
      if (nextMode !== preferences.mode) {
        playModeTransitionSound(nextMode);
      }
      store.setMode(nextMode);
    },
    [preferences.mode, store],
  );

  const toggleModeSounds = useCallback(() => {
    setModeSoundsOn((prev) => {
      const next = !prev;
      setModeSoundsEnabled(next);
      if (next) {
        playModeTransitionSound(preferences.mode);
      }
      return next;
    });
  }, [preferences.mode]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4200);
  }, []);

  // Support OS quick-launch shortcuts when opened from installed Android/Mac/Windows icon
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const viewParam = params.get('view') as NavSection | null;
    const modeParam = params.get('mode') as PlannerMode | null;
    const validViews: NavSection[] = [
      'today',
      'daily',
      'weekly',
      'calendar',
      'habits',
      'meals',
      'budget',
      'dump',
      'insights',
      'reminders',
      'settings',
    ];
    if (viewParam && validViews.includes(viewParam)) {
      setActiveSection(viewParam);
    }
    if (modeParam && ['standard', 'focus', 'foggy', 'lowbattery', 'guard'].includes(modeParam)) {
      store.setMode(modeParam);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync theme, dark class, text scale, accessibility attributes & theme-color
  useEffect(() => {
    const html = document.documentElement;
    const meta = THEMES.find((t) => t.id === preferences.theme) ?? THEMES[0];
    html.setAttribute('data-theme', preferences.theme);
    html.setAttribute('data-text-scale', preferences.textScale || 'md');
    if (meta.dark) {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }
    html.setAttribute('data-reading', preferences.readingComfort ? 'comfort' : 'default');
    html.setAttribute('data-reduced-motion', String(preferences.reducedMotion || preferences.mode === 'foggy'));

    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', meta.swatches[0]);
    }
  }, [preferences.theme, preferences.textScale, preferences.readingComfort, preferences.reducedMotion, preferences.mode]);

  // Global Cmd/Ctrl + K quick capture shortcut
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCaptureOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setCaptureOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  // Offline reminder checker (respects Quiet Hours)
  useEffect(() => {
    const interval = window.setInterval(() => {
      const nudges = store.state.preferences.nudges;
      if (!nudges.enabled) return;
      if (isWithinQuietHours(nudges.quietStart, nudges.quietEnd)) return;

      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const dayKey = todayKey();
      const isWeekday = now.getDay() >= 1 && now.getDay() <= 5;

      store.state.reminders.forEach((rem) => {
        if (!rem.enabled) return;
        if (rem.repeat === 'weekdays' && !isWeekday) return;
        if (rem.time !== hhmm) return;
        const fireKey = `${rem.id}_${dayKey}_${hhmm}`;
        if (firedRemindersRef.current.has(fireKey)) return;
        firedRemindersRef.current.add(fireKey);

        playGentleChime('soft');
        showToast(rem.message || rem.title);
        if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
          try {
            new Notification(rem.title, { body: rem.message, icon: '/pwa-192x192.png' });
          } catch {
            // ignore notification errors inside sandboxed iframes
          }
        }
      });
    }, 30000);
    return () => window.clearInterval(interval);
  }, [store.state.preferences.nudges, store.state.reminders, showToast]);

  // Hyperfocus Guard gentle periodic check-in
  useEffect(() => {
    if (preferences.mode !== 'guard') return;
    const mins = Math.max(20, preferences.nudges.hydrateEveryMin || 45);
    const id = window.setInterval(() => {
      if (isWithinQuietHours(preferences.nudges.quietStart, preferences.nudges.quietEnd)) return;
      playGentleChime('soft');
      showToast('Hyperfocus check-in: sip water, unclench your jaw, and blink softly.');
    }, mins * 60 * 1000);
    return () => window.clearInterval(id);
  }, [preferences.mode, preferences.nudges.hydrateEveryMin, preferences.nudges.quietStart, preferences.nudges.quietEnd, showToast]);

  const scrollToTop = () => {
    mobileScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigate = (section: NavSection) => {
    setActiveSection(section);
    setMobileMenuOpen(false);
    if (preferences.mode === 'focus' || preferences.mode === 'foggy' || preferences.mode === 'lowbattery') {
      switchMode('standard');
    }
    scrollToTop();
  };

  const handleStartFocus = (task?: PlannerTask) => {
    setFocusTask(task ?? null);
    switchMode('focus');
    scrollToTop();
  };

  const handleOpenDay = (dateKey: string) => {
    setSelectedDate(dateKey);
    setActiveSection('daily');
    if (preferences.mode === 'focus' || preferences.mode === 'foggy' || preferences.mode === 'lowbattery') {
      switchMode('standard');
    }
    scrollToTop();
  };

  const isSpecialMode =
    preferences.mode === 'focus' ||
    preferences.mode === 'foggy' ||
    preferences.mode === 'lowbattery';

  const activeTitle =
    preferences.mode === 'focus'
      ? 'Focus Mode'
      : preferences.mode === 'foggy'
        ? 'Foggy Day'
        : preferences.mode === 'lowbattery'
          ? 'Low Battery'
          : SECTION_TITLES[activeSection];

  const viewKey = isSpecialMode ? `mode-${preferences.mode}` : `section-${activeSection}`;

  const renderMainContent = () => {
    if (preferences.mode === 'focus') {
      return (
        <FocusModeView
          store={store}
          initialTask={focusTask}
          onExit={() => switchMode('standard')}
        />
      );
    }

    if (preferences.mode === 'foggy') {
      return (
        <FoggyModeView
          store={store}
          onExit={() => switchMode('standard')}
        />
      );
    }

    if (preferences.mode === 'lowbattery') {
      return (
        <LowBatteryModeView
          store={store}
          onExit={() => switchMode('standard')}
        />
      );
    }

    switch (activeSection) {
      case 'today':
        return (
          <TodayView
            store={store}
            onNavigate={handleNavigate}
            onStartFocus={handleStartFocus}
            onOpenCapture={() => setCaptureOpen(true)}
          />
        );
      case 'daily':
        return (
          <DailyView
            store={store}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            onStartFocus={handleStartFocus}
            onNotify={showToast}
          />
        );
      case 'weekly':
        return <WeeklyView store={store} onOpenDay={handleOpenDay} />;
      case 'calendar':
        return <CalendarView store={store} onOpenDay={handleOpenDay} />;
      case 'habits':
        return <HabitsView store={store} />;
      case 'meals':
        return <MealsView store={store} onNotify={showToast} />;
      case 'budget':
        return <BudgetView store={store} onNotify={showToast} />;
      case 'dump':
        return <BrainDumpView store={store} onNotify={showToast} />;
      case 'insights':
        return <LookBackView store={store} />;
      case 'reminders':
        return <RemindersView store={store} onNotify={showToast} />;
      case 'settings':
        return <SettingsView store={store} onNotify={showToast} />;
    }
  };

  return (
    <MotionConfig reducedMotion={preferences.reducedMotion || preferences.mode === 'foggy' ? 'always' : 'user'}>
      <LiquidGlassFilterDefs />
      {/* Luminous fixed ambient light orbs so crystal Liquid Glass visibly catches & refracts depth */}
      <div aria-hidden="true" className="fixed inset-0 -z-10 pointer-events-none overflow-hidden">
        <div
          className="absolute -top-24 -left-20 w-[44vw] max-w-[560px] h-[44vw] max-h-[560px] rounded-full blur-[88px] opacity-80"
          style={{ background: 'var(--mm-mesh-1)' }}
        />
        <div
          className="absolute top-[18%] -right-24 w-[40vw] max-w-[520px] h-[40vw] max-h-[520px] rounded-full blur-[96px] opacity-75"
          style={{ background: 'var(--mm-mesh-2)' }}
        />
        <div
          className="absolute -bottom-28 left-[28%] w-[48vw] max-w-[620px] h-[48vw] max-h-[620px] rounded-full blur-[100px] opacity-75"
          style={{ background: 'var(--mm-mesh-3)' }}
        />
      </div>
      <div className="h-[100dvh] overflow-hidden md:h-auto md:min-h-[100dvh] md:overflow-visible flex relative" style={{ color: 'var(--mm-ink)' }}>
        {/* Floating Liquid Glass Desktop & Tablet Sidebar */}
        <aside className="hidden md:flex md:flex-col w-64 shrink-0 sticky top-0 h-[100dvh] p-3">
          <LiquidDockSurface className="rounded-[30px] h-full px-4 py-5 flex flex-col">
            <div className="space-y-4 flex-1 min-h-0 overflow-y-auto overscroll-contain pr-1">
              {/* Brand: Steady + Manomaya logo mark */}
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                transition={JELLY_TAP_SPRING}
                onClick={() => handleNavigate('today')}
                className="flex items-center gap-2.5 px-2 text-left cursor-pointer"
              >
                <img
                  src="/icon.svg"
                  alt="Manomaya"
                  className="w-8 h-8 rounded-[11px] shrink-0 shadow-sm"
                />
                <span className="font-display text-lg font-semibold tracking-tight whitespace-nowrap" style={{ color: 'var(--mm-ink)' }}>
                  Steady
                </span>
              </motion.button>

              {/* Navigation Groups with isolated morphing Liquid Glass droplet */}
              <LayoutGroup id="sidebar-nav-group">
                <nav className="space-y-4" aria-label="Primary navigation">
                  {NAV_GROUPS.map((group) => (
                    <div key={group.label}>
                      <p className="px-3 mb-1 text-[11px] font-medium" style={{ color: 'var(--mm-ink-subtle)' }}>
                        {group.label}
                      </p>
                      <ul className="space-y-0.5">
                        {group.items.map((item) => (
                          <li key={item.id}>
                            <LiquidSidebarItem
                              active={!isSpecialMode && activeSection === item.id}
                              label={item.label}
                              icon={item.icon}
                              onClick={() => handleNavigate(item.id)}
                            />
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </nav>
              </LayoutGroup>
            </div>

            {/* Bottom Mode Switcher with isolated morphing active pill */}
            <div className="space-y-3 pt-3.5 border-t" style={{ borderColor: 'var(--mm-border-subtle)' }}>
              <div>
                <div className="flex items-center justify-between px-2 mb-1.5">
                  <p className="text-[11px] font-medium" style={{ color: 'var(--mm-ink-subtle)' }}>
                    Mode
                  </p>
                  <button
                    type="button"
                    onClick={toggleModeSounds}
                    className="p-1 rounded-full cursor-pointer transition-opacity hover:opacity-100 opacity-75"
                    style={{ color: modeSoundsOn ? 'var(--mm-accent)' : 'var(--mm-ink-subtle)' }}
                    aria-label={modeSoundsOn ? 'Mute mode sounds' : 'Enable mode sounds'}
                    title={modeSoundsOn ? 'Mode sounds on' : 'Mode sounds muted'}
                  >
                    {modeSoundsOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                  </button>
                </div>
                <LayoutGroup id="mode-switch-group">
                  <div className="grid grid-cols-2 gap-1">
                    {MODE_OPTIONS.map((m) => (
                      <LiquidModeItem
                        key={m.id}
                        active={preferences.mode === m.id}
                        label={m.label}
                        icon={m.icon}
                        spanFull={m.id === 'standard'}
                        onClick={() => switchMode(m.id)}
                      />
                    ))}
                  </div>
                </LayoutGroup>
              </div>

              <div className="flex justify-center">
                <PWAInstallButton variant="compact" label="Install offline app" />
              </div>

              <p className="text-[11px] text-center" style={{ color: 'var(--mm-ink-subtle)' }}>
                by Manomaya
              </p>
            </div>
          </LiquidDockSurface>
        </aside>

        {/* Main Content Area (dedicated inner scroll region on mobile so bottom dock never drifts) */}
        <div
          ref={mobileScrollRef}
          className="flex-1 min-w-0 min-h-0 flex flex-col overflow-y-auto overscroll-y-contain md:overflow-visible"
        >
          {/* Floating Liquid Glass Top Header with live cursor glare */}
          <div className="sticky top-0 z-30 px-3 sm:px-5 lg:px-8 pt-3">
            <header>
              <LiquidDockSurface
                className="h-14 px-4 sm:px-5 rounded-full"
                innerClassName="h-full w-full flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src="/icon.svg"
                    alt="Manomaya"
                    className="w-7 h-7 rounded-[9px] md:hidden shrink-0"
                  />
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={activeTitle}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                      className="font-display text-base font-semibold whitespace-nowrap truncate"
                      style={{ color: 'var(--mm-ink)' }}
                    >
                      <span className="md:hidden">Steady</span>
                      <span className="hidden md:inline">{activeTitle}</span>
                    </motion.span>
                  </AnimatePresence>
                </div>

                <div className="hidden sm:flex items-center gap-1 text-xs" style={{ color: 'var(--mm-ink-subtle)' }}>
                  {!isOnline && <span className="font-medium" style={{ color: 'var(--mm-warning)' }}>Offline · saved locally</span>}
                  {isOnline && preferences.mode === 'guard' && (
                    <span className="font-medium" style={{ color: 'var(--mm-accent)' }}>Hyperfocus Guard active</span>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <LiquidButton
                    type="button"
                    variant="primary"
                    onClick={() => setCaptureOpen(true)}
                    className="px-4 py-2 min-h-[38px] rounded-full text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-4 h-4 shrink-0" />
                    <span>Capture</span>
                  </LiquidButton>
                </div>
              </LiquidDockSurface>
            </header>
          </div>

          {/* Scrollable Workspace with TRUE Fluid Spring Page Transitions */}
          <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-28 md:pb-12">
            <AnimatePresence mode="wait" initial={false}>
              <LiquidPageTransition key={viewKey}>
                {renderMainContent()}
              </LiquidPageTransition>
            </AnimatePresence>
          </main>
        </div>

        {/* Floating Liquid Glass Mobile Dock — pinned permanently inside 100dvh mobile shell */}
        <LayoutGroup id="mobile-dock-group">
          <nav
            aria-label="Mobile navigation"
            className="md:hidden absolute left-3 right-3 z-50 grid grid-cols-5 items-center h-[62px] rounded-full px-1.5 mm-glass-dock"
            style={{ bottom: 'max(12px, env(safe-area-inset-bottom, 0px))' }}
          >
            {(
              [
                { id: 'today', label: 'Today', icon: Sun },
                { id: 'daily', label: 'Plan', icon: CalendarDays },
                { id: 'habits', label: 'Habits', icon: CheckCircle2 },
                { id: 'insights', label: 'Look', icon: PieChart },
              ] as const
            ).map((tab) => (
              <LiquidMobileDockTab
                key={tab.id}
                active={!isSpecialMode && activeSection === tab.id}
                label={tab.label}
                icon={tab.icon}
                onClick={() => handleNavigate(tab.id)}
              />
            ))}

            <motion.button
              type="button"
              whileTap={{ scale: 0.88 }}
              transition={JELLY_TAP_SPRING}
              onClick={() => setMobileMenuOpen(true)}
              className="flex flex-col items-center justify-center min-h-[48px] mx-0.5 rounded-full cursor-pointer transition-colors"
              style={{
                backgroundColor: mobileMenuOpen ? 'var(--mm-accent-soft)' : 'transparent',
                color: mobileMenuOpen ? 'var(--mm-accent)' : 'var(--mm-ink-muted)',
              }}
            >
              <LayoutGrid className="w-[19px] h-[19px]" />
              <span className="text-[10px] font-medium mt-0.5">More</span>
            </motion.button>
          </nav>
        </LayoutGroup>

        {/* Animated Mobile "More" Liquid Glass Sheet */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              className="md:hidden fixed inset-0 z-50 flex items-end"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
            >
              <motion.div
                aria-hidden="true"
                className="absolute inset-0 bg-black/32"
                initial={{ backdropFilter: 'blur(0px)' }}
                animate={{ backdropFilter: 'blur(14px)' }}
                exit={{ backdropFilter: 'blur(0px)' }}
              />
              <motion.div
                initial={{ y: '100%', scale: 0.98 }}
                animate={{ y: 0, scale: 1 }}
                exit={{ y: '100%', scale: 0.98 }}
                transition={LIQUID_SPRING}
                className="relative z-[1] mm-surface-modal w-full rounded-t-[32px] p-5 pb-8 space-y-5 max-h-[85dvh] overflow-y-auto"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="w-10 h-1 rounded-full mx-auto mm-muted" />
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <img src="/icon.svg" alt="Manomaya" className="w-7 h-7 rounded-[9px]" />
                    <h2 className="font-display text-lg font-semibold" style={{ color: 'var(--mm-ink)' }}>
                      Steady
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    className="p-2 rounded-full mm-muted cursor-pointer"
                    style={{ color: 'var(--mm-ink-muted)' }}
                    aria-label="Close menu"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-medium" style={{ color: 'var(--mm-ink-subtle)' }}>
                      Mode
                    </p>
                    <button
                      type="button"
                      onClick={toggleModeSounds}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium mm-muted cursor-pointer"
                      style={{ color: modeSoundsOn ? 'var(--mm-accent)' : 'var(--mm-ink-subtle)' }}
                      aria-label={modeSoundsOn ? 'Mute mode sounds' : 'Enable mode sounds'}
                    >
                      {modeSoundsOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                      <span>{modeSoundsOn ? 'Sound on' : 'Muted'}</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {MODE_OPTIONS.map((m) => {
                      const Icon = m.icon;
                      const active = preferences.mode === m.id;
                      return (
                        <motion.button
                          key={m.id}
                          type="button"
                          whileTap={{ scale: 0.92 }}
                          onClick={() => {
                            switchMode(m.id);
                            setMobileMenuOpen(false);
                          }}
                          className="py-2.5 rounded-[18px] flex flex-col items-center gap-1 text-[10px] font-medium cursor-pointer"
                          style={{
                            backgroundColor: active ? 'var(--mm-accent)' : 'var(--mm-surface-muted)',
                            color: active ? 'var(--mm-accent-ink)' : 'var(--mm-ink-muted)',
                          }}
                        >
                          <Icon className="w-4 h-4" />
                          <span className="truncate">{m.label}</span>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'weekly', label: 'Weekly Planner', icon: CalendarRange },
                      { id: 'calendar', label: 'Calendar', icon: Calendar },
                      { id: 'meals', label: 'Meals & Groceries', icon: Utensils },
                      { id: 'budget', label: 'Mindful Budget', icon: Wallet },
                      { id: 'dump', label: 'Mind & Dump', icon: Inbox },
                      { id: 'reminders', label: 'Reminders', icon: Bell },
                      { id: 'settings', label: 'Themes & App', icon: Settings },
                    ] as const
                  ).map((item) => {
                    const Icon = item.icon;
                    return (
                      <motion.button
                        key={item.id}
                        type="button"
                        whileTap={{ scale: 0.95 }}
                        onClick={() => handleNavigate(item.id)}
                        className="p-3.5 rounded-[20px] flex items-center gap-2.5 text-left text-sm font-medium mm-muted cursor-pointer"
                        style={{ color: 'var(--mm-ink)' }}
                      >
                        <Icon className="w-4 h-4 shrink-0" style={{ color: 'var(--mm-accent)' }} />
                        <span className="truncate">{item.label}</span>
                      </motion.button>
                    );
                  })}
                </div>

                <div className="flex flex-col items-center gap-2 pt-1">
                  <PWAInstallButton variant="primary" label="Download / Install App" />
                  <p className="text-[11px]" style={{ color: 'var(--mm-ink-subtle)' }}>
                    Made by Manomaya
                  </p>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Subtle Offline Notice */}
        {!isOnline && (
          <div
            className="fixed bottom-24 md:bottom-6 left-4 z-40 px-4 py-2 rounded-full text-xs font-medium mm-glass-dock md:hidden"
            style={{ color: 'var(--mm-warning)' }}
          >
            Offline · all changes saved locally.
          </div>
        )}

        {/* Spring-Bouncing Liquid Glass Toast */}
        <AnimatePresence>
          {toast && (
            <motion.div
              role="status"
              initial={{ opacity: 0, y: -24, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -16, scale: 0.92 }}
              transition={LIQUID_SPRING}
              className="fixed top-20 left-1/2 -translate-x-1/2 z-50 max-w-sm w-[calc(100%-2rem)] mm-surface-modal rounded-full px-5 py-3 text-sm text-center"
              style={{ color: 'var(--mm-ink)' }}
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Universal Quick Capture Modal */}
        <QuickCaptureModal
          open={captureOpen}
          onClose={() => setCaptureOpen(false)}
          store={store}
          onCaptured={showToast}
        />

        {/* Gentle Cross-Device Install Prompt Banner */}
        <InstallPromptBanner />

        {/* Automatic Free Updates Prompt */}
        <UpdatePrompt />
      </div>
    </MotionConfig>
  );
}
