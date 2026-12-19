// Pure date + tracker helpers for the Daily 5 feature.
// Kept free of Prisma/DB imports so they can be unit-tested without a database.

export const APP_TIMEZONE = "Asia/Dhaka";
export const DAILY_SIZE = 5;
export const TRACKER_WEEKS = 4;

// Bengali digits for UI labels ("৫", "১০").
const bnNumber = new Intl.NumberFormat("bn-BD");
export function formatBnNumber(value: number): string {
  return bnNumber.format(value);
}

// Short weekday labels, Sunday-first (matches Date#getDay()).
export const WEEKDAYS_BN = ["রবি", "সোম", "মঙ্গল", "বুধ", "বৃহ", "শুক্র", "শনি"];

export type DateParts = { year: number; month: number; day: number };

const pad2 = (value: number) => String(value).padStart(2, "0");

// Calendar day of `date` as seen on the wall clock in `timeZone`, as YYYY-MM-DD.
export function dateKeyInTz(
  date: Date = new Date(),
  timeZone: string = APP_TIMEZONE,
): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "0";

  return `${get("year").padStart(4, "0")}-${get("month")}-${get("day")}`;
}

export function parseDateKey(key: string): DateParts {
  const [year, month, day] = key.split("-").map(Number);
  return { year, month, day };
}

export function formatDateKey({ year, month, day }: DateParts): string {
  return `${String(year).padStart(4, "0")}-${pad2(month)}-${pad2(day)}`;
}

// "১৮ ডিসেম্বর, ২০২৬" style date label for the UI.
export function formatDateBn(key: string): string {
  const { year, month, day } = parseDateKey(key);
  return new Intl.DateTimeFormat("bn-BD", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day, 12)));
}

// Add (or subtract) whole calendar days. UTC noon avoids any DST/offset surprises.
export function addDays(key: string, days: number): string {
  const { year, month, day } = parseDateKey(key);
  const date = new Date(Date.UTC(year, month - 1, day + days, 12));
  return formatDateKey({
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  });
}

// 0 = Sunday ... 6 = Saturday
export function weekdayIndex(key: string): number {
  const { year, month, day } = parseDateKey(key);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

export type TrackerCell = {
  key: string;
  day: number;
  weekday: number; // 0 = Sunday ... 6 = Saturday
  isToday: boolean;
  isFuture: boolean;
  completed: boolean;
};

// A `weeks × 7` calendar grid (Sunday-first) for the weeks up to `todayKey`'s week.
// The last row is the current week, so today sits in its real weekday column.
export function buildTrackerCells(
  todayKey: string,
  completedKeys: Iterable<string>,
  weeks: number = TRACKER_WEEKS,
): TrackerCell[] {
  const done = new Set<string>(completedKeys);
  const weekEnd = addDays(todayKey, 6 - weekdayIndex(todayKey));
  const firstKey = addDays(weekEnd, -(weeks * 7 - 1));

  const cells: TrackerCell[] = [];
  for (let i = 0; i < weeks * 7; i++) {
    const key = addDays(firstKey, i);
    cells.push({
      key,
      day: parseDateKey(key).day,
      weekday: i % 7,
      isToday: key === todayKey,
      isFuture: key > todayKey,
      completed: done.has(key),
    });
  }
  return cells;
}

// Consecutive completed days ending today (or yesterday, while today is still open).
export function calcGreenStreak(
  completedKeys: Iterable<string>,
  todayKey: string,
): number {
  const days = new Set<string>(completedKeys);
  let cursor = days.has(todayKey) ? todayKey : addDays(todayKey, -1);
  let streak = 0;

  while (days.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }

  return streak;
}
