import { space } from '@rising/ui';

/** The room between a screen's content and the edges of the phone. */
export const pageMargin = space.md;

/** The height of the bar that floats over the bottom of every view. */
export const barHeight = 56;

/** The column of hours beside the time grid. */
export const hoursWidth = 52;

/** Whether this many columns of days leave each too thin for whole titles. The two of a weekend do not. */
export function areNarrow(columns: number): boolean {
  return columns > 2;
}
