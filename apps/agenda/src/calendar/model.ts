import type { Every, WeekStart } from '@rising/dates';
import type { Tone } from '@rising/ui';
import type { Day } from './dates';
import type { Zone } from './zones';

export type { Every, WeekStart };

/** A named color that groups events. */
export interface Calendar {
  id: string;
  name: string;
  tone: Tone;
  position: number;
  /** Its events stay out of every view, and their reminders still sound. */
  hidden: boolean;
}

/** The calendar that takes an event nobody placed: the first one shown, if any is. */
export function defaultCalendar(calendars: readonly Calendar[]): Calendar | undefined {
  return calendars.find(({ hidden }) => !hidden) ?? calendars[0];
}

export type EventKind = 'event' | 'task' | 'birthday';

/** A day of the week as `Date.getDay()` counts it, from 0 for Sunday. */
export type Weekday = number;

/** Every `interval` days, weeks, months or years: `count` times, until a day, or without end. */
export interface Repeat {
  every: Every;
  interval: number;
  /** The days of a weekly repeat that falls on several, from Monday. Empty for its first day's own. */
  weekdays: Weekday[];
  count: number | null;
  /** The last day it may start on, on the clock of the event's zone. */
  until: Day | null;
}

/** A file agenda keeps a copy of. Dates split from one series share it. */
export interface Attachment {
  id: string;
  name: string;
  /** Its MIME type, when the phone knows it. */
  type: string | null;
}

export interface CalendarEvent {
  id: string;
  kind: EventKind;
  title: string;
  /** What the month and the week show for it. Empty for one made from the title. */
  shortName: string;
  calendarId: string;
  start: number;
  /** Exclusive. For an all-day event, the midnight after its last day. */
  end: number;
  allDay: boolean;
  /** Whose clock its repeats keep. Null for the phone's, which every all-day event has. */
  zone: Zone | null;
  repeat: Repeat | null;
  /** Each in minutes before `start`; negative for after it, such as 9:00 on an all-day event's own day. */
  reminders: number[];
  location: string;
  link: string;
  notes: string;
  guests: string[];
  attachments: Attachment[];
  /** Whether it takes up the person's time. Only an event can leave them free. */
  busy: boolean;
  /** Its id in the phone's own calendars. agenda shows such an event and never changes it. */
  phoneId?: string;
}

export type EventDraft = Omit<CalendarEvent, 'id' | 'phoneId'>;

/** What the person did to one occurrence: finished a task, or removed it from its series. */
export type Mark = 'done' | 'skipped';

export interface OccurrenceMark {
  eventId: string;
  /** The occurrence's number in its series, from 0. It survives a change of the event's time. */
  index: number;
  mark: Mark;
}

export interface Settings {
  weekStart: WeekStart;
  /** Whether Android's screen for exact alarms was opened. It opens once, whatever the answer. */
  exactAlarmsAsked: boolean;
  /** The phone's calendars the person turned off, by id. A new one starts shown. */
  hiddenPhoneCalendars: string[];
}

/** Everything agenda stores. A personal calendar fits in memory. */
export interface StoredAgenda {
  calendars: Calendar[];
  events: CalendarEvent[];
  marks: OccurrenceMark[];
  settings: Settings;
}

/** What the phone's own calendars hold around the days on screen. */
export interface PhoneAgenda {
  /** Whether the person lets agenda read them. */
  connected: boolean;
  calendars: Omit<Calendar, 'position'>[];
  events: CalendarEvent[];
}

/** Everything the app shows. */
export interface Agenda extends StoredAgenda {
  phone: PhoneAgenda;
}
