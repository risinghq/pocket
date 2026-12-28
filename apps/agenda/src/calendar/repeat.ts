import { occurrenceAt } from '@rising/dates';
import { addDays, dayOf, daysBetween, weekOf, type Day } from './dates';
import type { Every, Repeat, Weekday } from './model';

/** A repeat with nothing set but its pace. */
export function repeating(every: Every, change: Partial<Repeat> = {}): Repeat {
  return { every, interval: 1, weekdays: [], count: null, until: null, ...change };
}

export function weekdayOf(day: Day): Weekday {
  return new Date(day).getDay();
}

// A rule counts its weeks from Monday whatever the person's setting, as iCalendar
// does. With the setting, a change of it would move every second week.
const ruleWeekStart = 1;

function daysAfterMonday(weekday: Weekday): number {
  return (weekday + 6) % 7;
}

export function inWeekOrder(weekdays: Iterable<Weekday>): Weekday[] {
  return [...new Set(weekdays)].sort((a, b) => daysAfterMonday(a) - daysAfterMonday(b));
}

/** Every weekday a weekly repeat falls on, the one of its first day among them. */
export function weekdaysOf({ weekdays }: Repeat, first: Day): Weekday[] {
  return inWeekOrder([weekdayOf(first), ...weekdays]);
}

/** The day occurrence `index` falls on, in a repeat whose first day is `first`. */
export function dayAt(repeat: Repeat, first: Day, index: number): Day {
  const { every, interval } = repeat;
  if (repeat.weekdays.length === 0) return dayOf(occurrenceAt(first, every, index * interval));

  const weekdays = weekdaysOf(repeat, first);
  const position = weekdays.indexOf(weekdayOf(first)) + index;
  const weeks = Math.floor(position / weekdays.length) * interval;
  const weekday = weekdays[position % weekdays.length] ?? weekdayOf(first);

  return addDays(weekOf(first, ruleWeekStart), weeks * 7 + daysAfterMonday(weekday));
}

/** The repeat as it is stored: weekdays only when there are several, and no end before its first day. */
export function settledRepeat(repeat: Repeat, first: Day): Repeat {
  const weekdays = repeat.every === 'week' ? weekdaysOf(repeat, first) : [];

  return {
    ...repeat,
    weekdays: weekdays.length > 1 ? weekdays : [],
    until: repeat.until === null ? null : Math.max(repeat.until, first),
  };
}

/**
 * The repeat once the occurrence on `from` moves to `to`: its weekday moves
 * along, unless the repeat already falls on the new one.
 */
export function movedRepeat(repeat: Repeat, from: Day, to: Day): Repeat {
  if (repeat.weekdays.length === 0 || repeat.weekdays.includes(weekdayOf(to))) return repeat;

  const others = repeat.weekdays.filter((weekday) => weekday !== weekdayOf(from));
  return { ...repeat, weekdays: inWeekOrder([...others, weekdayOf(to)]) };
}

export function hasRhythmOf(a: Repeat | null, b: Repeat | null): boolean {
  return (
    a?.every === b?.every &&
    a?.interval === b?.interval &&
    a?.weekdays.join() === b?.weekdays.join()
  );
}

export function weeksBetween(from: Day, to: Day): number {
  return daysBetween(weekOf(from, ruleWeekStart), weekOf(to, ruleWeekStart)) / 7;
}

/**
 * The first day from `from` on that is one of `weekdays`. When that week has
 * none left, it is in the next week the interval does not pass over.
 */
export function firstOn(weekdays: readonly Weekday[], from: Day, interval = 1): Day {
  const ahead = inWeekOrder(weekdays);
  const [first = weekdayOf(from)] = ahead;
  const left = ahead.find((each) => daysAfterMonday(each) >= daysAfterMonday(weekdayOf(from)));

  const week = addDays(weekOf(from, ruleWeekStart), left === undefined ? 7 * interval : 0);
  return addDays(week, daysAfterMonday(left ?? first));
}
