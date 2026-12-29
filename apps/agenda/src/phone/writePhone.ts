import * as Calendar from 'expo-calendar';
import { PermissionsAndroid, Platform } from 'react-native';
import { minute, toUtcDay } from '../calendar/dates';
import {
  isEditable,
  systemCalendarId,
  type CalendarEvent,
  type EventDraft,
} from '../calendar/model';
import { phoneZone } from '../calendar/zones';
import { askForCalendars, eventOf, type Access } from './phoneCalendars';

/** What a change left of an event of the phone: `event` is null once it is deleted. */
export type PhoneChange = { phoneId: string; event: CalendarEvent | null };

/** Refuses a change to an event with guests, whom agenda has no way to tell. */
export class GuestsError extends Error {
  constructor() {
    super('The event has guests.');
  }
}

/** Asks to change the phone's calendars. Once allowed, it answers without asking. */
export async function askToChangeCalendars(): Promise<Access> {
  const reading = await askForCalendars();
  if (reading !== 'granted' || Platform.OS !== 'android') return reading;

  const answer = await PermissionsAndroid.request('android.permission.WRITE_CALENDAR');
  return answer === 'never_ask_again' ? 'blocked' : answer;
}

/** Android keeps an all-day event as UTC midnights, iOS as local times within its days. */
function timesOf({ allDay, start, end, zone }: EventDraft) {
  if (!allDay) {
    return {
      allDay,
      startDate: new Date(start),
      endDate: new Date(end),
      timeZone: zone ?? phoneZone(),
    };
  }

  if (Platform.OS === 'android') {
    return {
      allDay,
      startDate: new Date(toUtcDay(start)),
      endDate: new Date(toUtcDay(end)),
      timeZone: 'UTC',
    };
  }

  return { allDay, startDate: new Date(start), endDate: new Date(end - minute) };
}

/** What a calendar of the phone keeps of an event, in the parts that change together. */
function partsOf(draft: EventDraft): Partial<Calendar.ModifiableEventProperties>[] {
  return [
    { title: draft.title },
    { location: draft.location },
    { notes: draft.notes },
    { availability: draft.busy ? Calendar.Availability.BUSY : Calendar.Availability.FREE },
    { alarms: draft.reminders.map((before) => ({ relativeOffset: -before })) },
    timesOf(draft),
  ];
}

/** Only the parts that differ, so what agenda reads in a simpler form stays as it was. */
function changedParts(
  before: EventDraft,
  after: EventDraft
): Partial<Calendar.ModifiableEventProperties> {
  const old = partsOf(before);
  const changed = partsOf(after).filter(
    (part, index) => JSON.stringify(part) !== JSON.stringify(old[index])
  );

  return Object.assign({}, ...changed);
}

async function withGuests(event: Calendar.ExpoCalendarEvent): Promise<boolean> {
  const attendees = await event.getAttendees();
  // Some accounts list the person who made the event, even when it has no guests.
  return attendees.some(({ role }) => role !== Calendar.AttendeeRole.ORGANIZER);
}

/** Whether agenda can change the event. Its guests are only known by asking for each event. */
export async function canChange(event: CalendarEvent): Promise<boolean> {
  if (!event.phone) return true;
  if (!isEditable(event)) return false;

  return !(await withGuests(await Calendar.ExpoCalendarEvent.get(event.phone.id)));
}

async function changeable({ phone }: CalendarEvent): Promise<Calendar.ExpoCalendarEvent> {
  if (!phone?.editable) throw new Error('agenda may not change this event.');

  const event = await Calendar.ExpoCalendarEvent.get(phone.id);
  if (await withGuests(event)) throw new GuestsError();
  return event;
}

export async function addToPhone(draft: EventDraft): Promise<PhoneChange> {
  const calendar = await Calendar.ExpoCalendar.get(systemCalendarId(draft.calendarId));
  const added = await calendar.createEvent(Object.assign({}, ...partsOf(draft)));

  return { phoneId: added.id, event: eventOf(added) };
}

export async function changeInPhone(event: CalendarEvent, draft: EventDraft): Promise<PhoneChange> {
  const kept = await changeable(event);
  // The update also brings what `kept` holds up to date.
  await kept.update(changedParts(event, draft));

  return { phoneId: kept.id, event: eventOf(kept) };
}

export async function deleteFromPhone(event: CalendarEvent): Promise<PhoneChange> {
  const kept = await changeable(event);
  // Once deleted, `kept` holds nothing, not even its id.
  const phoneId = kept.id;
  await kept.delete();

  return { phoneId, event: null };
}
