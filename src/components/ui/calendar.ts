/**
 * Date maths for the calendar picker. Dates are plain `YYYY-MM-DD` strings, the same format
 * the task rules use, so no time zone can shift a day. Everything here works in UTC only to
 * get correct calendar arithmetic (month lengths, leap years, weekdays); no "now" is read.
 */

export interface DateParts {
  year: number;
  /** 1 to 12. */
  month: number;
  day: number;
}

const KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseDateKey(key: string): DateParts | null {
  const match = KEY_PATTERN.exec(key);
  if (!match) return null;
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const real =
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return real ? { year, month, day } : null;
}

export function toKey({ year, month, day }: DateParts): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function fromUtc(date: Date): string {
  return toKey({
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
  });
}

function toUtc(key: string): Date {
  const parts = parseDateKey(key);
  if (!parts) throw new Error(`Not a date: ${key}`);
  return new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function addDays(key: string, days: number): string {
  const date = toUtc(key);
  date.setUTCDate(date.getUTCDate() + days);
  return fromUtc(date);
}

/** Moves by whole months and keeps the day when it exists, else the last day (31 Jan, +1 month: 28 Feb). */
export function addMonths(key: string, months: number): string {
  const { year, month, day } = parseDateKeyOrThrow(key);
  const index = year * 12 + (month - 1) + months;
  const nextYear = Math.floor(index / 12);
  const nextMonth = (index % 12) + 1;
  return toKey({
    year: nextYear,
    month: nextMonth,
    day: Math.min(day, daysInMonth(nextYear, nextMonth)),
  });
}

function parseDateKeyOrThrow(key: string): DateParts {
  const parts = parseDateKey(key);
  if (!parts) throw new Error(`Not a date: ${key}`);
  return parts;
}

/** 0 for Sunday to 6 for Saturday. */
export function weekday(key: string): number {
  return toUtc(key).getUTCDay();
}

export interface CalendarDay {
  key: string;
  day: number;
  /** False for the greyed days of the neighbouring months that fill out the first and last week. */
  inMonth: boolean;
}

/** The weeks shown for a month, Sunday first, always six rows so the popup never changes height. */
export function monthGrid(year: number, month: number): CalendarDay[][] {
  const first = toKey({ year, month, day: 1 });
  const start = addDays(first, -weekday(first));
  const weeks: CalendarDay[][] = [];
  for (let week = 0; week < 6; week++) {
    weeks.push(
      Array.from({ length: 7 }, (_, index) => {
        const key = addDays(start, week * 7 + index);
        const parts = parseDateKeyOrThrow(key);
        return { key, day: parts.day, inMonth: parts.month === month && parts.year === year };
      }),
    );
  }
  return weeks;
}

export const WEEKDAY_LABELS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const;

const shortFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});
const longFormat = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});
const monthFormat = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

/** "Dec 11, 2026", shown in the field. */
export function formatShort(key: string): string {
  return shortFormat.format(toUtc(key));
}

/** "Friday, December 11, 2026", read out by screen readers for each day. */
export function formatLong(key: string): string {
  return longFormat.format(toUtc(key));
}

/** "December 2026", the calendar's heading. */
export function formatMonth(key: string): string {
  return monthFormat.format(toUtc(key));
}

/** Today's date in the user's own time zone. Only call this in the browser, from an event or effect. */
export function todayKey(): string {
  const now = new Date();
  return toKey({ year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() });
}
