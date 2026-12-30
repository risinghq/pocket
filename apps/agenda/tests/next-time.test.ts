import { expect, it } from '@jest/globals';
import { nextTimeLabel } from '../src/calendar/format';
import type { CalendarEvent } from '../src/calendar/model';
import { at, meeting } from './samples';

function labelOf(start: number, end: number, now: number, change: Partial<CalendarEvent> = {}) {
  const event: CalendarEvent = { ...meeting, id: 'one', start, end, ...change };
  return nextTimeLabel({ key: 'one', event, index: 0, start, end, done: false }, now);
}

it('says when a coming event starts, and when it ends once it has started', () => {
  expect(labelOf(at(26, 11, 30), at(26, 13), at(26, 9))).toBe('11:30 a. m.');
  expect(labelOf(at(26, 11, 30), at(26, 13), at(26, 12))).toBe('Hasta la 1:00 p. m.');
  expect(labelOf(at(26, 11), at(26, 12, 15), at(26, 11))).toBe('Hasta las 12:15 p. m.');
  expect(labelOf(at(26, 20), at(28, 10), at(26, 21))).toBe('Hasta el 28 de ago');
});

it('keeps the days of an event without hours', () => {
  expect(labelOf(at(26, 0), at(28, 0), at(26, 9), { allDay: true })).toBe('Todo el día, 2 días');
});
