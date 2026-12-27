import { addDays, addMonths, dayInMonth, daysBetween, monthOf, type Day } from './dates';
import type { CalendarEvent, EventDraft, Repeat } from './model';
import type { Occurrence } from './occurrences';
import { momentAt, wallTimeAt } from './zones';

/**
 * The first day of a series whose occurrence moves to `day`. In a series by
 * month or year, that is `day`'s date in the first month, or the last date of a
 * month too short for it. Each day is one of the event's zone.
 */
function firstDay(event: CalendarEvent, { index, start }: Occurrence, day: Day): Day {
  const { repeat, zone } = event;
  const first = wallTimeAt(zone, event.start).day;
  const moved = daysBetween(wallTimeAt(zone, start).day, day);

  // The 31st shows as the 28th in February, so an unmoved date is not read back.
  if (!repeat || moved === 0) return first;
  if (repeat.every === 'day' || repeat.every === 'week') return addDays(first, moved);

  const months = index * repeat.interval * (repeat.every === 'year' ? 12 : 1);
  return dayInMonth(day, addMonths(monthOf(day), -months));
}

/** How much of a series a change reaches from the occurrence it is made on. */
export type Scope = 'one' | 'following' | 'all';

function hasRhythmOf(a: Repeat | null, b: Repeat | null): boolean {
  return a?.every === b?.every && a?.interval === b?.interval;
}

/**
 * The scopes a person can choose for a change, or for a deletion without a
 * `draft`. A new repeat cannot belong to a single day, and a birthday is one
 * date whatever the year.
 */
export function scopesOf({ event, index }: Occurrence, draft?: EventDraft): Scope[] {
  if (!event.repeat || event.kind === 'birthday') return ['all'];

  const sameRepeat =
    !draft ||
    (hasRhythmOf(draft.repeat, event.repeat) && draft.repeat?.count === event.repeat.count);
  const scopes: Scope[] = sameRepeat ? ['one'] : [];
  if (index > 0) scopes.push('following');

  return [...scopes, 'all'];
}

/**
 * The series that starts at occurrence `index` once the ones before it are
 * apart. A count covers the whole series, so in the same rhythm those before it
 * are taken off.
 */
export function followingDraft(draft: EventDraft, { event, index }: Occurrence): EventDraft {
  const { repeat } = draft;
  if (!repeat?.count || !hasRhythmOf(repeat, event.repeat)) return draft;

  const count = repeat.count - index;
  return { ...draft, repeat: count > 1 ? { ...repeat, count } : null };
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

  const { day: chosen, minutes } = wallTimeAt(draft.zone, draft.start);
  const day = firstDay(event, occurrence, chosen);
  const start = draft.allDay ? day : momentAt(draft.zone, { day, minutes });
  const end = draft.allDay
    ? addDays(start, daysBetween(draft.start, draft.end))
    : start + (draft.end - draft.start);

  return { ...draft, start, end };
}
