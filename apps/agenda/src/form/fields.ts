import { addDays, atMinute, dayOf, hour, minuteOfDay, type Day } from '../calendar/dates';
import { lastDayOf } from '../calendar/format';
import type { Span } from '../calendar/drag';
import { isPhoneCalendar, type EventDraft, type Weekday } from '../calendar/model';
import type { Occurrence } from '../calendar/occurrences';
import { firstOn, inWeekOrder, movedRepeat, repeating, settledRepeat } from '../calendar/repeat';
import { momentAt, phoneZone, wallTimeAt, type Zone } from '../calendar/zones';

/**
 * What the sheet edits. It differs from an event in two ways, so that changing
 * the kind or "all day" and changing back loses nothing: `start` and `end`
 * always keep a time, and `end` falls on the last day instead of after it.
 *
 * `start` and `end` are what the clock of `zone` reads, written as if it were
 * the phone's. So a new zone keeps the time the person chose.
 */
export type Fields = EventDraft & { zone: Zone };

const defaultReminder = 30;
/** 9:00 on the day itself. */
const defaultDayReminder = -9 * 60;

export function newFields(start: number, calendarId: string): Fields {
  return {
    kind: 'event',
    title: '',
    shortName: '',
    calendarId,
    start,
    end: start + hour,
    allDay: false,
    zone: phoneZone(),
    repeat: null,
    reminders: [defaultReminder],
    location: '',
    link: '',
    notes: '',
    guests: [],
    attachments: [],
    busy: true,
  };
}

/** A moment as `zone`'s clock reads it, on the phone's clock. */
function shownIn(zone: Zone, at: number): number {
  const { day, minutes } = wallTimeAt(zone, at);
  return atMinute(day, minutes);
}

/** The moment `zone`'s clock reads a time of the fields. */
function momentIn(zone: Zone, shown: number): number {
  return momentAt(zone, { day: dayOf(shown), minutes: minuteOfDay(shown) });
}

export function fieldsOf({ event, start, end }: Occurrence): Fields {
  const { id: _id, phone: _phone, ...draft } = event;
  const fields = { ...draft, zone: event.zone ?? phoneZone() };

  if (!event.allDay) {
    const shownStart = shownIn(fields.zone, start);
    return { ...fields, start: shownStart, end: Math.max(shownIn(fields.zone, end), shownStart) };
  }

  const last = lastDayOf({ allDay: true, end });
  return { ...fields, start: atMinute(start, 9 * 60), end: atMinute(last, 10 * 60) };
}

export function withStart(fields: Fields, start: number): Fields {
  const repeat = fields.repeat && movedRepeat(fields.repeat, dayOf(fields.start), dayOf(start));
  return { ...fields, repeat, start, end: start + (fields.end - fields.start) };
}

/** The weekdays of a weekly repeat. Without the start's own, the start moves to the next one. */
export function withWeekdays(fields: Fields, weekdays: Weekday[]): Fields {
  if (!fields.repeat || weekdays.length === 0) return fields;

  const day = firstOn(weekdays, dayOf(fields.start));
  const moved = withStart(fields, atMinute(day, minuteOfDay(fields.start)));
  return { ...moved, repeat: { ...fields.repeat, weekdays: inWeekOrder(weekdays) } };
}

/** The last day the fields reach. An end at midnight belongs to the day before it. */
export function lastDay({ start, end }: Fields): Day {
  return dayOf(Math.max(start, end - 1));
}

/** A new last day. One before the start moves the start, which keeps the length. */
export function withEndDay(fields: Fields, day: Day): Fields {
  const endsAtMidnight = fields.allDay && lastDay(fields) !== dayOf(fields.end);
  const end = atMinute(endsAtMidnight ? addDays(day, 1) : day, minuteOfDay(fields.end));
  if (end >= fields.start) return { ...fields, end };

  return withStart(fields, end - (fields.end - fields.start));
}

/**
 * A new end time. Within a day, it is the first such time from the start on, so
 * 1:00 a. m. after 11:00 p. m. is on the next day. It may equal the start, which
 * the wheels pass through on the way from 11:00 to 10:30.
 */
export function withEndTime(fields: Fields, minutes: number): Fields {
  const { start, end } = fields;
  if (end - start >= 24 * hour) return { ...fields, end: atMinute(dayOf(end), minutes) };

  const day = dayOf(start);
  const sameDay = atMinute(day, minutes);
  return { ...fields, end: sameDay >= start ? sameDay : atMinute(addDays(day, 1), minutes) };
}

export const timedReminders = [0, 5, 10, 15, 30, 60, 2 * 60, 24 * 60];
/** At 9:00 on the day itself, the day before and a week before. */
export const dayReminders = [defaultDayReminder, 15 * 60, (7 * 24 - 9) * 60];

/**
 * The reminders that suit the event, which are all but the choices of the other
 * kind. An event of the phone can have one that is no choice here, such as 45
 * minutes. When none suits, the usual one takes their place.
 */
function remindersFor({ reminders }: Fields, allDay: boolean): number[] {
  if (reminders.length === 0) return [];

  const unsuited = allDay ? timedReminders : dayReminders;
  const kept = reminders.filter((reminder) => !unsuited.includes(reminder));
  if (kept.length > 0) return kept.sort((a, b) => a - b);

  return [allDay ? defaultDayReminder : defaultReminder];
}

function daysOf(fields: Fields): Span {
  return { start: dayOf(fields.start), end: addDays(lastDay(fields), 1) };
}

function momentsOf({ zone, start, end }: Fields): Span {
  const from = momentIn(zone, start);
  return { start: from, end: Math.max(momentIn(zone, end), from) };
}

/** What only agenda's own calendars keep, left empty for an event of the phone's. */
const notInPhone = {
  shortName: '',
  repeat: null,
  link: '',
  guests: [],
  attachments: [],
} satisfies Partial<EventDraft>;

/**
 * The event the fields stand for: only what its kind and its calendar have, and
 * whole days when it lasts all day.
 */
export function settle(fields: Fields): EventDraft {
  const { kind } = fields;
  const birthday = kind === 'birthday';
  const task = kind === 'task';
  const allDay = birthday || fields.allDay;

  const end = kind === 'event' ? fields.end : fields.start;
  const span = allDay ? daysOf({ ...fields, end }) : momentsOf({ ...fields, end });

  return {
    ...fields,
    ...span,
    allDay,
    zone: allDay ? null : fields.zone,
    title: fields.title.trim(),
    shortName: fields.shortName.trim(),
    repeat: birthday
      ? repeating('year')
      : fields.repeat && settledRepeat(fields.repeat, dayOf(fields.start)),
    reminders: remindersFor(fields, allDay),
    location: kind === 'event' ? fields.location.trim() : '',
    link: kind === 'event' ? fields.link.trim() : '',
    guests: birthday || task ? [] : fields.guests,
    notes: fields.notes.trim(),
    busy: kind !== 'event' || fields.busy,
    ...(isPhoneCalendar(fields.calendarId) ? notInPhone : null),
  };
}

/** An occurrence with its times moved to `span`. It keeps its time zone and moves its repeat along. */
export function movedDraft(occurrence: Occurrence, { start, end }: Span): EventDraft {
  const fields = fieldsOf(occurrence);
  const moved = withStart(fields, shownIn(fields.zone, start));

  return settle({ ...moved, end: shownIn(fields.zone, end) });
}
