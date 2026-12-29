import { afterEach, describe, expect, it } from '@jest/globals';
import { addDays, dayOf, weeksOf } from '../src/calendar/dates';
import { rangeLabel } from '../src/calendar/format';
import type { CalendarEvent, Repeat } from '../src/calendar/model';
import { occurrencesIn, upcomingReminders } from '../src/calendar/occurrences';
import { repeating } from '../src/calendar/repeat';
import { onSeries } from '../src/calendar/series';
import { lastDay, newFields, settle, withEndDay, withEndTime } from '../src/form/fields';
import { at, meeting } from './samples';

const zone = process.env.TZ;

afterEach(() => {
  process.env.TZ = zone;
});

describe('the end of an event', () => {
  it('stays on its day while the wheels pass through the start', () => {
    const fields = newFields(at(26, 10), 'work');

    const shorter = withEndTime(withEndTime(fields, 10 * 60), 10 * 60 + 30);
    expect(shorter.end).toBe(at(26, 10, 30));

    expect(withEndTime(fields, 9 * 60).end).toBe(at(27, 9));
  });

  it('at midnight adds no day to an event that becomes all-day', () => {
    const fields = { ...newFields(at(26, 22), 'work'), end: at(27, 0), allDay: true };
    expect(settle(fields)).toMatchObject({ start: at(26, 0), end: at(27, 0) });

    const longer = withEndDay(fields, at(28, 0));
    expect(lastDay(longer)).toBe(at(28, 0));
    expect(settle(longer).end).toBe(at(29, 0));
  });

  it('names its day when the event lasts a day or more', () => {
    expect(rangeLabel(at(28, 10), at(30, 12))).toBe('10:00 a. m. – 30 de ago, 12:00 p. m.');
    expect(rangeLabel(at(28, 23), at(29, 1))).toBe('11:00 p. m. – 1:00 a. m.');
  });
});

describe('the reminders of an event that becomes all-day', () => {
  it.each([
    ['turn into the usual one', [10, 60], [-540]],
    ['stay when they suit it', [-540, 900], [-540, 900]],
    ['stay when only the phone has them', [420], [420]],
    ['stay off', [], []],
  ])('%s', (_, reminders, settled) => {
    const fields = { ...newFields(at(26, 10), 'work'), reminders, allDay: true };
    expect(settle(fields).reminders).toEqual(settled);
  });
});

function day([year, month, date]: number[], hours = 15): number {
  return new Date(year!, month!, date, hours).getTime();
}

describe('moving one occurrence of a series', () => {
  type Case = [string, Repeat['every'], number[], number[]];

  it.each<Case>([
    ['a month to another', 'month', [2026, 0, 10], [2026, 2, 10]],
    ['the end of a short month', 'month', [2026, 0, 31], [2026, 1, 15]],
    ['a year to another month', 'year', [2023, 2, 10], [2024, 1, 20]],
    ['only the time', 'month', [2026, 0, 31], [2026, 1, 28]],
  ])('lands on the chosen date: %s', (_, every, first, chosen) => {
    const event: CalendarEvent = {
      ...meeting,
      id: 'e',
      start: day(first),
      end: day(first, 16),
      repeat: repeating(every),
    };
    const found = occurrencesIn({ events: [event], marks: [] }, event.start, day([2027, 0, 1]));

    const draft = { ...event, start: day(chosen, 17), end: day(chosen, 18) };
    const moved = { ...event, ...onSeries(draft, event, found[1]!) };

    const starts = occurrencesIn(
      { events: [moved], marks: [] },
      moved.start,
      day([2027, 0, 1])
    ).map(({ start }) => start);
    expect(starts[1]).toBe(day(chosen, 17));
  });
});

describe('a clock that changes', () => {
  it('at midnight still gives every day its first moment', () => {
    process.env.TZ = 'America/Santiago';
    const days = weeksOf(new Date(2026, 8, 1).getTime(), 0).flat();
    expect(days).toEqual(days.map(dayOf));

    const change = dayOf(new Date(2026, 8, 6, 12).getTime());
    const holiday: CalendarEvent = {
      ...meeting,
      id: 'e',
      allDay: true,
      start: addDays(change, 1),
      end: addDays(change, 2),
    };
    expect(occurrencesIn({ events: [holiday], marks: [] }, change, addDays(change, 1))).toEqual([]);
  });

  it('leaves an all-day reminder at 9:00', () => {
    process.env.TZ = 'America/New_York';
    const change = new Date(2026, 2, 8).getTime();
    const event = {
      ...meeting,
      id: 'e',
      allDay: true,
      start: change,
      end: addDays(change, 1),
      reminders: [-540],
    };

    const [reminder] = upcomingReminders({ events: [event], marks: [] }, change, 1);
    expect(reminder?.at).toBe(new Date(2026, 2, 8, 9).getTime());
  });
});
