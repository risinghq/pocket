import { addDays, minuteOfDay, type Day } from '../calendar/dates';
import type { Span } from '../calendar/drag';

export const hourHeight = 60;

/** An hour in a long stretch where nothing happens. */
export const quietHourHeight = 24;

const hoursInDay = 24;
const minutesInDay = hoursInDay * 60;

/** The fewest empty hours in a row worth drawing small. */
const longQuiet = 3;

/** Where each minute of the day falls on the time grid. */
export type HourScale = {
  height: number;
  yAt: (minute: number) => number;
  minuteAt: (y: number) => number;
};

/** The minutes of a day that something covers. */
export type MinuteRange = { from: number; to: number };

/** The minutes of `day` that a span covers. It may begin before the day or end after it. */
export function minutesIn(day: Day, { start, end }: Span): MinuteRange {
  return {
    from: start < day ? 0 : minuteOfDay(start),
    to: end >= addDays(day, 1) ? minutesInDay : minuteOfDay(end),
  };
}

/** The hours in use, and the one on each side of them, where a short drag lands. */
function hoursNear(ranges: readonly MinuteRange[]): Set<number> {
  const near = new Set<number>();

  for (const { from, to } of ranges) {
    const first = Math.floor(from / 60) - 1;
    const last = Math.ceil(Math.max(to, from + 1) / 60);
    for (let hour = first; hour <= last; hour++) near.add(hour);
  }

  return near;
}

/** The hours that belong to a long run of `quiet` ones. */
function longRuns(quiet: readonly boolean[]): boolean[] {
  return quiet.map((isQuiet, hour) => {
    if (!isQuiet) return false;

    const before = quiet.lastIndexOf(false, hour);
    const after = quiet.indexOf(false, hour);
    return (after === -1 ? quiet.length : after) - before - 1 >= longQuiet;
  });
}

/**
 * Hours of the same height, but for the long stretches where nothing happens,
 * which are drawn small. A day with no event keeps every hour whole.
 */
export function hourScale(ranges: readonly MinuteRange[], nowHour: number | null): HourScale {
  const near = hoursNear(ranges);
  const quiet = Array.from(
    { length: hoursInDay },
    (_, hour) => ranges.length > 0 && !near.has(hour) && hour !== nowHour
  );
  const heights = longRuns(quiet).map((small) => (small ? quietHourHeight : hourHeight));

  const tops = [0];
  for (const height of heights) tops.push(tops.at(-1)! + height);
  const height = tops.at(-1)!;

  return {
    height,
    yAt(minute) {
      const hour = Math.min(Math.floor(minute / 60), hoursInDay - 1);
      return tops[hour]! + (minute / 60 - hour) * heights[hour]!;
    },
    minuteAt(y) {
      const within = Math.min(Math.max(y, 0), height);
      const begun = tops.filter((top) => top <= within).length;
      const hour = Math.min(begun, hoursInDay) - 1;
      return (hour + (within - tops[hour]!) / heights[hour]!) * 60;
    },
  };
}
