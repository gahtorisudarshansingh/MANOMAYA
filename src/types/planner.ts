export type ThemeId = 'alabaster' | 'graphite' | 'sage' | 'dusk' | 'sandstone' | 'foggy';

export type PlannerMode = 'standard' | 'focus' | 'foggy' | 'lowbattery' | 'guard';

export type TextScale = 'sm' | 'md' | 'lg' | 'xl';

export type NavSection =
  | 'today'
  | 'daily'
  | 'weekly'
  | 'calendar'
  | 'habits'
  | 'meals'
  | 'budget'
  | 'dump'
  | 'insights'
  | 'reminders'
  | 'settings';

export type LifeArea = 'Personal' | 'Work' | 'Health' | 'Creative' | 'Home' | 'Rest';
export type EnergyLevel = 'low' | 'steady' | 'high';
export type TaskDuration = 15 | 25 | 30 | 45 | 60 | 90 | 120;

export interface PlannerTask {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startHour?: number; // 6..23 (supports half hours like 9.5)
  durationMin: number;
  completed: boolean;
  priority: 'mit' | 'normal' | 'someday';
  area: LifeArea;
  energy: EnergyLevel;
  notes?: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:MM
  endTime?: string;
  area: LifeArea;
  location?: string;
  notes?: string;
}

export interface Habit {
  id: string;
  name: string;
  area: LifeArea;
  weeklyTarget: number; // 1..7 flexible ADHD target
  cue?: string; // habit stacking cue
  completions: string[]; // YYYY-MM-DD list
}

export interface DailyCheckIn {
  date: string; // YYYY-MM-DD
  energy: EnergyLevel;
  mood: 'grounded' | 'scattered' | 'tender' | 'bright' | 'drained';
  moodScore?: 1 | 2 | 3 | 4 | 5; // 1 Low .. 5 Bright
  energyScore?: 1 | 2 | 3 | 4 | 5; // 1 Empty .. 5 Full
  sleepHours?: number;
  movementMin?: number;
  waterGlasses: number;
  waterGoal: number;
  medsTaken: boolean;
  note: string;
}

export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface MealEntry {
  id: string;
  date: string; // YYYY-MM-DD
  slot: MealSlot;
  title: string;
  effort: 'low' | 'medium' | 'cook';
  ingredients?: string[];
}

export interface SafeFood {
  id: string;
  title: string;
  prepMinutes: number;
  note: string;
  ingredients: string[];
}

export type GroceryAisle = 'Produce' | 'Pantry' | 'Protein' | 'Dairy & Cold' | 'Comfort & Other';

export interface GroceryItem {
  id: string;
  name: string;
  aisle: GroceryAisle;
  checked: boolean;
  qty?: string;
}

export type BudgetCategory =
  | 'Groceries'
  | 'Home & Bills'
  | 'Transport'
  | 'Health'
  | 'Joy & Fun'
  | 'Work & Tools'
  | 'Savings'
  | 'Income';

export interface Transaction {
  id: string;
  title: string;
  amount: number;
  type: 'expense' | 'income';
  category: BudgetCategory;
  date: string; // YYYY-MM-DD
  note?: string;
}

export interface ImpulseItem {
  id: string;
  title: string;
  price: number;
  reason: string;
  addedAt: string; // ISO date string
  cooldownHours: 24 | 48 | 72;
  status: 'waiting' | 'bought' | 'released';
}

export interface SavingsGoal {
  id: string;
  title: string;
  target: number;
  saved: number;
}

export type DumpTag = 'Idea' | 'Task' | 'Worry' | 'Someday' | 'Link';

export interface BrainDumpItem {
  id: string;
  text: string;
  tag: DumpTag;
  createdAt: string; // ISO string
  pinned: boolean;
  archived: boolean;
}

export type DopamineSection = 'starter' | 'main' | 'side' | 'dessert';

export interface DopamineItem {
  id: string;
  title: string;
  section: DopamineSection;
  minutes: number;
  note?: string;
}

export type NudgeTone = 'warm' | 'direct' | 'playful';

export interface GentleReminder {
  id: string;
  title: string;
  time: string; // HH:MM
  repeat: 'daily' | 'weekdays' | 'once';
  date?: string; // YYYY-MM-DD if once
  enabled: boolean;
  category: 'Hydration' | 'Medication' | 'Break' | 'Meal' | 'Routine' | 'Finance';
  message: string;
}

export interface SmartNudgeSettings {
  enabled: boolean;
  tone: NudgeTone;
  hydrateEveryMin: number; // 0 to disable
  stretchEveryMin: number;
  hourlyChime: boolean;
  quietStart: string; // HH:MM
  quietEnd: string; // HH:MM
  wakeHour: number; // e.g. 7
  sleepHour: number; // e.g. 23
  bufferMinutes: number; // 0, 10, 15, 20, 30
  showBufferHint: boolean;
}

export interface MedDose {
  id: string;
  name: string;
  dose: string;
  time: string;
  takenDates: string[]; // YYYY-MM-DD
}

export interface RoutineStep {
  id: string;
  title: string;
  minutes: number;
}

export interface Routine {
  id: string;
  name: string;
  timeOfDay: 'morning' | 'afternoon' | 'evening';
  steps: RoutineStep[];
  completedDates: string[];
}

export interface ProjectStep {
  id: string;
  text: string;
  done: boolean;
}

export interface ProjectItem {
  id: string;
  title: string;
  area: LifeArea;
  leftOffNote: string;
  targetDate?: string;
  steps: ProjectStep[];
}

export interface CountdownItem {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  note?: string;
}

export interface GratitudeEntry {
  id: string;
  text: string;
  date: string; // YYYY-MM-DD
}

export interface TriggerLog {
  id: string;
  trigger: string;
  coping: string;
  helped: boolean;
  date: string;
}

export interface SubscriptionItem {
  id: string;
  name: string;
  amount: number;
  cycle: 'monthly' | 'yearly';
  status: 'active' | 'pause' | 'cancelled';
  usedRecently: boolean;
}

export interface DebtItem {
  id: string;
  name: string;
  balance: number;
  apr: number;
  minPayment: number;
}

export interface AdhdTaxItem {
  id: string;
  title: string;
  amount: number;
  reason: string;
  date: string;
}

export interface HomeCardVisibility {
  nowStrip: boolean;
  moodCheck: boolean;
  meds: boolean;
  routines: boolean;
  topThree: boolean;
  countdowns: boolean;
}

export interface UserPreferences {
  name: string;
  theme: ThemeId;
  previousTheme: ThemeId; // restored when exiting Foggy Day mode
  mode: PlannerMode;
  currency: '$' | '₹' | '€' | '£' | '¥';
  textScale: TextScale;
  readingComfort: boolean;
  reducedMotion: boolean;
  monthlyBudgetCap: number;
  categoryLimits: Record<Exclude<BudgetCategory, 'Income'>, number>;
  homeCards: HomeCardVisibility;
  nudges: SmartNudgeSettings;
}

export interface WeeklyIntentions {
  [weekKey: string]: string[];
}

export interface PlannerState {
  version: string;
  lastUpdated: string;
  preferences: UserPreferences;
  tasks: PlannerTask[];
  events: CalendarEvent[];
  habits: Habit[];
  checkIns: Record<string, DailyCheckIn>;
  meals: MealEntry[];
  safeFoods: SafeFood[];
  groceries: GroceryItem[];
  transactions: Transaction[];
  impulseList: ImpulseItem[];
  savingsGoals: SavingsGoal[];
  brainDump: BrainDumpItem[];
  dopamineMenu: DopamineItem[];
  reminders: GentleReminder[];
  weeklyIntentions: WeeklyIntentions;
  medDoses: MedDose[];
  routines: Routine[];
  projects: ProjectItem[];
  countdowns: CountdownItem[];
  gratitude: GratitudeEntry[];
  triggers: TriggerLog[];
  subscriptions: SubscriptionItem[];
  debts: DebtItem[];
  adhdTax: AdhdTaxItem[];
}

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  subtitle: string;
  dark: boolean;
  swatches: [string, string, string];
}
