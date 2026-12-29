import type { WeekStart } from '@rising/dates';

export const minute = 60_000;
export const hour = 60 * minute;

/** A day is the epoch milliseconds of its first moment: midnight, or 1:00 where the clock skips it. */
export type Day = number;

export function dayOf(at: number): Day {
  return new Date(at).setHours(0, 0, 0, 0);
}

/** Counts calendar days, so a day of 23 or 25 hours is still one day. */
export function addDays(day: Day, days: number): Day {
  const date = new Date(day);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days).getTime();
}

export function daysBetween(from: Day, to: Day): number {
  return Math.round((toUtcDay(to) - toUtcDay(from)) / (24 * hour));
}

export function monthOf(at: number): Day {
  const date = new Date(at);
  return new Date(date.getFullYear(), date.getMonth(), 1).getTime();
}

export function addMonths(month: Day, months: number): Day {
  const date = new Date(month);
  return new Date(date.getFullYear(), date.getMonth() + months, 1).getTime();
}

/** The same day of another month, or the last day of a shorter one. */
export function dayInMonth(day: Day, month: Day): Day {
  const { year, index } = monthFields(month);
  const lastDate = new Date(year, index + 1, 0).getDate();

  return new Date(year, index, Math.min(new Date(day).getDate(), lastDate)).getTime();
}

export function weekOf(at: number, weekStart: WeekStart): Day {
  const day = dayOf(at);

  return addDays(day, -((new Date(day).getDay() - weekStart + 7) % 7));
}

export function daysFrom(first: Day, count: number): Day[] {
  return Array.from({ length: count }, (_, index) => addDays(first, index));
}

export function isWeekend(day: Day): boolean {
  const weekday = new Date(day).getDay();
  return weekday === 0 || weekday === 6;
}

/** The whole weeks that cover a month, so its first and last rows hold days of its neighbors. */
export function weeksOf(month: Day, weekStart: WeekStart): Day[][] {
  const end = addMonths(month, 1);
  const weeks: Day[][] = [];

  for (let first = weekOf(month, weekStart); first < end; first = addDays(first, 7)) {
    weeks.push(daysFrom(first, 7));
  }

  return weeks;
}

/** The moment `minutes` after midnight on a day's clock, whatever the clock changed that day. */
export function atMinute(day: Day, minutes: number): number {
  return new Date(day).setHours(0, minutes, 0, 0);
}

/** Minutes shown on the clock since midnight. */
export function minuteOfDay(at: number): number {
  const date = new Date(at);
  return date.getHours() * 60 + date.getMinutes();
}

/** A calendar date without a time zone: the UTC midnight of the local date. */
export function toUtcDay(day: Day): number {
  const date = new Date(day);
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
}

export function fromUtcDay(utcDay: number): Day {
  const date = new Date(utcDay);
  return new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()).getTime();
}

export function monthFields(at: number): { year: number; index: number } {
  const date = new Date(at);
  return { year: date.getFullYear(), index: date.getMonth() };
}
