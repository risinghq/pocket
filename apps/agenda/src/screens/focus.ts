import type { Day } from '../calendar/dates';

/** The day every view is on. */
export type Focus = {
  day: Day;
  /** Whether the view moved ahead to reach it. */
  forward: boolean;
};
