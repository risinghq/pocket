import { describe, expect, it } from '@jest/globals';
import { repeatLabel } from '../src/calendar/format';
import type { CalendarEvent, EventDraft, Repeat } from '../src/calendar/model';
import { occurrencesIn, type Occurrence } from '../src/calendar/occurrences';
import { repeating } from '../src/calendar/repeat';
import { onSeries, scopesOf } from '../src/calendar/series';
import { fieldsOf, settle, withStart, withWeekdays } from '../src/form/fields';
import { at, meeting } from './samples';

const [monday, tuesday, wednesday, thursday, friday] = [1, 2, 3, 4, 5];

/** A Wednesday in August 2026, where the days below fall on a week from Monday 3. */
const first = 5;

function series(repeat: Repeat, day = first): CalendarEvent {
  return { ...meeting, id: 'e', start: at(day, 15), end: at(day, 16), repeat };
}

function occurrencesOf(event: CalendarEvent, from = at(1, 0), to = at(32, 0)): Occurrence[] {
  return occurrencesIn({ events: [event], marks: [] }, from, to);
}

function datesOf(event: CalendarEvent, from?: number): number[] {
  return occurrencesOf(event, from).map(({ start }) => new Date(start).getDate());
}

/** What the form saves once an occurrence moves to another day of August. */
function moved(occurrence: Occurrence, day: number): EventDraft {
  return settle(withStart(fieldsOf(occurrence), at(day, 15)));
}

const mondaysAndWednesdays = repeating('week', { weekdays: [monday, wednesday] });

describe('a repeat on several weekdays', () => {
  it('starts on its first day and takes every chosen day after it', () => {
    expect(datesOf(series(mondaysAndWednesdays))).toEqual([5, 10, 12, 17, 19, 24, 26, 31]);
  });

  it('counts whole weeks from Monday when it passes some over', () => {
    expect(datesOf(series({ ...mondaysAndWednesdays, interval: 2 }))).toEqual([5, 17, 19, 31]);
  });

  it('gives the same number to a day wherever the search begins', () => {
    const [found] = occurrencesOf(series(mondaysAndWednesdays), at(24, 0));

    expect(found).toMatchObject({ index: 5, start: at(24, 15) });
  });

  it('stops after its count, and after its last day', () => {
    expect(datesOf(series({ ...mondaysAndWednesdays, count: 3 }))).toEqual([5, 10, 12]);
    expect(datesOf(series({ ...mondaysAndWednesdays, until: at(17, 0) }))).toEqual([5, 10, 12, 17]);
  });
});

describe('a change to one of several weekdays', () => {
  const event = series(mondaysAndWednesdays);
  const [, onMonday, onWednesday] = occurrencesOf(event);

  it('can stay on that day alone', () => {
    expect(scopesOf(onMonday!, moved(onMonday!, 11))).toEqual(['one', 'following', 'all']);
  });

  it('moves only that weekday through the series', () => {
    const draft = onSeries(moved(onMonday!, 11), event, onMonday!);
    expect(datesOf({ ...event, ...draft })).toEqual([5, 11, 12, 18, 19, 25, 26]);
  });

  it('moves the start of the series along with its own weekday', () => {
    const draft = onSeries(moved(onWednesday!, 13), event, onWednesday!);
    expect(datesOf({ ...event, ...draft })).toEqual([6, 10, 13, 17, 20, 24, 27, 31]);
  });

  it('starts the series on a day it still has when its first weekday is dropped', () => {
    const fields = withWeekdays(fieldsOf(onMonday!), [monday, friday]);
    const draft = onSeries(settle(fields), event, onMonday!);

    expect(datesOf({ ...event, ...draft })).toEqual([7, 10, 14, 17, 21, 24, 28, 31]);
  });
});

describe('the weekdays of the form', () => {
  const [opened] = occurrencesOf(series(repeating('week')));

  it('move the start when its own is dropped, and keep at least one', () => {
    const fields = withWeekdays(fieldsOf(opened!), [monday, tuesday]);

    expect(settle(fields)).toMatchObject({
      start: at(10, 15),
      end: at(10, 16),
      repeat: { weekdays: [monday, tuesday] },
    });
    expect(withWeekdays(fields, [])).toBe(fields);
  });

  it('are left out of a repeat that has one, and of one that is not by week', () => {
    const fields = withWeekdays(fieldsOf(opened!), [wednesday, thursday]);

    expect(settle(withWeekdays(fields, [wednesday])).repeat).toEqual(repeating('week'));
    expect(settle({ ...fields, repeat: { ...fields.repeat!, every: 'month' } }).repeat).toEqual(
      repeating('month')
    );
  });
});

describe('repeatLabel', () => {
  it.each<[string, Repeat]>([
    ['Cada semana: lun y mié', mondaysAndWednesdays],
    [
      'Cada 2 semanas: lun, mar y jue, 5 veces',
      repeating('week', {
        interval: 2,
        weekdays: [monday, tuesday, thursday],
        count: 5,
      }),
    ],
    ['De lunes a viernes', repeating('week', { weekdays: [1, 2, 3, 4, 5] })],
    ['Cada día, hasta el 17 de ago de 2026', repeating('day', { until: at(17, 0) })],
  ])('says %s', (label, repeat) => {
    expect(repeatLabel(repeat)).toBe(label);
  });
});
