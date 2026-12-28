import { addDays, minuteOfDay, type Day } from '../calendar/dates';
import type { Span } from '../calendar/drag';
import { hourHeight } from '../layout';

const minutesInDay = 24 * 60;
const shortestMinutes = 30;

export type BlockFrame = { top: number; height: number; minutes: number };

/** Where a day's column draws an event. One that crosses midnight shows on each day only its part. */
export function blockFrame(day: Day, { start, end }: Span): BlockFrame {
  const from = start < day ? 0 : minuteOfDay(start);
  const to = end >= addDays(day, 1) ? minutesInDay : minuteOfDay(end);
  const minutes = Math.max(to - from, shortestMinutes);

  return { top: (from / 60) * hourHeight, height: (minutes / 60) * hourHeight, minutes };
}
