import type { EventDraft } from '../src/calendar/model';

/** A time on a day of August 2026. */
export function at(day: number, hour: number, minute = 0): number {
  return new Date(2026, 7, day, hour, minute).getTime();
}

/** Wednesday morning, before the reminder of an event at 10:00. */
export const now = at(26, 9, 15);

export const meeting: EventDraft = {
  kind: 'event',
  title: 'Revisión de diseño',
  shortName: '',
  calendarId: 'work',
  start: at(27, 15),
  end: at(27, 16),
  allDay: false,
  zone: null,
  repeat: null,
  reminders: [30],
  location: '',
  link: '',
  notes: '',
  guests: ['Sam'],
  attachments: [],
  busy: true,
};
