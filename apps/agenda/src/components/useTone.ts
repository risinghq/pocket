import type { Tone } from '@rising/ui';
import type { CalendarEvent } from '../calendar/model';
import { useAgenda } from '../data/AgendaProvider';

/** The color of an event, which is its calendar's. */
export function useTone({ calendarId }: Pick<CalendarEvent, 'calendarId'>): Tone {
  const { agenda } = useAgenda();
  const calendars = [...agenda.calendars, ...agenda.phone.calendars];

  return calendars.find(({ id }) => id === calendarId)?.tone ?? 'grey';
}
