import { describe, expect, it } from '@jest/globals';
import type { CalendarEvent, Repeat } from '../src/calendar/model';
import type { Occurrence } from '../src/calendar/occurrences';
import { repeating } from '../src/calendar/repeat';
import { followingDraft, scopesOf } from '../src/calendar/series';
import { at, meeting } from './samples';

const weekly = repeating('week');

function occurrenceOf(change: Partial<CalendarEvent>, index: number): Occurrence {
  const event = { ...meeting, id: 'e', ...change };
  return { key: `e:${index}`, event, index, start: at(27, 15), end: at(27, 16), done: false };
}

describe('scopesOf', () => {
  it('asks nothing about an event that happens once, or a birthday', () => {
    expect(scopesOf(occurrenceOf({}, 0))).toEqual(['all']);
    expect(
      scopesOf(occurrenceOf({ kind: 'birthday', repeat: { ...weekly, every: 'year' } }, 4))
    ).toEqual(['all']);
  });

  it('leaves out the following days on the first one, where they are the whole series', () => {
    expect(scopesOf(occurrenceOf({ repeat: weekly }, 0))).toEqual(['one', 'all']);
    expect(scopesOf(occurrenceOf({ repeat: weekly }, 1))).toEqual(['one', 'following', 'all']);
  });

  it('does not offer a new repeat for a single day', () => {
    const occurrence = occurrenceOf({ repeat: weekly }, 1);
    const draft = { ...meeting, repeat: { ...weekly, count: 5 } };

    expect(scopesOf(occurrence, draft)).toEqual(['following', 'all']);
  });
});

describe('followingDraft', () => {
  it.each<[string, Repeat, number, Repeat | null]>([
    ['takes the days before off the count', { ...weekly, count: 5 }, 2, { ...weekly, count: 3 }],
    ['does not repeat a single day left', { ...weekly, count: 5 }, 4, null],
    ['goes on without end', weekly, 4, weekly],
  ])('%s', (_, repeat, index, expected) => {
    const draft = { ...meeting, repeat };

    expect(followingDraft(draft, occurrenceOf({ repeat }, index)).repeat).toEqual(expected);
  });

  it('keeps the count given to a new rhythm', () => {
    const daily = repeating('day', { count: 3 });
    const occurrence = occurrenceOf({ repeat: { ...weekly, count: 5 } }, 2);

    expect(followingDraft({ ...meeting, repeat: daily }, occurrence).repeat).toEqual(daily);
  });
});
