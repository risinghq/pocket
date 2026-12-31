import { AppState } from 'react-native';
import { addMonths, monthOf, type Day } from '../calendar/dates';
import type { PhoneAgenda } from '../calendar/model';
import { onCalendarsChange, watchCalendars } from './calendarChanges';
import { forgetLastRead, keepLastRead, lastRead } from './lastRead';
import { calendarsAllowed, readPhone, type Reading } from './phoneCalendars';
import { eventsIn, nothing, phoneReader, type PhoneReader } from './phoneReader';

/** The phone's calendars from the start of the app to its end. */
export interface OpenPhone extends PhoneReader {
  /** Stops listening to the system. */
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

/** Keeps what `reader` holds each time the person leaves agenda. */
function keepOnLeave(reader: PhoneReader, clock: () => number): () => void {
  let kept = reader.current();

  const subscription = AppState.addEventListener('change', (state) => {
    const phone = reader.current();
    if (state !== 'background' || !phone.connected || phone === kept) return;

    const months = monthsFor(clock(), clock(), false);
    keepLastRead({ ...phone, events: eventsIn(phone.events, { months, skipped: [] }) });
    kept = phone;
  });

  return () => subscription.remove();
}

/**
 * Opens with what the last use of agenda read, so the first drawing has every
 * event without a wait, and starts to read the months around today again.
 */
export async function openPhone(
  clock: () => number,
  skipped: readonly string[]
): Promise<OpenPhone> {
  const reading = { months: monthsFor(clock(), clock(), false), skipped };
  const allowed = await calendarsAllowed();
  // The person can take the permission back while agenda is closed.
  if (!allowed) forgetLastRead();
  const reader = phoneReader(readAllowed, lastRead(reading));

  const closers = [
    // A change that comes before the first drawing has to be heard too.
    onCalendarsChange(() => void reader.reread()),
    keepOnLeave(reader, clock),
  ];
  void reader.want(reading);

  return {
    ...reader,
    close: () => {
      for (const close of closers) close();
    },
  };
}
