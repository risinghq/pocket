import type { Every, WeekStart } from '@rising/dates';
import type { Tone } from '@rising/ui';
import type { Day } from './dates';
import type { Zone } from './zones';

export type { Every, WeekStart };

/**
 * Where a calendar's events show: in every view, over the hours when the person
 * asks for them, or nowhere. Their reminders sound all the same.
 */
export type Showing = 'always' | 'asked' | 'never';

/** A named color that groups events. */
export interface Calendar {
  id: string;
  name: string;
  tone: Tone;
  position: number;
  show: Showing;
}

/** The calendar that takes an event nobody placed: the first one in view, if any is. */
export function defaultCalendar(calendars: readonly Calendar[]): Calendar | undefined {
  return calendars.find(({ show }) => show === 'always') ?? calendars[0];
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
  /** Set for an event of the phone's own calendars. */
  phone?: PhoneEvent;
}

export interface PhoneEvent {
  /** Its id in the phone's calendars. */
  id: string;
  /** Whether it belongs to a series, which only the phone's own app can change. */
  inSeries: boolean;
  /** Whether agenda may change it. */
  editable: boolean;
}

export type EventDraft = Omit<CalendarEvent, 'id' | 'phone'>;

export function isEditable({ phone }: CalendarEvent): boolean {
  return phone?.editable ?? true;
}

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
  /** Whether agenda asked to notify. Until then Android says "denied" of what nobody refused. */
  notificationsAsked: boolean;
  /** Whether the person passed the welcome. */
  onboarded: boolean;
  /** Whether the person decided what a full month keeps in view, so agenda stops proposing it. */
  calendarsChosen: boolean;
  /** Whether the week shows its seven days at once, rather than the weekend on a page of its own. */
  fullWeek: boolean;
  /** Where the phone's calendars show, by id. A new one starts in view. */
  phoneCalendarShow: Record<string, Showing>;
  /** The phone's calendars the person lets agenda change, by id. A new one starts out of it. */
  editablePhoneCalendars: string[];
  /** The calendar a new event starts in, by id. Null for the first of agenda's in view. */
  newEventsIn: string | null;
}

/** Everything agenda stores. A personal calendar fits in memory. */
export interface StoredAgenda {
  calendars: Calendar[];
  events: CalendarEvent[];
  marks: OccurrenceMark[];
  settings: Settings;
}

export interface PhoneCalendar extends Omit<Calendar, 'position'> {
  /** Whether it is the main one of its account. Only Android tells. */
  main: boolean;
  /** Whether the system lets an app change it. A calendar of holidays, for one, only shows. */
  writable: boolean;
  /** Whether the person lets agenda change it. */
  editable: boolean;
}

const phonePrefix = 'phone:';

/** agenda's id for a calendar of the phone, which no calendar of its own can have. */
export function phoneCalendarId(systemId: string): string {
  return phonePrefix + systemId;
}

export function systemCalendarId(calendarId: string): string {
  return calendarId.slice(phonePrefix.length);
}

export function isPhoneCalendar(calendarId: string): boolean {
  return calendarId.startsWith(phonePrefix);
}

/** What the phone's own calendars hold around the days on screen. */
export interface PhoneAgenda {
  /** Whether the person lets agenda read them. */
  connected: boolean;
  calendars: PhoneCalendar[];
  events: CalendarEvent[];
}

/** Everything the app shows. */
export interface Agenda extends StoredAgenda {
  phone: PhoneAgenda;
}

/** The calendars a new event can go in: agenda's own, and the phone's that it may change. */
export function calendarsForNew({ calendars, phone }: Agenda): (Calendar | PhoneCalendar)[] {
  return [
    ...calendars,
    ...phone.calendars.filter(({ editable, show }) => editable && show !== 'never'),
  ];
}

/**
 * The calendars that new events can start in: the phone's in view, with the main
 * one of an account first, then agenda's. One of the phone's may still need the
 * person's permission.
 */
export function homesForNew({ calendars, phone }: Agenda): (Calendar | PhoneCalendar)[] {
  const inPhone = phone.calendars.filter(({ writable, show }) => writable && show === 'always');
  const own = defaultCalendar(calendars);

  return [...inPhone.sort((a, b) => Number(b.main) - Number(a.main)), ...(own ? [own] : [])];
}

/**
 * The calendar a new event starts in:the one the person chose, while it takes
 * events and is in view, so that what they write does not vanish.
 */
export function calendarForNew(agenda: Agenda): Calendar | PhoneCalendar | undefined {
  const { newEventsIn } = agenda.settings;
  const chosen = calendarsForNew(agenda).find(
    ({ id, show }) => id === newEventsIn && show === 'always'
  );

  return chosen ?? defaultCalendar(agenda.calendars);
}
