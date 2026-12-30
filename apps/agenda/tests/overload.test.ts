import { describe, expect, it } from '@jest/globals';
import type { Agenda, CalendarEvent, PhoneCalendar } from '../src/calendar/model';
import { calendarsToSetAside, comingEvents } from '../src/calendar/overload';
import { repeating } from '../src/calendar/repeat';
import { defaultSettings } from '../src/data/store';
import { at, meeting, now } from './samples';

function calendar(id: string, change: Partial<PhoneCalendar> = {}): PhoneCalendar {
  const base = { name: id, tone: 'blue', show: 'always', main: false } as const;
  return { ...base, id, writable: true, editable: false, ...change };
}

/** `count` events of an hour in one calendar, every day from Monday to Friday. */
function weekdays(calendarId: string, count: number): CalendarEvent[] {
  return Array.from({ length: count }, (_, index) => ({
    ...meeting,
    id: `${calendarId} ${index}`,
    calendarId,
    start: at(24, 8 + index),
    end: at(24, 9 + index),
    repeat: repeating('week', { weekdays: [1, 2, 3, 4, 5] }),
  }));
}

function agendaOf(calendars: PhoneCalendar[], events: CalendarEvent[]): Agenda {
  const phone = { connected: true, calendars, events };
  return { calendars: [], events: [], marks: [], settings: defaultSettings, phone };
}

function namesAside(agenda: Agenda): string[] {
  return calendarsToSetAside(agenda, now).map(({ name }) => name);
}

describe('a full month', () => {
  it('sets aside the calendar the person cannot change before a fuller one', () => {
    const calendars = [
      calendar('mine', { main: true }),
      calendar('team'),
      calendar('room', { writable: false }),
    ];
    const events = [...weekdays('mine', 1), ...weekdays('team', 2), ...weekdays('room', 1)];

    expect(namesAside(agendaOf(calendars, events))).toEqual(['room']);
  });

  it('sets aside as many as it takes', () => {
    const calendars = [
      calendar('mine', { main: true }),
      calendar('team', { writable: false }),
      calendar('room', { writable: false }),
    ];
    const events = [...weekdays('mine', 1), ...weekdays('team', 4), ...weekdays('room', 4)];

    expect(namesAside(agendaOf(calendars, events)).sort()).toEqual(['room', 'team']);
  });

  it('keeps the classes of a person in view, and sets aside more than one could attend', () => {
    const calendars = [calendar('classes'), calendar('team')];
    const classes = weekdays('classes', 4);

    expect(namesAside(agendaOf(calendars, classes))).toEqual([]);
    expect(namesAside(agendaOf(calendars, [...classes, ...weekdays('team', 12)]))).toEqual([
      'team',
    ]);
  });

  it('leaves alone a month that can be read, and the main calendar of an account', () => {
    const main = calendar('mine', { main: true });

    expect(namesAside(agendaOf([calendar('team')], weekdays('team', 3)))).toEqual([]);
    expect(namesAside(agendaOf([main], weekdays('mine', 6)))).toEqual([]);
  });

  it('counts the events of the coming four weeks by calendar', () => {
    const agenda = agendaOf([calendar('team')], weekdays('team', 1));

    expect(comingEvents(agenda, now)).toEqual(new Map([['team', 20]]));
  });
});
