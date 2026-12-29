import * as Calendar from 'expo-calendar';
import { PermissionsAndroid, Platform } from 'react-native';
import { addDays, dayOf, fromUtcDay } from '../calendar/dates';
import { phoneCalendarId, type CalendarEvent, type PhoneAgenda } from '../calendar/model';
import { nearestTone } from './nearestTone';

export type Access = 'granted' | 'denied' | 'blocked';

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

export function eventOf(event: Calendar.ExpoCalendarEvent): CalendarEvent {
  const start = new Date(event.startDate).getTime();
  const end = new Date(event.endDate).getTime();

  return {
    // Every time a repeating event happens carries the same id.
    id: `phone:${event.id}:${start}`,
    phone: { id: event.id, editable: !inSeries(event) },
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

/**
 * Everything the phone's calendars hold from the start of `firstYear` to the
 * end of `lastYear`. Which of them the person hides or lets agenda change is
 * a setting, so every calendar comes shown and closed to changes.
 */
export async function readPhone(firstYear: number, lastYear: number): Promise<PhoneAgenda> {
  // Both systems keep calendars the person turned off in the calendar app.
  const calendars = (await Calendar.getCalendars(Calendar.EntityTypes.EVENT)).filter(
    ({ isVisible }) => isVisible !== false
  );
  // Android takes an empty list of calendars for all of them.
  if (calendars.length === 0) return { connected: true, calendars: [], events: [] };

  // iOS answers for four years at most, so each year is asked for on its own.
  const ids = calendars.map(({ id }) => id);
  const years = Array.from({ length: lastYear - firstYear + 1 }, (_, index) => firstYear + index);
  const found = await Promise.all(
    years.map((year) => Calendar.listEvents(ids, new Date(year, 0, 1), new Date(year + 1, 0, 1)))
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
      hidden: false,
      writable: calendar.allowsModifications,
      editable: false,
    })),
    // An event over New Year comes with both years.
    events: [...new Map(events.map((event) => [event.id, event])).values()],
  };
}

/** Opens an event in the phone's own calendar app. */
export async function openInPhone(phoneId: string): Promise<void> {
  const event = await Calendar.ExpoCalendarEvent.get(phoneId);
  await event.openInCalendar();
}
