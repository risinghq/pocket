import type { Tone } from '@rising/ui';
import type { CalendarEvent } from '../calendar/model';
import { subjectTone } from '../calendar/subject';
import { useAgenda } from '../data/AgendaProvider';

/**
 * The color of an event, which is its subject's. The events of a calendar for
 * reference keep the calendar's, which sets them apart from the person's own.
 */
export function useTone(event: CalendarEvent): Tone {
  const { agenda } = useAgenda();
  const calendar = [...agenda.calendars, ...agenda.phone.calendars].find(
    ({ id }) => id === event.calendarId
  );

  return calendar?.show === 'asked' ? calendar.tone : subjectTone(event);
}
