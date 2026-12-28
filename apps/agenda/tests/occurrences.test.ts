import { describe, expect, it } from '@jest/globals';
import { placeInColumns } from '../src/calendar/columns';
import type { CalendarEvent, OccurrenceMark, Repeat } from '../src/calendar/model';
import { occurrencesIn, search, upcomingReminders } from '../src/calendar/occurrences';
import { repeating } from '../src/calendar/repeat';

function at(month: number, day: number, hours = 0, minutes = 0): number {
  return new Date(2026, month - 1, day, hours, minutes).getTime();
}

function eventOf(change: Partial<CalendarEvent>): CalendarEvent {
  return {
    id: 'e',
    kind: 'event',
    title: 'Reunión',
    shortName: '',
    calendarId: 'work',
    start: at(1, 5, 15),
    end: at(1, 5, 16),
    allDay: false,
    zone: null,
    repeat: null,
    reminders: [],
    location: '',
    link: '',
    notes: '',
    guests: [],
    attachments: [],
    busy: true,
    ...change,
  };
}

function agendaOf(events: CalendarEvent[], marks: OccurrenceMark[] = []) {
  return { events, marks };
}

function starts(events: CalendarEvent[], from: number, to: number, marks?: OccurrenceMark[]) {
  return occurrencesIn(agendaOf(events, marks), from, to).map(({ start }) => start);
}

const weekly = repeating('week');

describe('occurrencesIn', () => {
  it.each<[string, Repeat, number[]]>([
    [
      'every week',
      weekly,
      [at(3, 2, 15), at(3, 9, 15), at(3, 16, 15), at(3, 23, 15), at(3, 30, 15)],
    ],
    ['every second week', { ...weekly, interval: 2 }, [at(3, 2, 15), at(3, 16, 15), at(3, 30, 15)]],
    ['a series that ends', { ...weekly, count: 10 }, [at(3, 2, 15), at(3, 9, 15)]],
    ['every month', repeating('month'), [at(3, 5, 15)]],
    ['a rhythm that misses the month', repeating('month', { interval: 3 }), []],
  ])('finds %s', (_, repeat, expected) => {
    expect(starts([eventOf({ repeat })], at(3, 1), at(4, 1))).toEqual(expected);
  });

  it('finds a birthday decades after it began, on the last day of a short February', () => {
    const birthday = eventOf({
      kind: 'birthday',
      allDay: true,
      start: new Date(1960, 1, 29).getTime(),
      end: new Date(1960, 2, 1).getTime(),
      repeat: repeating('year'),
    });

    expect(starts([birthday], at(2, 1), at(3, 1))).toEqual([at(2, 28)]);
  });

  it('includes what began before the span and is still under way', () => {
    const trip = eventOf({ allDay: true, start: at(3, 30), end: at(4, 3) });
    const over = eventOf({ start: at(3, 31, 23), end: at(4, 1) });

    expect(starts([trip, over], at(4, 1), at(4, 2))).toEqual([at(3, 30)]);
  });

  it('leaves out a skipped occurrence and marks a finished one', () => {
    const marks: OccurrenceMark[] = [
      { eventId: 'e', index: 1, mark: 'skipped' },
      { eventId: 'e', index: 2, mark: 'done' },
    ];
    const found = occurrencesIn(
      agendaOf([eventOf({ repeat: weekly })], marks),
      at(1, 1),
      at(1, 27)
    );

    expect(found.map(({ start, done }) => [start, done])).toEqual([
      [at(1, 5, 15), false],
      [at(1, 19, 15), true],
      [at(1, 26, 15), false],
    ]);
  });
});

describe('search', () => {
  it('ignores accents, matches every field, and lists upcoming events first', () => {
    const past = eventOf({ id: 'past', start: at(1, 2, 9), end: at(1, 2, 10) });
    const series = eventOf({ id: 'series', repeat: weekly });
    const dinner = eventOf({ id: 'dinner', title: 'Cena', guests: ['Ana Reunión'] });
    const other = eventOf({ id: 'other', title: 'Dentista' });

    const found = search(agendaOf([past, dinner, series, other]), 'reunion', at(1, 5, 18));

    expect(found.map(({ event, start }) => [event.id, start])).toEqual([
      ['series', at(1, 12, 15)],
      ['dinner', at(1, 5, 15)],
      ['past', at(1, 2, 9)],
    ]);
  });
});

describe('upcomingReminders', () => {
  it('lists the next ones by the moment they sound', () => {
    const meeting = eventOf({ id: 'meeting', reminders: [10, 60] });
    const early = eventOf({ id: 'early', start: at(1, 7, 8), end: at(1, 7, 9), reminders: [2880] });
    const birthday = eventOf({
      id: 'birthday',
      allDay: true,
      start: at(1, 5),
      end: at(1, 6),
      reminders: [-540],
    });
    const quiet = eventOf({ id: 'quiet' });
    const events = [meeting, early, birthday, quiet];
    const list = (now: number, limit = 10) =>
      upcomingReminders(agendaOf(events), now, limit).map((item) => [
        item.occurrence.event.id,
        item.at,
      ]);

    expect(list(at(1, 5, 8, 30))).toEqual([
      ['birthday', at(1, 5, 9)],
      ['meeting', at(1, 5, 14)],
      ['meeting', at(1, 5, 14, 50)],
    ]);
    expect(list(at(1, 5, 7), 1)).toEqual([['early', at(1, 5, 8)]]);
  });

  it('stays quiet about a finished task', () => {
    const task = eventOf({ kind: 'task', reminders: [0] });
    const marks: OccurrenceMark[] = [{ eventId: 'e', index: 0, mark: 'done' }];

    expect(upcomingReminders(agendaOf([task], marks), at(1, 5), 10)).toEqual([]);
  });
});

describe('placeInColumns', () => {
  it('shares the width among events that overlap, and gives the rest all of it', () => {
    const spans: [string, number, number][] = [
      ['a', at(1, 5, 9), at(1, 5, 11)],
      ['b', at(1, 5, 10), at(1, 5, 12)],
      ['c', at(1, 5, 11), at(1, 5, 12)],
      ['d', at(1, 5, 12), at(1, 5, 12, 10)],
      ['e', at(1, 5, 12, 15), at(1, 5, 13)],
      ['f', at(1, 5, 14), at(1, 5, 15)],
    ];
    const events = spans.map(([id, start, end]) => eventOf({ id, start, end }));
    const placed = placeInColumns(occurrencesIn(agendaOf(events), at(1, 5), at(1, 6)));

    expect(
      placed.map(({ occurrence, column, columns }) => [occurrence.event.id, column, columns])
    ).toEqual([
      ['a', 0, 2],
      ['b', 1, 2],
      ['c', 0, 2],
      ['d', 0, 2],
      ['e', 1, 2],
      ['f', 0, 1],
    ]);
  });
});
