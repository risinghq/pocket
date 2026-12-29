import * as Calendar from 'expo-calendar';
import { PermissionsAndroid, Platform } from 'react-native';
import { addDays, addMonths, dayOf, fromUtcDay, type Day } from '../calendar/dates';
import { phoneCalendarId, type CalendarEvent, type PhoneAgenda } from '../calendar/model';
import { nearestTone } from './nearestTone';

export type Access = 'granted' | 'denied' | 'blocked';

export interface Reading {
  /** The first day of each month to read. */
  months: readonly Day[];
  /** The calendars whose events nobody is looking at, by id. */
  skipped: readonly string[];
}

// expo-calendar asks Android for reading and writing together. agenda asks to
// write only once the person lets it change a calendar.
const readCalendar = 'android.permission.READ_CALENDAR';

export async function calendarsAllowed(): Promise<boolean> {
  if (Platform.OS === 'android') return PermissionsAndroid.check(readCalendar);
  return (await Calendar.getCalendarPermissions()).granted;
}

/** Asks to read the phone's calendars. `blocked` means only the system's settings can allow it. */
export async function askForCalendars(): Promise<Access> {
  if (Platform.OS === 'android') {
    const answer = await PermissionsAndroid.request(readCalendar);
    return answer === 'never_ask_again' ? 'blocked' : answer;
  }

  const current = await Calendar.getCalendarPermissions();
  if (current.granted) return 'granted';
  if (!current.canAskAgain) return 'blocked';

  return (await Calendar.requestCalendarPermissions()).granted ? 'granted' : 'denied';
}

/**
 * The days of an all-day event. Android gives them as UTC midnights with the
 * end left out, iOS as local times up to the last second of the last day.
 */
function allDaySpan(start: number, end: number) {
  if (Platform.OS === 'android') return { start: fromUtcDay(start), end: fromUtcDay(end) };
  return { start: dayOf(start), end: addDays(dayOf(Math.max(start, end - 1)), 1) };
}

/**
 * expo-calendar changes a whole series at once and loses the weekdays of its
 * rule, so an event of a series is left to the phone's own app.
 */
function inSeries(event: Calendar.ExpoCalendarEvent): boolean {
  return Boolean(event.recurrenceRule || event.originalId || event.isDetached);
}

/** The minutes before the event of each alarm. iOS also has alarms at a place or a fixed time. */
function remindersOf({ alarms }: Calendar.ExpoCalendarEvent): number[] {
  const minutes = (alarms ?? []).flatMap(({ relativeOffset }) =>
    relativeOffset === undefined ? [] : [-relativeOffset]
  );
  return [...new Set(minutes)].sort((a, b) => a - b);
}

/** The names of the people invited to the event. */
export async function guestsOf(event: Calendar.ExpoCalendarEvent): Promise<string[]> {
  const attendees = await event.getAttendees();

  // Some accounts list the person who made the event, even when it has no guests.
  return attendees
    .filter(({ role }) => role !== Calendar.AttendeeRole.ORGANIZER)
    .map(({ name, email }) => name || email || 'Sin nombre');
}

export async function readGuests(phoneId: string): Promise<string[]> {
  return guestsOf(await Calendar.ExpoCalendarEvent.get(phoneId));
}

export function eventOf(event: Calendar.ExpoCalendarEvent): CalendarEvent {
  const start = new Date(event.startDate).getTime();
  const end = new Date(event.endDate).getTime();
  const repeats = inSeries(event);

  return {
    // Every time a repeating event happens carries the same id.
    id: `phone:${event.id}:${start}`,
    phone: { id: event.id, inSeries: repeats, editable: !repeats },
    kind: 'event',
    title: event.title || 'Sin título',
    shortName: '',
    calendarId: phoneCalendarId(event.calendarId),
    ...(event.allDay ? allDaySpan(start, end) : { start, end }),
    allDay: event.allDay,
    zone: event.allDay ? null : (event.timeZone ?? null),
    repeat: null,
    reminders: remindersOf(event),
    location: event.location ?? '',
    link: event.url ?? '',
    notes: event.notes ?? '',
    guests: [],
    attachments: [],
    busy: event.availability !== Calendar.Availability.FREE,
  };
}

/** The name of a calendar, with its account when another calendar has the same name. */
function nameOf(calendar: Calendar.ExpoCalendar, all: readonly Calendar.ExpoCalendar[]): string {
  const shared = all.some(({ id, title }) => id !== calendar.id && title === calendar.title);
  return shared ? `${calendar.title} (${calendar.source.name})` : calendar.title;
}

/** `months`, in order, as the fewest spans that cover them. */
function spansOf(months: readonly Day[]): { start: Day; end: Day }[] {
  const spans: { start: Day; end: Day }[] = [];

  for (const month of months) {
    const last = spans.at(-1);
    if (last?.end === month) last.end = addMonths(month, 1);
    else spans.push({ start: month, end: addMonths(month, 1) });
  }

  return spans;
}

/**
 * Every calendar of the phone, and what those not in `skipped` hold in
 * `months`. Where each one shows and whether agenda may change it are settings,
 * so every calendar comes in view and closed to changes.
 */
export async function readPhone({ months, skipped }: Reading): Promise<PhoneAgenda> {
  // Both systems keep calendars the person turned off in the calendar app.
  const calendars = (await Calendar.getCalendars(Calendar.EntityTypes.EVENT)).filter(
    ({ isVisible }) => isVisible !== false
  );

  const ids = calendars.map(({ id }) => id).filter((id) => !skipped.includes(phoneCalendarId(id)));
  // Android takes an empty list of calendars for all of them.
  const spans = ids.length === 0 ? [] : spansOf(months);
  const found = await Promise.all(
    spans.map(({ start, end }) => Calendar.listEvents(ids, new Date(start), new Date(end)))
  );

  const events = found
    .flat()
    .filter(({ status }) => status !== Calendar.EventStatus.CANCELED)
    .map(eventOf);

  return {
    connected: true,
    calendars: calendars.map((calendar) => ({
      id: phoneCalendarId(calendar.id),
      name: nameOf(calendar, calendars),
      tone: nearestTone(calendar.color),
      show: 'always',
      // Android says so of any calendar owned by its account, even a read-only one.
      main: calendar.isPrimary === true && calendar.allowsModifications,
      writable: calendar.allowsModifications,
      editable: false,
    })),
    // An event between two spans comes with both.
    events: [...new Map(events.map((event) => [event.id, event])).values()],
  };
}

/** Opens an event in the phone's own calendar app. */
export async function openInPhone(phoneId: string): Promise<void> {
  const event = await Calendar.ExpoCalendarEvent.get(phoneId);
  await event.openInCalendar();
}
