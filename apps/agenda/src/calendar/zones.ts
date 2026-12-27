import {
  atMinute,
  dayOf,
  fromUtcDay,
  hour,
  minute,
  minuteOfDay,
  toUtcDay,
  type Day,
} from './dates';

/** A name of the IANA database, such as "America/Lima". */
export type Zone = string;

/** What a calendar and a clock on the wall read. */
export interface WallTime {
  day: Day;
  minutes: number;
}

const formatters = new Map<Zone, Intl.DateTimeFormat | null>();

function formatterOf(zone: Zone): Intl.DateTimeFormat | null {
  const known = formatters.get(zone);
  if (known !== undefined) return known;

  const formatter = newFormatter(zone);
  formatters.set(zone, formatter);
  return formatter;
}

/** Null for a zone this phone's data does not have. */
function newFormatter(timeZone: Zone): Intl.DateTimeFormat | null {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    });
  } catch {
    return null;
  }
}

/** How far a zone's clock is ahead of UTC. A zone the phone does not know reads as the phone's. */
function readOffset(zone: Zone, at: number): number {
  const formatter = formatterOf(zone);
  if (!formatter) return -new Date(at).getTimezoneOffset() * minute;

  const fields = new Map(formatter.formatToParts(at).map(({ type, value }) => [type, +value]));
  const field = (name: Intl.DateTimeFormatPartTypes) => fields.get(name) ?? 0;

  const wall = Date.UTC(
    field('year'),
    field('month') - 1,
    field('day'),
    // Some versions of Intl write midnight as 24.
    field('hour') % 24,
    field('minute'),
    field('second')
  );
  return wall - Math.floor(at / 1000) * 1000;
}

const week = 7 * 24 * hour;
const offsets = new Map<string, number>();

function offsetAtWeek(zone: Zone, index: number): number {
  const key = `${zone}:${index}`;
  const offset = offsets.get(key) ?? readOffset(zone, index * week);

  offsets.set(key, offset);
  return offset;
}

/**
 * Asks Intl, which is slow, only at the edges of a week. No zone changes its
 * clock and changes it back within one.
 */
function offsetAt(zone: Zone, at: number): number {
  const index = Math.floor(at / week);
  const offset = offsetAtWeek(zone, index);

  return offset === offsetAtWeek(zone, index + 1) ? offset : readOffset(zone, at);
}

/** What a zone's clock reads at a moment. Without a zone, the phone's clock. */
export function wallTimeAt(zone: Zone | null, at: number): WallTime {
  if (!zone) return { day: dayOf(at), minutes: minuteOfDay(at) };

  const wall = at + offsetAt(zone, at);
  const utcDay = Math.floor(wall / (24 * hour)) * 24 * hour;
  return { day: fromUtcDay(utcDay), minutes: Math.floor((wall - utcDay) / minute) };
}

/**
 * The moment a zone's clock reads `day` and `minutes`. As `Date` does, it takes
 * the first of two equal times, and moves a time the clock skips forward.
 */
export function momentAt(zone: Zone | null, { day, minutes }: WallTime): number {
  if (!zone) return atMinute(day, minutes);

  const wall = toUtcDay(day) + minutes * minute;
  const before = wall - offsetAt(zone, wall - 24 * hour);
  const after = wall - offsetAt(zone, wall + 24 * hour);

  const readsAfter = after + offsetAt(zone, after) === wall;
  const readsBefore = before + offsetAt(zone, before) === wall;
  return readsAfter && !readsBefore ? after : before;
}

/** A moment a zone moves its clock, and how far ahead of UTC it is before and after. */
export interface ClockChange {
  at: number;
  before: number;
  after: number;
}

/** How far a zone's clock is ahead of UTC at `from`, and its changes until `to`, in order. */
export function clockOf(zone: Zone, from: number, to: number) {
  const changes: ClockChange[] = [];

  for (let at = from; at < to; at += week) {
    const before = offsetAt(zone, at);
    const after = offsetAt(zone, at + week);
    if (before !== after) changes.push({ at: changeWithin(zone, at), before, after });
  }

  return { offset: offsetAt(zone, from), changes };
}

/** The minute a zone changes its clock in the week from `from`. */
function changeWithin(zone: Zone, from: number): number {
  const before = offsetAt(zone, from);
  let [last, next] = [Math.floor(from / minute), Math.ceil((from + week) / minute)];

  while (next - last > 1) {
    const middle = Math.floor((last + next) / 2);

    if (offsetAt(zone, middle * minute) === before) last = middle;
    else next = middle;
  }

  return next * minute;
}

/** The zone the phone is in now. */
export function phoneZone(): Zone {
  return new Intl.DateTimeFormat().resolvedOptions().timeZone;
}
