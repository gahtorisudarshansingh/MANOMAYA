import { useCallback, useEffect, useState } from 'react';
import { APP_VERSION, createSeedState } from '../data/seedData';
import type {
  AdhdTaxItem,
  BrainDumpItem,
  CalendarEvent,
  CountdownItem,
  DailyCheckIn,
  DebtItem,
  DopamineItem,
  GentleReminder,
  GratitudeEntry,
  GroceryItem,
  Habit,
  HomeCardVisibility,
  ImpulseItem,
  MealEntry,
  MedDose,
  PlannerMode,
  PlannerState,
  PlannerTask,
  ProjectItem,
  Routine,
  SafeFood,
  SavingsGoal,
  SubscriptionItem,
  ThemeId,
  Transaction,
  TriggerLog,
  UserPreferences,
} from '../types/planner';
import { addDays, createId, todayKey } from '../utils/dates';

const STORAGE_KEY = 'manomaya_planner_v2';

function hydrateState(): PlannerState {
  const seed = createSeedState();
  if (typeof window === 'undefined') return seed;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return seed;
    const parsed = JSON.parse(raw) as Partial<PlannerState>;
    return {
      ...seed,
      ...parsed,
      version: APP_VERSION,
      preferences: {
        ...seed.preferences,
        ...(parsed.preferences ?? {}),
        categoryLimits: {
          ...seed.preferences.categoryLimits,
          ...(parsed.preferences?.categoryLimits ?? {}),
        },
        nudges: {
          ...seed.preferences.nudges,
          ...(parsed.preferences?.nudges ?? {}),
        },
        homeCards: {
          ...seed.preferences.homeCards,
          ...(parsed.preferences?.homeCards ?? {}),
        },
      },
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : seed.tasks,
      events: Array.isArray(parsed.events) ? parsed.events : seed.events,
      habits: Array.isArray(parsed.habits) ? parsed.habits : seed.habits,
      checkIns: parsed.checkIns && typeof parsed.checkIns === 'object' ? parsed.checkIns : seed.checkIns,
      meals: Array.isArray(parsed.meals) ? parsed.meals : seed.meals,
      safeFoods: Array.isArray(parsed.safeFoods) ? parsed.safeFoods : seed.safeFoods,
      groceries: Array.isArray(parsed.groceries) ? parsed.groceries : seed.groceries,
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : seed.transactions,
      impulseList: Array.isArray(parsed.impulseList) ? parsed.impulseList : seed.impulseList,
      savingsGoals: Array.isArray(parsed.savingsGoals) ? parsed.savingsGoals : seed.savingsGoals,
      brainDump: Array.isArray(parsed.brainDump) ? parsed.brainDump : seed.brainDump,
      dopamineMenu: Array.isArray(parsed.dopamineMenu) ? parsed.dopamineMenu : seed.dopamineMenu,
      reminders: Array.isArray(parsed.reminders) ? parsed.reminders : seed.reminders,
      weeklyIntentions:
        parsed.weeklyIntentions && typeof parsed.weeklyIntentions === 'object'
          ? parsed.weeklyIntentions
          : seed.weeklyIntentions,
      medDoses: Array.isArray(parsed.medDoses) ? parsed.medDoses : seed.medDoses,
      routines: Array.isArray(parsed.routines) ? parsed.routines : seed.routines,
      projects: Array.isArray(parsed.projects) ? parsed.projects : seed.projects,
      countdowns: Array.isArray(parsed.countdowns) ? parsed.countdowns : seed.countdowns,
      gratitude: Array.isArray(parsed.gratitude) ? parsed.gratitude : seed.gratitude,
      triggers: Array.isArray(parsed.triggers) ? parsed.triggers : seed.triggers,
      subscriptions: Array.isArray(parsed.subscriptions) ? parsed.subscriptions : seed.subscriptions,
      debts: Array.isArray(parsed.debts) ? parsed.debts : seed.debts,
      adhdTax: Array.isArray(parsed.adhdTax) ? parsed.adhdTax : seed.adhdTax,
    };
  } catch {
    return seed;
  }
}

export function usePlannerStore() {
  const [state, setState] = useState<PlannerState>(hydrateState);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  const update = useCallback((fn: (prev: PlannerState) => PlannerState) => {
    setState((prev) => ({
      ...fn(prev),
      version: APP_VERSION,
      lastUpdated: new Date().toISOString(),
    }));
  }, []);

  // Preferences & Modes
  const setTheme = useCallback(
    (theme: ThemeId) => {
      update((prev) => ({
        ...prev,
        preferences: {
          ...prev.preferences,
          theme,
          previousTheme: theme === 'foggy' ? prev.preferences.previousTheme : theme,
        },
      }));
    },
    [update]
  );

  const setMode = useCallback(
    (mode: PlannerMode) => {
      update((prev) => {
        const enteringFoggy = mode === 'foggy' && prev.preferences.mode !== 'foggy';
        const leavingFoggy = mode !== 'foggy' && prev.preferences.mode === 'foggy';
        let nextTheme = prev.preferences.theme;
        let nextPrev = prev.preferences.previousTheme;

        if (enteringFoggy) {
          nextPrev = prev.preferences.theme === 'foggy' ? prev.preferences.previousTheme : prev.preferences.theme;
          nextTheme = 'foggy';
        } else if (leavingFoggy) {
          nextTheme = prev.preferences.previousTheme || 'alabaster';
        }

        return {
          ...prev,
          preferences: {
            ...prev.preferences,
            mode,
            theme: nextTheme,
            previousTheme: nextPrev,
          },
        };
      });
    },
    [update]
  );

  const updatePreferences = useCallback(
    (patch: Partial<UserPreferences>) => {
      update((prev) => ({
        ...prev,
        preferences: {
          ...prev.preferences,
          ...patch,
        },
      }));
    },
    [update]
  );

  const updateNudges = useCallback(
    (patch: Partial<UserPreferences['nudges']>) => {
      update((prev) => ({
        ...prev,
        preferences: {
          ...prev.preferences,
          nudges: { ...prev.preferences.nudges, ...patch },
        },
      }));
    },
    [update]
  );

  // Tasks
  const addTask = useCallback(
    (task: Omit<PlannerTask, 'id'>) => {
      const id = createId('task');
      update((prev) => ({
        ...prev,
        tasks: [{ ...task, id }, ...prev.tasks],
      }));
      return id;
    },
    [update]
  );

  const toggleTask = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)),
      }));
    },
    [update]
  );

  const updateTask = useCallback(
    (id: string, patch: Partial<PlannerTask>) => {
      update((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
      }));
    },
    [update]
  );

  const deleteTask = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== id),
      }));
    },
    [update]
  );

  const rolloverTasks = useCallback(
    (fromDate: string) => {
      const nextDate = addDays(fromDate, 1);
      update((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.date === fromDate && !t.completed ? { ...t, date: nextDate } : t
        ),
      }));
    },
    [update]
  );

  // Calendar events
  const addEvent = useCallback(
    (ev: Omit<CalendarEvent, 'id'>) => {
      update((prev) => ({
        ...prev,
        events: [...prev.events, { ...ev, id: createId('ev') }],
      }));
    },
    [update]
  );

  const deleteEvent = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        events: prev.events.filter((e) => e.id !== id),
      }));
    },
    [update]
  );

  // Habits
  const addHabit = useCallback(
    (habit: Omit<Habit, 'id' | 'completions'>) => {
      update((prev) => ({
        ...prev,
        habits: [...prev.habits, { ...habit, id: createId('hab'), completions: [] }],
      }));
    },
    [update]
  );

  const toggleHabitDay = useCallback(
    (id: string, dateKey: string) => {
      update((prev) => ({
        ...prev,
        habits: prev.habits.map((h) => {
          if (h.id !== id) return h;
          const has = h.completions.includes(dateKey);
          return {
            ...h,
            completions: has
              ? h.completions.filter((d) => d !== dateKey)
              : [...h.completions, dateKey],
          };
        }),
      }));
    },
    [update]
  );

  const deleteHabit = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        habits: prev.habits.filter((h) => h.id !== id),
      }));
    },
    [update]
  );

  // Daily check-in
  const getCheckIn = useCallback(
    (dateKey: string): DailyCheckIn => {
      return (
        state.checkIns[dateKey] ?? {
          date: dateKey,
          energy: 'steady',
          mood: 'grounded',
          waterGlasses: 0,
          waterGoal: 8,
          medsTaken: false,
          note: '',
        }
      );
    },
    [state.checkIns]
  );

  const updateCheckIn = useCallback(
    (dateKey: string, patch: Partial<DailyCheckIn>) => {
      update((prev) => {
        const existing = prev.checkIns[dateKey] ?? {
          date: dateKey,
          energy: 'steady' as const,
          mood: 'grounded' as const,
          waterGlasses: 0,
          waterGoal: 8,
          medsTaken: false,
          note: '',
        };
        return {
          ...prev,
          checkIns: {
            ...prev.checkIns,
            [dateKey]: { ...existing, ...patch },
          },
        };
      });
    },
    [update]
  );

  // Meals & Groceries
  const addMeal = useCallback(
    (meal: Omit<MealEntry, 'id'>) => {
      update((prev) => ({
        ...prev,
        meals: [...prev.meals, { ...meal, id: createId('meal') }],
      }));
    },
    [update]
  );

  const deleteMeal = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        meals: prev.meals.filter((m) => m.id !== id),
      }));
    },
    [update]
  );

  const addSafeFood = useCallback(
    (food: Omit<SafeFood, 'id'>) => {
      update((prev) => ({
        ...prev,
        safeFoods: [...prev.safeFoods, { ...food, id: createId('sf') }],
      }));
    },
    [update]
  );

  const deleteSafeFood = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        safeFoods: prev.safeFoods.filter((f) => f.id !== id),
      }));
    },
    [update]
  );

  const addGrocery = useCallback(
    (item: Omit<GroceryItem, 'id' | 'checked'>) => {
      update((prev) => {
        const exists = prev.groceries.some(
          (g) => g.name.toLowerCase() === item.name.toLowerCase()
        );
        if (exists) return prev;
        return {
          ...prev,
          groceries: [{ ...item, id: createId('gr'), checked: false }, ...prev.groceries],
        };
      });
    },
    [update]
  );

  const toggleGrocery = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        groceries: prev.groceries.map((g) => (g.id === id ? { ...g, checked: !g.checked } : g)),
      }));
    },
    [update]
  );

  const deleteGrocery = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        groceries: prev.groceries.filter((g) => g.id !== id),
      }));
    },
    [update]
  );

  const clearCheckedGroceries = useCallback(() => {
    update((prev) => ({
      ...prev,
      groceries: prev.groceries.filter((g) => !g.checked),
    }));
  }, [update]);

  // Budget
  const addTransaction = useCallback(
    (tx: Omit<Transaction, 'id'>) => {
      update((prev) => ({
        ...prev,
        transactions: [{ ...tx, id: createId('tx') }, ...prev.transactions],
      }));
    },
    [update]
  );

  const deleteTransaction = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        transactions: prev.transactions.filter((t) => t.id !== id),
      }));
    },
    [update]
  );

  const addImpulse = useCallback(
    (item: Omit<ImpulseItem, 'id' | 'addedAt' | 'status'>) => {
      update((prev) => ({
        ...prev,
        impulseList: [
          { ...item, id: createId('imp'), addedAt: new Date().toISOString(), status: 'waiting' },
          ...prev.impulseList,
        ],
      }));
    },
    [update]
  );

  const resolveImpulse = useCallback(
    (id: string, status: 'bought' | 'released') => {
      update((prev) => {
        const target = prev.impulseList.find((i) => i.id === id);
        const nextList = prev.impulseList.map((i) => (i.id === id ? { ...i, status } : i));
        const nextTx =
          status === 'bought' && target
            ? [
                {
                  id: createId('tx'),
                  title: target.title,
                  amount: target.price,
                  type: 'expense' as const,
                  category: 'Joy & Fun' as const,
                  date: todayKey(),
                  note: 'Approved after pause timer',
                },
                ...prev.transactions,
              ]
            : prev.transactions;
        return { ...prev, impulseList: nextList, transactions: nextTx };
      });
    },
    [update]
  );

  const deleteImpulse = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        impulseList: prev.impulseList.filter((i) => i.id !== id),
      }));
    },
    [update]
  );

  const addSavingsGoal = useCallback(
    (goal: Omit<SavingsGoal, 'id'>) => {
      update((prev) => ({
        ...prev,
        savingsGoals: [...prev.savingsGoals, { ...goal, id: createId('sg') }],
      }));
    },
    [update]
  );

  const contributeSavings = useCallback(
    (id: string, amount: number) => {
      update((prev) => ({
        ...prev,
        savingsGoals: prev.savingsGoals.map((g) =>
          g.id === id ? { ...g, saved: Math.max(0, g.saved + amount) } : g
        ),
      }));
    },
    [update]
  );

  const deleteSavingsGoal = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        savingsGoals: prev.savingsGoals.filter((g) => g.id !== id),
      }));
    },
    [update]
  );

  // Brain dump & Dopamine menu
  const addDumpItem = useCallback(
    (item: Omit<BrainDumpItem, 'id' | 'createdAt' | 'pinned' | 'archived'>) => {
      update((prev) => ({
        ...prev,
        brainDump: [
          {
            ...item,
            id: createId('bd'),
            createdAt: new Date().toISOString(),
            pinned: false,
            archived: false,
          },
          ...prev.brainDump,
        ],
      }));
    },
    [update]
  );

  const updateDumpItem = useCallback(
    (id: string, patch: Partial<BrainDumpItem>) => {
      update((prev) => ({
        ...prev,
        brainDump: prev.brainDump.map((b) => (b.id === id ? { ...b, ...patch } : b)),
      }));
    },
    [update]
  );

  const deleteDumpItem = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        brainDump: prev.brainDump.filter((b) => b.id !== id),
      }));
    },
    [update]
  );

  const convertDumpToTask = useCallback(
    (id: string, targetDate = todayKey()) => {
      update((prev) => {
        const item = prev.brainDump.find((b) => b.id === id);
        if (!item) return prev;
        const newTask: PlannerTask = {
          id: createId('task'),
          title: item.text.length > 90 ? `${item.text.slice(0, 87)}...` : item.text,
          date: targetDate,
          durationMin: 25,
          completed: false,
          priority: 'normal',
          area: 'Personal',
          energy: 'steady',
          notes: item.text.length > 90 ? item.text : undefined,
        };
        return {
          ...prev,
          tasks: [newTask, ...prev.tasks],
          brainDump: prev.brainDump.map((b) => (b.id === id ? { ...b, archived: true } : b)),
        };
      });
    },
    [update]
  );

  const addDopamineItem = useCallback(
    (item: Omit<DopamineItem, 'id'>) => {
      update((prev) => ({
        ...prev,
        dopamineMenu: [...prev.dopamineMenu, { ...item, id: createId('dp') }],
      }));
    },
    [update]
  );

  const deleteDopamineItem = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        dopamineMenu: prev.dopamineMenu.filter((d) => d.id !== id),
      }));
    },
    [update]
  );

  // Reminders
  const addReminder = useCallback(
    (rem: Omit<GentleReminder, 'id'>) => {
      update((prev) => ({
        ...prev,
        reminders: [...prev.reminders, { ...rem, id: createId('rm') }],
      }));
    },
    [update]
  );

  const toggleReminder = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        reminders: prev.reminders.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)),
      }));
    },
    [update]
  );

  const deleteReminder = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        reminders: prev.reminders.filter((r) => r.id !== id),
      }));
    },
    [update]
  );

  // Weekly intentions
  const setWeeklyIntentions = useCallback(
    (weekKey: string, items: string[]) => {
      update((prev) => ({
        ...prev,
        weeklyIntentions: {
          ...prev.weeklyIntentions,
          [weekKey]: items,
        },
      }));
    },
    [update]
  );

  // Home card visibility
  const toggleHomeCard = useCallback(
    (key: keyof HomeCardVisibility) => {
      update((prev) => ({
        ...prev,
        preferences: {
          ...prev.preferences,
          homeCards: {
            ...prev.preferences.homeCards,
            [key]: !prev.preferences.homeCards[key],
          },
        },
      }));
    },
    [update]
  );

  // Med doses
  const addMedDose = useCallback(
    (med: Omit<MedDose, 'id' | 'takenDates'>) => {
      update((prev) => ({
        ...prev,
        medDoses: [...prev.medDoses, { ...med, id: createId('med'), takenDates: [] }],
      }));
    },
    [update]
  );

  const toggleMedDose = useCallback(
    (id: string, dateKey: string) => {
      update((prev) => ({
        ...prev,
        medDoses: prev.medDoses.map((m) => {
          if (m.id !== id) return m;
          const has = m.takenDates.includes(dateKey);
          return {
            ...m,
            takenDates: has ? m.takenDates.filter((d) => d !== dateKey) : [...m.takenDates, dateKey],
          };
        }),
      }));
    },
    [update]
  );

  const deleteMedDose = useCallback(
    (id: string) => {
      update((prev) => ({ ...prev, medDoses: prev.medDoses.filter((m) => m.id !== id) }));
    },
    [update]
  );

  // Routines
  const toggleRoutineComplete = useCallback(
    (id: string, dateKey: string) => {
      update((prev) => ({
        ...prev,
        routines: prev.routines.map((r) => {
          if (r.id !== id) return r;
          const has = r.completedDates.includes(dateKey);
          return {
            ...r,
            completedDates: has
              ? r.completedDates.filter((d) => d !== dateKey)
              : [...r.completedDates, dateKey],
          };
        }),
      }));
    },
    [update]
  );

  const addRoutine = useCallback(
    (routine: Omit<Routine, 'id' | 'completedDates'>) => {
      update((prev) => ({
        ...prev,
        routines: [...prev.routines, { ...routine, id: createId('rt'), completedDates: [] }],
      }));
    },
    [update]
  );

  // Projects
  const addProject = useCallback(
    (project: Omit<ProjectItem, 'id'>) => {
      update((prev) => ({
        ...prev,
        projects: [{ ...project, id: createId('pr') }, ...prev.projects],
      }));
    },
    [update]
  );

  const toggleProjectStep = useCallback(
    (projectId: string, stepId: string) => {
      update((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projectId
            ? { ...p, steps: p.steps.map((s) => (s.id === stepId ? { ...s, done: !s.done } : s)) }
            : p
        ),
      }));
    },
    [update]
  );

  const addProjectStep = useCallback(
    (projectId: string, text: string) => {
      update((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === projectId
            ? { ...p, steps: [...p.steps, { id: createId('ps'), text, done: false }] }
            : p
        ),
      }));
    },
    [update]
  );

  const updateProjectNote = useCallback(
    (projectId: string, leftOffNote: string) => {
      update((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => (p.id === projectId ? { ...p, leftOffNote } : p)),
      }));
    },
    [update]
  );

  const deleteProject = useCallback(
    (projectId: string) => {
      update((prev) => ({
        ...prev,
        projects: prev.projects.filter((p) => p.id !== projectId),
      }));
    },
    [update]
  );

  // Countdowns
  const addCountdown = useCallback(
    (item: Omit<CountdownItem, 'id'>) => {
      update((prev) => ({
        ...prev,
        countdowns: [...prev.countdowns, { ...item, id: createId('cd') }],
      }));
    },
    [update]
  );

  const deleteCountdown = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        countdowns: prev.countdowns.filter((c) => c.id !== id),
      }));
    },
    [update]
  );

  // Gratitude
  const addGratitude = useCallback(
    (entry: Omit<GratitudeEntry, 'id'>) => {
      update((prev) => ({
        ...prev,
        gratitude: [{ ...entry, id: createId('gr') }, ...prev.gratitude],
      }));
    },
    [update]
  );

  const deleteGratitude = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        gratitude: prev.gratitude.filter((g) => g.id !== id),
      }));
    },
    [update]
  );

  // Triggers & Coping
  const addTrigger = useCallback(
    (log: Omit<TriggerLog, 'id'>) => {
      update((prev) => ({
        ...prev,
        triggers: [{ ...log, id: createId('trg') }, ...prev.triggers],
      }));
    },
    [update]
  );

  const deleteTrigger = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        triggers: prev.triggers.filter((t) => t.id !== id),
      }));
    },
    [update]
  );

  // Subscriptions
  const addSubscription = useCallback(
    (sub: Omit<SubscriptionItem, 'id'>) => {
      update((prev) => ({
        ...prev,
        subscriptions: [...prev.subscriptions, { ...sub, id: createId('sub') }],
      }));
    },
    [update]
  );

  const updateSubscription = useCallback(
    (id: string, patch: Partial<SubscriptionItem>) => {
      update((prev) => ({
        ...prev,
        subscriptions: prev.subscriptions.map((s) => (s.id === id ? { ...s, ...patch } : s)),
      }));
    },
    [update]
  );

  const deleteSubscription = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        subscriptions: prev.subscriptions.filter((s) => s.id !== id),
      }));
    },
    [update]
  );

  // Debts
  const addDebt = useCallback(
    (debt: Omit<DebtItem, 'id'>) => {
      update((prev) => ({
        ...prev,
        debts: [...prev.debts, { ...debt, id: createId('db') }],
      }));
    },
    [update]
  );

  const deleteDebt = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        debts: prev.debts.filter((d) => d.id !== id),
      }));
    },
    [update]
  );

  // ADHD Tax
  const addAdhdTax = useCallback(
    (item: Omit<AdhdTaxItem, 'id'>) => {
      update((prev) => ({
        ...prev,
        adhdTax: [{ ...item, id: createId('tax') }, ...prev.adhdTax],
      }));
    },
    [update]
  );

  const deleteAdhdTax = useCallback(
    (id: string) => {
      update((prev) => ({
        ...prev,
        adhdTax: prev.adhdTax.filter((t) => t.id !== id),
      }));
    },
    [update]
  );

  // Backup / Restore / Reset
  const exportJson = useCallback(() => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `steady-backup-${todayKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [state]);

  const importJson = useCallback((jsonText: string): boolean => {
    try {
      const parsed = JSON.parse(jsonText) as Partial<PlannerState>;
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.tasks)) {
        return false;
      }
      const seed = createSeedState();
      setState({
        ...seed,
        ...parsed,
        version: APP_VERSION,
        lastUpdated: new Date().toISOString(),
        preferences: {
          ...seed.preferences,
          ...(parsed.preferences ?? {}),
          nudges: { ...seed.preferences.nudges, ...(parsed.preferences?.nudges ?? {}) },
          categoryLimits: {
            ...seed.preferences.categoryLimits,
            ...(parsed.preferences?.categoryLimits ?? {}),
          },
        },
      });
      return true;
    } catch {
      return false;
    }
  }, []);

  const resetToFresh = useCallback(() => {
    const seed = createSeedState();
    setState({
      ...seed,
      tasks: [],
      events: [],
      habits: [],
      checkIns: {},
      meals: [],
      groceries: [],
      transactions: [],
      impulseList: [],
      savingsGoals: [],
      brainDump: [],
      weeklyIntentions: {},
    });
  }, []);

  const restoreSampleData = useCallback(() => {
    setState(createSeedState());
  }, []);

  return {
    state,
    setTheme,
    setMode,
    updatePreferences,
    updateNudges,
    addTask,
    toggleTask,
    updateTask,
    deleteTask,
    rolloverTasks,
    addEvent,
    deleteEvent,
    addHabit,
    toggleHabitDay,
    deleteHabit,
    getCheckIn,
    updateCheckIn,
    addMeal,
    deleteMeal,
    addSafeFood,
    deleteSafeFood,
    addGrocery,
    toggleGrocery,
    deleteGrocery,
    clearCheckedGroceries,
    addTransaction,
    deleteTransaction,
    addImpulse,
    resolveImpulse,
    deleteImpulse,
    addSavingsGoal,
    contributeSavings,
    deleteSavingsGoal,
    addDumpItem,
    updateDumpItem,
    deleteDumpItem,
    convertDumpToTask,
    addDopamineItem,
    deleteDopamineItem,
    addReminder,
    toggleReminder,
    deleteReminder,
    setWeeklyIntentions,
    toggleHomeCard,
    addMedDose,
    toggleMedDose,
    deleteMedDose,
    toggleRoutineComplete,
    addRoutine,
    addProject,
    toggleProjectStep,
    addProjectStep,
    updateProjectNote,
    deleteProject,
    addCountdown,
    deleteCountdown,
    addGratitude,
    deleteGratitude,
    addTrigger,
    deleteTrigger,
    addSubscription,
    updateSubscription,
    deleteSubscription,
    addDebt,
    deleteDebt,
    addAdhdTax,
    deleteAdhdTax,
    exportJson,
    importJson,
    resetToFresh,
    restoreSampleData,
  };
}

export type PlannerStore = ReturnType<typeof usePlannerStore>;
