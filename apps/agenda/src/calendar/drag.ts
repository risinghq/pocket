import { addDays, atMinute, dayOf, minute, minuteOfDay } from './dates';

export type Span = { start: number; end: number };

/** What the finger holds of an event: all of it, or one of its ends. */
export type Grip = 'whole' | 'start' | 'end';

/** How far the finger went, in days across and in minutes down. */
export type Travel = { days: number; minutes: number };

const minutesInDay = 24 * 60;

/** A dragged time lands on a quarter of an hour. */
const step = 15;

/** The minute of the day a time slides to. One that barely moves stays where it is. */
function slid(from: number, minutes: number): number {
  if (Math.abs(minutes) < step / 2) return from;

  const landed = Math.round((from + minutes) / step) * step;
  return Math.min(Math.max(landed, 0), minutesInDay);
}

function movedStart({ start, end }: Span, minutes: number): Span {
  const landed = atMinute(dayOf(start), slid(minuteOfDay(start), minutes));
  return { start: Math.min(landed, end - step * minute), end };
}

/** Its day is the one the event ends on, so an end at midnight is minute 1440 of the day before. */
function movedEnd({ start, end }: Span, minutes: number): Span {
  const day = dayOf(Math.max(start, end - 1));
  const from = end === addDays(day, 1) ? minutesInDay : minuteOfDay(end);

  return { start, end: Math.max(atMinute(day, slid(from, minutes)), start + step * minute) };
}

function moved({ start, end }: Span, { days, minutes }: Travel): Span {
  const landed = Math.min(slid(minuteOfDay(start), minutes), minutesInDay - step);
  const there = atMinute(addDays(dayOf(start), days), landed);

  return { start: there, end: there + (end - start) };
}

/** Where a span is once the finger has dragged it. Its ends stay within their day. */
export function dragged(span: Span, grip: Grip, travel: Travel): Span {
  const still = Math.abs(travel.minutes) < step / 2;

  if (grip === 'whole') return moved(span, travel);
  if (still) return span;
  return grip === 'start' ? movedStart(span, travel.minutes) : movedEnd(span, travel.minutes);
}
