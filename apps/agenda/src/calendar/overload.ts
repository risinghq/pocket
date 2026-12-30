import { addDays, dayOf, daysFrom, hour, type Day } from './dates';
import type { Agenda, PhoneCalendar, Showing } from './model';
import { groupByDay, occurrencesIn, visibleEvents, type Occurrence } from './occurrences';

/** The events a day of the month has room for. One with more ends in a count. */
export const mostInDay = 3;

/** The weeks looked at, from today. */
const weeksAhead = 4;

/** Two full days a week still leave a month that reads at a glance. */
const mostFullDays = 2 * weeksAhead;

/** More than one person attends. A calendar with more holds the bookings of a room or a team. */
const mostHoursAWeek = 50;

type Days = ReadonlyMap<Day, readonly Occurrence[]>;

/** The events in view on each of the coming days. */
function comingDays(agenda: Agenda, now: number): Days {
  const today = dayOf(now);
  const days = daysFrom(today, 7 * weeksAhead);
  const shown = { events: visibleEvents(agenda), marks: agenda.marks };

  return groupByDay(occurrencesIn(shown, today, addDays(today, days.length)), days);
}

/** How many events each calendar in view holds in the coming weeks, by its id. */
export function comingEvents(agenda: Agenda, now: number): ReadonlyMap<string, number> {
  const seen = new Map(
    [...comingDays(agenda, now).values()].flat().map((item) => [item.key, item])
  );
  const counts = new Map<string, number>();

  for (const { event } of seen.values()) {
    counts.set(event.calendarId, (counts.get(event.calendarId) ?? 0) + 1);
  }

  return counts;
}

/** How many events do not fit in each full day once the calendars `without` are gone. */
function overflow(days: Days, without: ReadonlySet<string>): number[] {
  return [...days.values()]
    .map((items) => items.filter(({ event }) => !without.has(event.calendarId)).length - mostInDay)
    .filter((extra) => extra > 0);
}

function total(counts: readonly number[]): number {
  return counts.reduce((sum, count) => sum + count, 0);
}

/** The calendars that hold more timed hours than one person can attend, by id. */
function beyondOnePerson(days: Days): ReadonlySet<string> {
  const hours = new Map<string, number>();

  for (const [day, items] of days) {
    for (const { event, start, end } of items) {
      if (event.allDay) continue;

      const inDay = Math.min(end, addDays(day, 1)) - Math.max(start, day);
      hours.set(event.calendarId, (hours.get(event.calendarId) ?? 0) + inDay / hour);
    }
  }

  const most = mostHoursAWeek * weeksAhead;
  return new Set([...hours].filter(([, held]) => held > most).map(([id]) => id));
}

/**
 * The calendars to keep for reference so that the month can be read again.
 * Empty when it already can, or when no calendar would help. Only a calendar
 * that is not about the person's own time is among them: one they cannot
 * change, which goes first, or one with more hours than they could attend.
 * The main calendar of an account never is.
 */
export function calendarsToSetAside(agenda: Agenda, now: number): PhoneCalendar[] {
  const days = comingDays(agenda, now);
  const aside: PhoneCalendar[] = [];
  const beyond = beyondOnePerson(days);
  let others = agenda.phone.calendars.filter(
    ({ id, show, main, writable }) => show === 'always' && !main && (!writable || beyond.has(id))
  );

  for (;;) {
    const ids = aside.map(({ id }) => id);
    const full = overflow(days, new Set(ids));
    if (full.length <= mostFullDays) return aside;

    // Compared by events and not by full days: two calendars that each fill the
    // days alone leave as many full days when only one of them goes.
    const [best] = others
      .map((calendar) => ({
        calendar,
        left: total(overflow(days, new Set([...ids, calendar.id]))),
      }))
      .filter(({ left }) => left < total(full))
      .sort((a, b) => Number(a.calendar.writable) - Number(b.calendar.writable) || a.left - b.left);
    if (!best) return aside;

    aside.push(best.calendar);
    others = others.filter((calendar) => calendar !== best.calendar);
  }
}

/** The change that keeps `calendars` for reference. */
export function setAside(calendars: readonly PhoneCalendar[]): Record<string, Showing> {
  return Object.fromEntries(calendars.map(({ id }) => [id, 'asked']));
}
