import { describe, expect, it } from '@jest/globals';
import { dragged, type Grip, type Travel } from '../src/calendar/drag';
import type { CalendarEvent } from '../src/calendar/model';
import { occurrencesIn } from '../src/calendar/occurrences';
import { repeating } from '../src/calendar/repeat';
import { movedDraft } from '../src/form/fields';
import { at, meeting } from './samples';

function firstOf(event: CalendarEvent) {
  return occurrencesIn({ events: [event], marks: [] }, at(20, 0), at(31, 0))[0]!;
}

const span = { start: at(27, 15), end: at(27, 16) };

describe('a dragged event', () => {
  it.each<[string, Grip, Travel, { start: number; end: number }]>([
    [
      'lands on a quarter of an hour',
      'whole',
      { days: 0, minutes: 37 },
      { start: at(27, 15, 30), end: at(27, 16, 30) },
    ],
    [
      'crosses to another day at the same time',
      'whole',
      { days: -2, minutes: 5 },
      { start: at(25, 15), end: at(25, 16) },
    ],
    [
      'starts no later than its day',
      'whole',
      { days: 0, minutes: 900 },
      { start: at(27, 23, 45), end: at(28, 0, 45) },
    ],
    [
      'keeps a quarter of an hour when its start passes its end',
      'start',
      { days: 0, minutes: 120 },
      { start: at(27, 15, 45), end: at(27, 16) },
    ],
    [
      'can last until midnight',
      'end',
      { days: 0, minutes: 900 },
      { start: at(27, 15), end: at(28, 0) },
    ],
  ])('%s', (_, grip, travel, landed) => {
    expect(dragged(span, grip, travel)).toEqual(landed);
  });

  it('keeps a time off the quarter until it moves', () => {
    const odd = { start: at(27, 15, 10), end: at(27, 16) };

    expect(dragged(odd, 'whole', { days: 1, minutes: 3 }).start).toBe(at(28, 15, 10));
    expect(dragged(odd, 'whole', { days: 0, minutes: 20 }).start).toBe(at(27, 15, 30));
  });

  it('shortens from midnight, which belongs to the day before', () => {
    const late = { start: at(27, 22), end: at(28, 0) };
    expect(dragged(late, 'end', { days: 0, minutes: -60 }).end).toBe(at(27, 23));
  });
});

describe('the draft of a dragged event', () => {
  it('keeps the zone of the event', () => {
    const event = { ...meeting, id: 'a', zone: 'Europe/Madrid' };
    const landed = { start: at(28, 18), end: at(28, 19) };

    expect(movedDraft(firstOf(event), landed)).toMatchObject({ ...landed, zone: 'Europe/Madrid' });
  });

  it('takes the weekday of its repeat along', () => {
    // Thursday and Friday, to Wednesday and Friday.
    const event = { ...meeting, id: 'a', repeat: { ...repeating('week'), weekdays: [4, 5] } };
    const draft = movedDraft(firstOf(event as CalendarEvent), {
      start: at(26, 15),
      end: at(26, 16),
    });

    expect(draft.repeat?.weekdays).toEqual([3, 5]);
  });
});
