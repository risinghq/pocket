import { addMonths, type Day } from '../calendar/dates';
import type { CalendarEvent, PhoneAgenda } from '../calendar/model';
import type { Reading } from './phoneCalendars';
import type { PhoneChange } from './writePhone';

export const nothing: PhoneAgenda = { connected: false, calendars: [], events: [] };

export interface PhoneReader {
  /** What was read so far. */
  current: () => PhoneAgenda;
  /** Calls `listener` each time `current` changes, until the returned function is called. */
  subscribe: (listener: () => void) => () => void;
  /** Reads what `reading` needs and is not held yet. */
  want: (reading: Reading) => Promise<void>;
  /** Reads everything wanted again, and lets go of the rest. */
  reread: () => Promise<void>;
  /** Puts one event in place without reading the others. */
  showChange: (change: PhoneChange) => void;
}

/**
 * The events `reading` asks for, by start. What two reads found then compares
 * equal when nothing changed between them.
 */
export function eventsIn(events: readonly CalendarEvent[], reading: Reading): CalendarEvent[] {
  const spans = reading.months.map((month) => ({ from: month, to: addMonths(month, 1) }));

  return events
    .filter(({ calendarId }) => !reading.skipped.includes(calendarId))
    .filter(({ start, end }) =>
      spans.some(({ from, to }) => start < to && (end > from || start >= from))
    )
    .sort((a, b) => a.start - b.start || (a.id < b.id ? -1 : 1));
}

function withEvents({ events }: PhoneAgenda, read: PhoneAgenda): PhoneAgenda {
  if (!read.connected) return read;

  // An event over the end of a month comes with both months.
  const byId = new Map([...events, ...read.events].map((event) => [event.id, event]));
  return { ...read, events: [...byId.values()] };
}

/**
 * Keeps what the phone's calendars hold for the months and calendars in use, so
 * nothing is read twice. One read runs at a time, and the next one covers all
 * that was wanted meanwhile. `last` stands for them until the first read ends.
 */
export function phoneReader(
  read: (reading: Reading) => Promise<PhoneAgenda>,
  last: PhoneAgenda
): PhoneReader {
  const listeners = new Set<() => void>();
  let wanted: Reading = { months: [], skipped: [] };
  /** What was read, or null once it may be out of date. */
  let held: Reading | null = null;
  let phone = last;
  let settling = Promise.resolve();
  let busy = false;

  function show(next: PhoneAgenda) {
    phone = next;
    for (const listener of listeners) listener();
  }

  /** The months held for every calendar that is wanted now. */
  function usableMonths(): readonly Day[] {
    if (!held || held.skipped.some((id) => !wanted.skipped.includes(id))) return [];
    return held.months;
  }

  async function settle() {
    busy = true;

    for (;;) {
      const kept = usableMonths();
      const missing = wanted.months.filter((month) => !kept.includes(month));
      if (missing.length === 0) break;

      const { skipped } = wanted;
      const reading = { months: [...kept, ...missing], skipped };
      held = reading;

      // oxlint-disable-next-line no-await-in-loop -- each read depends on what the last one left.
      const found = await read({ months: missing, skipped });
      // Something changed meanwhile, so the next turn reads it all again.
      if (held !== reading) continue;

      const all = kept.length > 0 ? withEvents(phone, found) : found;
      const next = { ...all, events: eventsIn(all.events, reading) };
      // An account that syncs often leaves everything as it was, and showing it draws every view.
      if (JSON.stringify(next) === JSON.stringify(phone)) continue;

      show(next);
    }

    busy = false;
  }

  function start(): Promise<void> {
    if (!busy) settling = settle();
    return settling;
  }

  return {
    current: () => phone,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    want: (reading) => {
      wanted = reading;
      return start();
    },
    reread: () => {
      held = null;
      return start();
    },
    showChange: ({ phoneId, event }) => {
      const others = phone.events.filter((each) => each.phone?.id !== phoneId);
      show({ ...phone, events: event ? [...others, event] : others });

      // A read under way may have passed the event before it changed.
      if (busy) held = null;
    },
  };
}
