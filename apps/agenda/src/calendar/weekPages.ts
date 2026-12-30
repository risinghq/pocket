import { addDays, daysFrom, isWeekend, weekOf, type Day } from './dates';
import type { Settings } from './model';

type WeekSettings = Pick<Settings, 'weekStart' | 'fullWeek'>;

const monday = 1;

/**
 * The days the week view shows at once with `day` among them: Monday to Friday,
 * or the Saturday and Sunday after them. A full week is one page.
 */
export function weekPage(day: Day, { weekStart, fullWeek }: WeekSettings): Day[] {
  if (fullWeek) return daysFrom(weekOf(day, weekStart), 7);

  const first = weekOf(day, monday);
  return isWeekend(day) ? daysFrom(addDays(first, 5), 2) : daysFrom(first, 5);
}

/** The page after `page`, or the one before it. A weekend that is not `used` is passed over. */
export function pageBeside(
  page: readonly Day[],
  step: 1 | -1,
  settings: WeekSettings,
  used: (weekend: readonly Day[]) => boolean
): Day[] {
  const edge = step === 1 ? page.at(-1)! : page[0]!;
  const beside = weekPage(addDays(edge, step), settings);

  const isEmptyWeekend = beside.every(isWeekend) && !used(beside);
  return isEmptyWeekend ? pageBeside(beside, step, settings, used) : beside;
}
