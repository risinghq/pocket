import { describe, expect, it } from '@jest/globals';
import { cities, searchCities } from '../src/calendar/cities';
import { hour } from '../src/calendar/dates';
import type { CalendarEvent } from '../src/calendar/model';
import { occurrencesIn } from '../src/calendar/occurrences';
import { repeating } from '../src/calendar/repeat';
import { onSeries } from '../src/calendar/series';
import { momentAt, wallTimeAt } from '../src/calendar/zones';
import { fieldsOf, newFields, settle } from '../src/form/fields';
import { at, meeting } from './samples';

function wall(year: number, month: number, date: number, hours: number, minutes = 0) {
  return { day: new Date(year, month - 1, date).getTime(), minutes: hours * 60 + minutes };
}

/** The first two times a weekly event happens. */
function firstTwo(event: CalendarEvent) {
  return occurrencesIn({ events: [event], marks: [] }, event.start, event.start + 8 * 24 * hour);
}

describe('the clock of a zone', () => {
  it.each([
    ['at midnight', 'Asia/Tokyo', wall(2026, 8, 27, 0), '2026-08-26T15:00Z'],
    ['with a part of an hour', 'Asia/Calcutta', wall(2026, 8, 27, 9), '2026-08-27T03:30Z'],
    ['before its summer time', 'Europe/Madrid', wall(2026, 3, 28, 9), '2026-03-28T08:00Z'],
    ['in the week of the change', 'Europe/Madrid', wall(2026, 3, 29, 9), '2026-03-29T07:00Z'],
    [
      'at a time that comes twice',
      'America/New_York',
      wall(2026, 11, 1, 1, 30),
      '2026-11-01T05:30Z',
    ],
  ])('reads a moment %s', (_, zone, time, moment) => {
    expect(new Date(momentAt(zone, time))).toEqual(new Date(moment));
    expect(wallTimeAt(zone, Date.parse(moment))).toEqual(time);
  });

  it('moves a time it skips forward', () => {
    const skipped = momentAt('America/New_York', wall(2026, 3, 8, 2, 30));

    expect(new Date(skipped)).toEqual(new Date('2026-03-08T07:30Z'));
  });

  it('is known for every city offered', () => {
    for (const { zone } of cities) {
      expect(() => new Intl.DateTimeFormat('en-US', { timeZone: zone })).not.toThrow();
    }
  });
});

describe('an event of another zone', () => {
  const madrid = 'Europe/Madrid';
  const start = momentAt(madrid, wall(2026, 10, 20, 9));
  const weekly: CalendarEvent = {
    ...meeting,
    id: 'e',
    zone: madrid,
    start,
    end: start + hour,
    repeat: repeating('week'),
  };

  it('repeats at the same time on its own clock', () => {
    // Madrid leaves summer time on 25 October, and Lima has none.
    const hours = firstTwo(weekly).map((item) => new Date(item.start).getHours());

    expect(hours).toEqual([2, 3]);
  });

  it('keeps its series in place when a later day is saved unmoved', () => {
    const [, second] = firstTwo(weekly);

    expect(onSeries(settle(fieldsOf(second!)), weekly, second!)).toMatchObject({
      start: weekly.start,
      end: weekly.end,
    });
  });

  it('keeps the time the person chose when the zone changes', () => {
    const fields = { ...newFields(at(27, 9), 'work'), zone: 'Asia/Tokyo' };
    const { start: moment, zone } = settle(fields);

    expect(zone).toBe('Asia/Tokyo');
    expect(new Date(moment)).toEqual(new Date('2026-08-27T00:00Z'));
  });
});

describe('searchCities', () => {
  it('finds a city by itself or by its country, without accents', () => {
    expect(searchCities('tokio').map(({ zone }) => zone)).toEqual(['Asia/Tokyo']);
    expect(searchCities('peru').map(({ name }) => name)).toEqual(['Lima']);
    expect(searchCities('ima')).toEqual([]);
  });
});
