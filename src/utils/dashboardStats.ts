import type { Priority, Task } from '@/services/taskService';
import { dayKey, startOfDay, WEEKDAYS } from '@/utils/calendar';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export type StatusCounts = {
  done: number;
  pending: number; // upcoming: not done and not overdue
  overdue: number;
  total: number;
  percent: number; // % done
};

export function statusCounts(tasks: Task[], now: number): StatusCounts {
  let done = 0;
  let overdue = 0;
  let pending = 0;
  for (const t of tasks) {
    if (t.done) done++;
    else if (t.dueAt != null && t.dueAt < now) overdue++;
    else pending++;
  }
  const total = tasks.length;
  return { done, pending, overdue, total, percent: total === 0 ? 0 : Math.round((done / total) * 100) };
}

export type ChartMode = 'due' | 'added';

export type DayBar = {
  key: string;
  name: string; // "Fri"
  label: string; // "F"
  date: number; // day of month
  done: number;
  pending: number;
  total: number;
  isToday: boolean;
};

// 'due'   = the next 7 days (today first), counted by due date
// 'added' = the last 7 days (today last), counted by the date the task was created
export function weekBars(tasks: Task[], now: number, mode: ChartMode): DayBar[] {
  const today = new Date(startOfDay(now));
  const todayKey = dayKey(today.getTime());

  const counts = new Map<string, { done: number; pending: number }>();
  for (const t of tasks) {
    const ts = mode === 'due' ? t.dueAt : t.createdAt;
    if (!ts) continue;
    const key = dayKey(ts);
    const entry = counts.get(key) ?? { done: 0, pending: 0 };
    if (t.done) entry.done++;
    else entry.pending++;
    counts.set(key, entry);
  }

  const bars: DayBar[] = [];
  for (let i = 0; i < 7; i++) {
    const offset = mode === 'due' ? i : i - 6;
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
    const key = dayKey(d.getTime());
    const entry = counts.get(key) ?? { done: 0, pending: 0 };
    bars.push({
      key,
      name: DAY_NAMES[d.getDay()],
      label: WEEKDAYS[d.getDay()],
      date: d.getDate(),
      done: entry.done,
      pending: entry.pending,
      total: entry.done + entry.pending,
      isToday: key === todayKey,
    });
  }
  return bars;
}

// Pending tasks (including overdue) by priority
export function priorityCounts(tasks: Task[]): Record<Priority, number> {
  const result: Record<Priority, number> = { high: 0, medium: 0, low: 0 };
  for (const t of tasks) {
    if (!t.done) result[t.priority]++;
  }
  return result;
}