import type { Day } from './dates';
import type { Occurrence } from './occurrences';

/** An event on this many days of a week is the same news every day. */
const routineDays = 5;

/**
 * The occurrences of each day of a week, with what happens nearly every day
 * after what is particular to that day. A day of the month then spends its few
 * places on the second. It goes by title, since the phone gives each time of a
 * series as an event of its own.
 */
export function routinesLast(
  week: readonly Day[],
  byDay: ReadonlyMap<Day, readonly Occurrence[]>
): ReadonlyMap<Day, readonly Occurrence[]> {
  const daysWith = new Map<string, number>();

  for (const day of week) {
    const titles = new Set(byDay.get(day)?.map(({ event }) => event.title));
    for (const title of titles) daysWith.set(title, (daysWith.get(title) ?? 0) + 1);
  }

  const isRoutine = ({ event }: Occurrence) => (daysWith.get(event.title) ?? 0) >= routineDays;

  return new Map(
    week.map((day) => {
      const items = byDay.get(day) ?? [];
      return [day, [...items.filter((item) => !isRoutine(item)), ...items.filter(isRoutine)]];
    })
  );
}
