import type { Every } from '@rising/dates';
import { addDays, atMinute, dayOf, daysBetween, hour, minute, type Day } from './dates';
import { plain } from './format';
import type { Agenda, Calendar, CalendarEvent, Mark } from './model';
import { dayAt } from './repeat';
import { momentAt, wallTimeAt } from './zones';

/** One time an event happens. An event that does not repeat has one, number 0. */
export interface Occurrence {
  key: string;
  event: CalendarEvent;
  index: number;
  start: number;
  end: number;
  done: boolean;
}

type Marks = ReadonlyMap<string, Mark>;

function occurrenceKey(eventId: string, index: number): string {
  return `${eventId}:${index}`;
}

function marksOf({ marks }: Pick<Agenda, 'marks'>): Marks {
  return new Map(marks.map(({ eventId, index, mark }) => [occurrenceKey(eventId, index), mark]));
}

/** An occurrence keeps the time of the first one on the clock of the event's zone. */
export function startOf({ start, repeat, zone }: CalendarEvent, index: number): number {
  if (!repeat || index === 0) return start;

  const { day, minutes } = wallTimeAt(zone, start);
  return momentAt(zone, { day: dayAt(repeat, day, index), minutes });
}

function occurrence(event: CalendarEvent, index: number, marks: Marks): Occurrence | null {
  const start = startOf(event, index);
  const end = event.allDay
    ? addDays(start, daysBetween(event.start, event.end))
    : start + (event.end - event.start);

  const key = occurrenceKey(event.id, index);
  const mark = marks.get(key);
  if (mark === 'skipped') return null;

  return { key, event, index, start, end, done: mark === 'done' };
}

const longestStep: Record<Every, number> = {
  day: 25 * hour,
  week: 7 * 24 * hour + hour,
  month: 31 * 24 * hour + hour,
  year: 366 * 24 * hour + hour,
};

/**
 * An index at or before the first occurrence that ends after `from`. It divides
 * by the longest a step can be, so it never lands past that occurrence.
 */
function indexNear(event: CalendarEvent, from: number): number {
  if (!event.repeat) return 0;

  const { every, interval, weekdays } = event.repeat;
  const step = longestStep[every] * interval;
  const length = event.end - event.start + hour;
  const steps = Math.max(0, Math.floor((from - length - event.start) / step));

  return steps * Math.max(1, weekdays.length);
}

/** The first moment too late for an occurrence to start. */
function closeOf({ repeat, zone }: CalendarEvent): number {
  const until = repeat?.until ?? null;
  return until === null ? Infinity : momentAt(zone, { day: addDays(until, 1), minutes: 0 });
}

function* series(event: CalendarEvent, from: number, marks: Marks): Generator<Occurrence> {
  const count = event.repeat ? (event.repeat.count ?? Infinity) : 1;
  const close = closeOf(event);

  for (let index = indexNear(event, from); index < count; index += 1) {
    const next = occurrence(event, index, marks);
    if (next && next.start >= close) return;
    if (next) yield next;
  }
}

/** Whether an occurrence is under way at some point of a span. One without length counts at its start. */
function touches({ start, end }: Occurrence, from: number, to: number): boolean {
  return start < to && (end > from || start >= from);
}

function byStart(a: Occurrence, b: Occurrence): number {
  return (
    a.start - b.start ||
    Number(b.event.allDay) - Number(a.event.allDay) ||
    b.end - a.end ||
    a.event.title.localeCompare(b.event.title)
  );
}

/** The occurrences of `agenda.events` that touch a span, in order. */
export function occurrencesIn(
  agenda: Pick<Agenda, 'events' | 'marks'>,
  from: number,
  to: number
): Occurrence[] {
  const marks = marksOf(agenda);
  const found: Occurrence[] = [];

  for (const event of agenda.events) {
    for (const next of series(event, from, marks)) {
      if (next.start >= to) break;
      if (touches(next, from, to)) found.push(next);
    }
  }

  return found.sort(byStart);
}

/** agenda's events and the phone's, without those of the calendars `leftOut` picks. */
function eventsWithout(
  { calendars, events, phone }: Agenda,
  leftOut: (calendar: Pick<Calendar, 'id' | 'show'>) => boolean
): CalendarEvent[] {
  const out = new Set([...calendars, ...phone.calendars].filter(leftOut).map(({ id }) => id));
  return [...events, ...phone.events].filter(({ calendarId }) => !out.has(calendarId));
}

const none: ReadonlySet<string> = new Set();

/** The events of the calendars in view, and of those for reference whose id is in `asked`. */
export function visibleEvents(agenda: Agenda, asked = none): CalendarEvent[] {
  return eventsWithout(
    agenda,
    ({ id, show }) => show === 'never' || (show === 'asked' && !asked.has(id))
  );
}

/** The events a search looks through: all but those of hidden calendars. */
export function findableEvents(agenda: Agenda): CalendarEvent[] {
  return eventsWithout(agenda, ({ show }) => show === 'never');
}

/** The occurrences on each of `days`. One that lasts several days is on each. */
export function groupByDay(
  occurrences: readonly Occurrence[],
  days: readonly Day[]
): Map<Day, Occurrence[]> {
  return new Map(
    days.map((day) => [day, occurrences.filter((item) => touches(item, day, addDays(day, 1)))])
  );
}

/**
 * The events that hold every word of `query`, each at its next occurrence, or
 * its first when none is left. Upcoming ones come first, then the latest past.
 */
export function search(agenda: Pick<Agenda, 'events' | 'marks'>, query: string, now: number) {
  const words = plain(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const marks = marksOf(agenda);
  const found = agenda.events
    .filter(({ title, location, notes, guests }) => {
      const text = plain([title, location, notes, ...guests].join(' '));
      return words.every((word) => text.includes(word));
    })
    .flatMap((event) => nearest(event, now, marks) ?? []);

  const upcoming = found.filter(({ end }) => end >= now).sort(byStart);
  const past = found.filter(({ end }) => end < now).sort((a, b) => byStart(b, a));

  return [...upcoming, ...past];
}

// A person can skip many occurrences in a row, but not without end.
const longestSearch = 400;

function nearest(event: CalendarEvent, now: number, marks: Marks): Occurrence | null {
  let looked = 0;

  for (const next of series(event, now, marks)) {
    looked += 1;
    if (next.end >= now) return next;
    if (looked === longestSearch) break;
  }

  const [first] = series(event, event.start, marks);
  return first ?? null;
}

export interface Reminder {
  at: number;
  occurrence: Occurrence;
}

const horizon = 400;

/** An all-day event counts from midnight on the clock, so 9:00 stays 9:00 when the clock changes. */
function remindersOf(item: Occurrence): Reminder[] {
  const { event, start } = item;

  return event.reminders.map((before) => ({
    at: event.allDay ? atMinute(start, -before) : start - before * minute,
    occurrence: item,
  }));
}

/** The next `limit` reminders after `now`, in order. A finished task has none. */
export function upcomingReminders(
  agenda: Pick<Agenda, 'events' | 'marks'>,
  now: number,
  limit: number
): Reminder[] {
  const reminded = agenda.events.filter(({ reminders }) => reminders.length > 0);
  const from = addDays(dayOf(now), -1);

  return occurrencesIn({ events: reminded, marks: agenda.marks }, from, addDays(from, horizon))
    .filter(({ done }) => !done)
    .flatMap(remindersOf)
    .filter(({ at }) => at > now)
    .sort((a, b) => a.at - b.at)
    .slice(0, limit);
}
