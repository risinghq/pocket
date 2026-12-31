import type { Agenda, CalendarEvent, PhoneAgenda, Showing, StoredAgenda } from '../calendar/model';

/** `ids` with `id` in it or out of it. */
export function withId(ids: readonly string[], id: string, included: boolean): string[] {
  const others = ids.filter((other) => other !== id);
  return included ? [...others, id] : others;
}

/** What agenda stores and what the phone holds, with the person's choices for each calendar. */
export function withPhone(stored: StoredAgenda, phone: PhoneAgenda): Agenda {
  const { phoneCalendarShow, editablePhoneCalendars } = stored.settings;
  const picked = new Set(editablePhoneCalendars);

  const calendars = phone.calendars.map((calendar) => ({
    ...calendar,
    show: phoneCalendarShow[calendar.id] ?? calendar.show,
    editable: calendar.writable && picked.has(calendar.id),
  }));
  const editable = new Set(calendars.filter((each) => each.editable).map(({ id }) => id));

  const events = phone.events.map((event): CalendarEvent => {
    if (!event.phone?.editable || editable.has(event.calendarId)) return event;
    return { ...event, phone: { ...event.phone, editable: false } };
  });

  return { ...stored, phone: { ...phone, calendars, events } };
}

/** The phone's calendars whose events the app does not need when it starts. */
export function unseenAtStart({ settings }: StoredAgenda): string[] {
  return unseen(settings.phoneCalendarShow, new Set(), false);
}

/** The phone's calendars whose events no view needs now. A search looks through those for reference. */
export function unseen(
  shows: Readonly<Record<string, Showing>>,
  asked: ReadonlySet<string>,
  searching: boolean
): string[] {
  return Object.entries(shows)
    .filter(([id, show]) => show === 'never' || (show === 'asked' && !searching && !asked.has(id)))
    .map(([id]) => id);
}
