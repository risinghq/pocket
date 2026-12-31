import { addMonths, monthOf, type Day } from '../calendar/dates';
import type { PhoneAgenda } from '../calendar/model';
import { onCalendarsChange, watchCalendars } from './calendarChanges';
import { calendarsAllowed, readPhone, type Reading } from './phoneCalendars';
import { nothing, phoneReader, type PhoneReader } from './phoneReader';

/** The most the first drawing waits for the phone's calendars, in milliseconds. */
const longestWait = 300;

/** The phone's calendars from the start of the app to its end. */
export interface OpenPhone extends PhoneReader {
  /** Stops listening for changes. */
  close: () => void;
}

/** The month of `day` with `before` months ahead of it and `after` past it. */
function monthsAround(day: Day, before: number, after: number): Day[] {
  const first = addMonths(monthOf(day), -before);
  return Array.from({ length: before + after + 1 }, (_, index) => addMonths(first, index));
}

/** Próximos looks two months ahead of today, and the months beside the one in focus are a swipe away. */
export function monthsFor(today: Day, focus: Day, searching: boolean): Day[] {
  const inView = [...monthsAround(today, 1, 2), ...monthsAround(focus, 1, 1)];
  const searched = searching ? monthsAround(today, 12, 12) : [];

  return [...new Set([...inView, ...searched])].sort((a, b) => a - b);
}

async function readAllowed(reading: Reading): Promise<PhoneAgenda> {
  try {
    if (!(await calendarsAllowed())) return nothing;

    await watchCalendars();
    return await readPhone(reading);
  } catch {
    // The person can take the permission back while a read is under way.
    return nothing;
  }
}

/** Resolves with `work`, or after `limit` milliseconds if it takes longer. */
async function within(limit: number, work: Promise<void>): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeUp = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, limit);
  });

  await Promise.race([work, timeUp]);
  clearTimeout(timer);
}

/**
 * Starts to read the months around `now` before anything is drawn, so the first
 * drawing already has their events. A slow read shows them when it ends.
 */
export async function openPhone(now: number, skipped: readonly string[]): Promise<OpenPhone> {
  const reader = phoneReader(readAllowed);
  // A change that comes before the first drawing has to be heard too.
  const close = onCalendarsChange(() => void reader.reread());

  await within(longestWait, reader.want({ months: monthsFor(now, now, false), skipped }));
  return { ...reader, close };
}
