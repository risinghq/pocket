import type { Day } from '../calendar/dates';

/** The day every view is on. */
export type Focus = {
  day: Day;
  /** Whether the view moved ahead to reach it. */
  forward: boolean;
  /** The start of the event a search found, which its day opens at. */
  found?: number;
};
