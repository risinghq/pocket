import { addDays, addMonths, dayInMonth, daysBetween, monthOf, type Day } from './dates';
import type { CalendarEvent, EventDraft, Repeat } from './model';
import type { Occurrence } from './occurrences';
import {
  firstOn,
  hasRhythmOf,
  movedRepeat,
  settledRepeat,
  weekdayOf,
  weekdaysOf,
  weeksBetween,
} from './repeat';
import { momentAt, wallTimeAt } from './zones';

/**
 * The first day of a series whose occurrence moves to `day`. In a series by
 * month or year, that is `day`'s date in the first month, or the last date of a
 * month too short for it. Each day is one of the event's zone.
 */
function firstDay(event: CalendarEvent, { index, start }: Occurrence, day: Day): Day {
  const { repeat, zone } = event;
  const first = wallTimeAt(zone, event.start).day;
  const from = wallTimeAt(zone, start).day;
  const moved = daysBetween(from, day);

  // The 31st shows as the 28th in February, so an unmoved date is not read back.
  if (!repeat || moved === 0) return first;
  if (repeat.weekdays.length > 0) return firstOfSeveral(repeat, first, { from, to: day });
  if (repeat.every === 'day' || repeat.every === 'week') return addDays(first, moved);

  const months = index * repeat.interval * (repeat.every === 'year' ? 12 : 1);
  return dayInMonth(day, addMonths(monthOf(day), -months));
}

/**
 * The first day of a series on several weekdays. It moves with an occurrence of
 * its own weekday. One of another weekday moves it only by whole weeks.
 */
function firstOfSeveral(
  { weekdays }: Repeat,
  first: Day,
  { from, to }: { from: Day; to: Day }
): Day {
  const ownMoves = weekdayOf(first) === weekdayOf(from) && !weekdays.includes(weekdayOf(to));
  return addDays(first, ownMoves ? daysBetween(from, to) : 7 * weeksBetween(from, to));
}

/** How much of a series a change reaches from the occurrence it is made on. */
export type Scope = 'one' | 'following' | 'all';

/** The repeat an occurrence has once it moves to the day of a draft, when nothing else changes in it. */
function movedAlong(draft: EventDraft, { event, start }: Occurrence): Repeat | null {
  if (!event.repeat) return null;

  const from = wallTimeAt(event.zone, start).day;
  const to = wallTimeAt(draft.zone, draft.start).day;
  return settledRepeat(movedRepeat(event.repeat, from, to), to);
}

function keepsRepeat(draft: EventDraft, occurrence: Occurrence): boolean {
  const moved = movedAlong(draft, occurrence);

  return (
    hasRhythmOf(draft.repeat, moved) &&
    draft.repeat?.count === moved?.count &&
    draft.repeat?.until === moved?.until
  );
}

/**
 * The scopes a person can choose for a change, or for a deletion without a
 * `draft`. A new repeat cannot belong to a single day, and a birthday is one
 * date whatever the year.
 */
export function scopesOf(occurrence: Occurrence, draft?: EventDraft): Scope[] {
  const { event, index } = occurrence;
  if (!event.repeat || event.kind === 'birthday') return ['all'];

  const scopes: Scope[] = !draft || keepsRepeat(draft, occurrence) ? ['one'] : [];
  if (index > 0) scopes.push('following');

  return [...scopes, 'all'];
}

/**
 * The series that starts at occurrence `index` once the ones before it are
 * apart. A count left as it was covers the whole series, so those before it are
 * taken off.
 */
export function followingDraft(draft: EventDraft, occurrence: Occurrence): EventDraft {
  const { repeat } = draft;
  if (!repeat?.count || !hasRhythmOf(repeat, movedAlong(draft, occurrence))) return draft;

  const count = repeat.count - occurrence.index;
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
  const day = onItsWeekdays(draft.repeat, chosen, firstDay(event, occurrence, chosen));
  const start = draft.allDay ? day : momentAt(draft.zone, { day, minutes });
  const end = draft.allDay
    ? addDays(start, daysBetween(draft.start, draft.end))
    : start + (draft.end - draft.start);

  return { ...draft, start, end, repeat: settledRepeat(draft.repeat, day) };
}

/** The first day from `first` on that a repeat seen on `chosen` falls on. */
function onItsWeekdays(repeat: Repeat, chosen: Day, first: Day): Day {
  if (repeat.every !== 'week') return first;
  return firstOn(weekdaysOf(repeat, chosen), first, repeat.interval);
}
