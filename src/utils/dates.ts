export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function todayKey(): string {
  return toDateKey(new Date());
}

export function addDays(key: string, days: number): string {
  const d = parseDateKey(key);
  d.setDate(d.getDate() + days);
  return toDateKey(d);
}

export function getStartOfWeek(key: string): string {
  const d = parseDateKey(key);
  const day = d.getDay(); // 0 Sun..6 Sat
  const diff = day === 0 ? -6 : 1 - day; // Monday start
  d.setDate(d.getDate() + diff);
  return toDateKey(d);
}

export function getWeekDates(anchorKey: string): string[] {
  const start = getStartOfWeek(anchorKey);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function getMonthKey(key: string): string {
  return key.slice(0, 7); // YYYY-MM
}

export function getMonthMatrix(year: number, monthIndex: number): { dateKey: string; inMonth: boolean }[] {
  const first = new Date(year, monthIndex, 1);
  const startDay = first.getDay(); // 0 Sun..6 Sat
  const offset = startDay === 0 ? 6 : startDay - 1; // Monday start
  const cells: { dateKey: string; inMonth: boolean }[] = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(year, monthIndex, 1 - offset + i);
    cells.push({
      dateKey: toDateKey(d),
      inMonth: d.getMonth() === monthIndex,
    });
  }
  return cells;
}

export function formatLongDate(key: string): string {
  return parseDateKey(key).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

export function formatShortDate(key: string): string {
  return parseDateKey(key).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export function formatMonthYear(year: number, monthIndex: number): string {
  return new Date(year, monthIndex, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });
}

export function formatWeekdayShort(key: string): string {
  return parseDateKey(key).toLocaleDateString(undefined, { weekday: 'short' });
}

export function formatDayNumber(key: string): string {
  return String(parseDateKey(key).getDate());
}

export function formatHour(hour: number): string {
  const whole = Math.floor(hour);
  const mins = Math.round((hour - whole) * 60);
  const period = whole >= 12 ? 'PM' : 'AM';
  const h12 = whole % 12 === 0 ? 12 : whole % 12;
  return mins === 0 ? `${h12}:00 ${period}` : `${h12}:${String(mins).padStart(2, '0')} ${period}`;
}

export function formatCurrency(amount: number, symbol: string): string {
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString(undefined, {
    minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return amount < 0 ? `-${symbol}${formatted}` : `${symbol}${formatted}`;
}

export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  if (h < 21) return 'Good evening';
  return 'Quiet evening';
}

export function isWithinQuietHours(quietStart: string, quietEnd: string): boolean {
  const now = new Date();
  const mins = now.getHours() * 60 + now.getMinutes();
  const [sh, sm] = quietStart.split(':').map(Number);
  const [eh, em] = quietEnd.split(':').map(Number);
  const s = (sh || 0) * 60 + (sm || 0);
  const e = (eh || 0) * 60 + (em || 0);
  if (s <= e) return mins >= s && mins <= e;
  return mins >= s || mins <= e;
}

export function getWakingDayProgress(wakeHour: number, sleepHour: number): {
  percentElapsed: number;
  hoursLeft: number;
  minutesLeft: number;
  state: 'before' | 'during' | 'after';
} {
  const now = new Date();
  const currentMin = now.getHours() * 60 + now.getMinutes();
  const wakeMin = wakeHour * 60;
  const sleepMin = sleepHour * 60;
  const total = Math.max(60, sleepMin - wakeMin);

  if (currentMin < wakeMin) {
    return { percentElapsed: 0, hoursLeft: Math.floor(total / 60), minutesLeft: total % 60, state: 'before' };
  }
  if (currentMin >= sleepMin) {
    return { percentElapsed: 100, hoursLeft: 0, minutesLeft: 0, state: 'after' };
  }
  const elapsed = currentMin - wakeMin;
  const left = sleepMin - currentMin;
  return {
    percentElapsed: Math.min(100, Math.max(0, Math.round((elapsed / total) * 100))),
    hoursLeft: Math.floor(left / 60),
    minutesLeft: left % 60,
    state: 'during',
  };
}

export function getStreakCount(completions: string[], upToKey = todayKey()): number {
  const set = new Set(completions);
  let count = 0;
  let cursor = upToKey;
  if (!set.has(cursor)) {
    cursor = addDays(cursor, -1);
  }
  while (set.has(cursor)) {
    count++;
    cursor = addDays(cursor, -1);
  }
  return count;
}

export function getWeeklyCount(completions: string[], anchorKey = todayKey()): number {
  const week = new Set(getWeekDates(anchorKey));
  return completions.filter((d) => week.has(d)).length;
}
