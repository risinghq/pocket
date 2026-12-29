import type { Day } from '../calendar/dates';
import type { Span } from '../calendar/drag';
import { hourHeight } from '../layout';
import { minutesIn, type HourScale } from './hourScale';

export type BlockFrame = { top: number; height: number };

/** Where a day's column draws an event. One that crosses midnight shows on each day only its part. */
export function blockFrame(scale: HourScale, day: Day, span: Span): BlockFrame {
  const { from, to } = minutesIn(day, span);
  const top = scale.yAt(from);

  return { top, height: Math.max(scale.yAt(to) - top, hourHeight / 2) };
}
