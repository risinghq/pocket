import { addDays, atMinute, dayOf, hour, minuteOfDay, type Day } from '../calendar/dates';
import { lastDayOf } from '../calendar/format';
import type { EventDraft } from '../calendar/model';
import type { Occurrence } from '../calendar/occurrences';

/**
 * What the sheet edits. It differs from an event in two ways, so that changing
 * the kind or "all day" and changing back loses nothing: `start` and `end`
 * always keep a time, and `end` falls on the last day instead of after it.
 */
export type Fields = EventDraft;

const defaultReminder = 30;
/** 9:00 on the day itself. */
const defaultDayReminder = -9 * 60;

export function newFields(start: number, calendarId: string): Fields {
  return {
    kind: 'event',
    title: '',
    calendarId,
    start,
    end: start + hour,
    allDay: false,
    repeat: null,
    reminder: defaultReminder,
    location: '',
    link: '',
    notes: '',
    guests: [],
  };
}

export function fieldsOf({ event, start, end }: Occurrence): Fields {
  const { id: _, ...fields } = event;
  if (!event.allDay) return { ...fields, start, end: Math.max(end, start) };

  const last = lastDayOf({ allDay: true, end });
  return { ...fields, start: atMinute(start, 9 * 60), end: atMinute(last, 10 * 60) };
}

export function withStart(fields: Fields, start: number): Fields {
  return { ...fields, start, end: start + (fields.end - fields.start) };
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

  return { ...fields, start: end - (fields.end - fields.start), end };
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

export const timedReminders = [null, 0, 5, 10, 30, 60, 24 * 60];
export const dayReminders = [null, defaultDayReminder, 15 * 60];

function reminderFor({ reminder }: Fields, allDay: boolean): number | null {
  const choices = allDay ? dayReminders : timedReminders;
  if (choices.includes(reminder)) return reminder;

  return allDay ? defaultDayReminder : defaultReminder;
}

/** The event the fields stand for: only what its kind has, and whole days when it lasts all day. */
export function settle(fields: Fields): EventDraft {
  const { kind } = fields;
  const birthday = kind === 'birthday';
  const task = kind === 'task';
  const allDay = birthday || fields.allDay;

  const { start } = fields;
  const end = kind === 'event' ? fields.end : start;
  const span = allDay
    ? { start: dayOf(start), end: addDays(lastDay({ ...fields, end }), 1) }
    : { start, end };

  return {
    ...fields,
    ...span,
    allDay,
    title: fields.title.trim(),
    repeat: birthday ? { every: 'year', interval: 1, count: null } : fields.repeat,
    reminder: reminderFor(fields, allDay),
    location: kind === 'event' ? fields.location.trim() : '',
    link: kind === 'event' ? fields.link.trim() : '',
    guests: birthday || task ? [] : fields.guests,
    notes: fields.notes.trim(),
  };
}
