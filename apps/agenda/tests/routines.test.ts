import { expect, it } from '@jest/globals';
import { dayOf, daysFrom } from '../src/calendar/dates';
import type { CalendarEvent } from '../src/calendar/model';
import { groupByDay, type Occurrence } from '../src/calendar/occurrences';
import { routinesLast } from '../src/calendar/routines';
import { at, meeting } from './samples';

function timeOf(title: string, day: number, hour: number): Occurrence {
  const event: CalendarEvent = { ...meeting, id: `${title} ${day}`, title };
  return {
    key: event.id,
    event,
    index: 0,
    start: at(day, hour),
    end: at(day, hour + 1),
    done: false,
  };
}

it('puts what happens on most days of a week after what is particular to one', () => {
  const week = daysFrom(dayOf(at(24, 0)), 7);
  const daily = [24, 25, 26, 27, 28].map((day) => timeOf('Diario', day, 7));
  const some = [24, 26].map((day) => timeOf('Gimnasio', day, 6));
  const once = timeOf('Dentista', 26, 15);

  const byDay = groupByDay([...some, ...daily, once], week);
  const wednesday = routinesLast(week, byDay).get(week[2]!);

  expect(wednesday?.map(({ event }) => event.title)).toEqual(['Gimnasio', 'Dentista', 'Diario']);
});
