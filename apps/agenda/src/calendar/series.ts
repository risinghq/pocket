import {
  addDays,
  addMonths,
  atMinute,
  dayInMonth,
  dayOf,
  daysBetween,
  minuteOfDay,
  monthOf,
  type Day,
} from './dates';
import type { CalendarEvent, EventDraft } from './model';
import type { Occurrence } from './occurrences';

/**
 * The first day of a series whose occurrence moves to `day`. In a series by
 * month or year, that is `day`'s date in the first month, or the last date of a
 * month too short for it.
 */
function firstDay(event: CalendarEvent, { index, start }: Occurrence, day: Day): Day {
  const { repeat } = event;
  const moved = daysBetween(dayOf(start), day);

  // The 31st shows as the 28th in February, so an unmoved date is not read back.
  if (!repeat || moved === 0) return dayOf(event.start);
  if (repeat.every === 'day' || repeat.every === 'week') return addDays(dayOf(event.start), moved);

  const months = index * repeat.interval * (repeat.every === 'year' ? 12 : 1);
  return dayInMonth(day, addMonths(monthOf(day), -months));
}

/**
 * Moves the change made on one occurrence to the start of its series, so the
 * occurrences before it keep their place in the count. When the change ends the
 * repeat, the event stays where that occurrence is.
 */
export function onSeries(
  draft: EventDraft,
  event: CalendarEvent,
  occurrence: Occurrence
): EventDraft {
  if (occurrence.index === 0 || !draft.repeat) return draft;

  const day = firstDay(event, occurrence, dayOf(draft.start));
  const start = draft.allDay ? day : atMinute(day, minuteOfDay(draft.start));
  const end = draft.allDay
    ? addDays(start, daysBetween(draft.start, draft.end))
    : start + (draft.end - draft.start);

  return { ...draft, start, end };
}
