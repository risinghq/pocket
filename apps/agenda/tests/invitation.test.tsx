import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { screen, userEvent, waitFor } from '@testing-library/react-native';
import { File } from 'expo-file-system';
import { Alert } from 'react-native';
import { hour } from '../src/calendar/dates';
import { invitationOf } from '../src/calendar/invitation';
import type { CalendarEvent } from '../src/calendar/model';
import { repeating } from '../src/calendar/repeat';
import { Shell } from '../src/Shell';
import { recorderOf } from './native';
import { freshStore, renderWith } from './render';
import { at, meeting, now } from './samples';

const sharing = recorderOf<'shareAsync'>('expo-sharing', 'SharingNativeModule');

const event: CalendarEvent = { ...meeting, id: 'e' };

/** The lines of an invitation, with the folded ones joined again. */
function linesOf(sent: CalendarEvent, marks: Parameters<typeof invitationOf>[1] = []): string[] {
  return invitationOf(sent, marks, { now }).replaceAll('\r\n ', '').split('\r\n');
}

describe('an invitation', () => {
  it('gives a single event in UTC', () => {
    // Lima is five hours behind UTC.
    expect(linesOf(event)).toEqual([
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//rising.sh//agenda//ES',
      'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      'UID:e',
      'DTSTAMP:20260826T141500Z',
      'DTSTART:20260827T200000Z',
      'DTEND:20260827T210000Z',
      'SUMMARY:Revisión de diseño',
      'TRANSP:OPAQUE',
      'END:VEVENT',
      'END:VCALENDAR',
      '',
    ]);
  });

  it('gives a series on the clock of its zone, with the changes of that clock', () => {
    const start = Date.parse('2026-10-20T07:00Z');
    const lines = linesOf(
      {
        ...event,
        zone: 'Europe/Madrid',
        start,
        end: start + hour,
        repeat: repeating('week', { interval: 2, count: 5 }),
      },
      [
        { eventId: 'e', index: 1, mark: 'skipped' },
        { eventId: 'other', index: 2, mark: 'skipped' },
      ]
    );

    expect(lines).toEqual(
      expect.arrayContaining([
        'DTSTART;TZID=Europe/Madrid:20261020T090000',
        'DTEND;TZID=Europe/Madrid:20261020T100000',
        'RRULE:FREQ=WEEKLY;INTERVAL=2;COUNT=5',
        'EXDATE;TZID=Europe/Madrid:20261103T090000',
      ])
    );
    expect(lines.filter((line) => line.startsWith('EXDATE'))).toHaveLength(1);

    const winter = lines.indexOf('BEGIN:STANDARD');
    expect(lines.slice(winter, winter + 10)).toEqual([
      'BEGIN:STANDARD',
      'DTSTART:20261025T030000',
      'TZOFFSETFROM:+0200',
      'TZOFFSETTO:+0100',
      'END:STANDARD',
      'BEGIN:DAYLIGHT',
      'DTSTART:20270328T020000',
      'TZOFFSETFROM:+0100',
      'TZOFFSETTO:+0200',
      'END:DAYLIGHT',
    ]);
  });

  it('gives the dates of an event that lasts all day', () => {
    const lines = linesOf(
      {
        ...event,
        start: at(27, 0),
        end: at(29, 0),
        allDay: true,
        busy: false,
        repeat: repeating('day', { interval: 7, until: at(31, 0) }),
      },
      [{ eventId: 'e', index: 1, mark: 'skipped' }]
    );

    expect(lines).toEqual(
      expect.arrayContaining([
        'RRULE:FREQ=DAILY;INTERVAL=7;UNTIL=20260831',
        'DTSTART;VALUE=DATE:20260827',
        'DTEND;VALUE=DATE:20260829',
        'EXDATE;VALUE=DATE:20260903',
        'TRANSP:TRANSPARENT',
      ])
    );
    expect(lines).not.toContain('BEGIN:VTIMEZONE');
  });

  it.each([
    [
      'month',
      new Date(2026, 7, 31, 9),
      'FREQ=MONTHLY;INTERVAL=1;BYMONTHDAY=28,29,30,31;BYSETPOS=-1',
    ],
    ['month', new Date(2026, 7, 28, 9), 'FREQ=MONTHLY;INTERVAL=1'],
    [
      'year',
      new Date(2028, 1, 29, 9),
      'FREQ=YEARLY;INTERVAL=1;BYMONTH=2;BYMONTHDAY=28,29;BYSETPOS=-1',
    ],
  ] as const)('keeps a date some %ss do not have on the last one: %s', (every, first, rule) => {
    const start = first.getTime();
    const repeat = repeating(every);

    expect(linesOf({ ...event, start, end: start + hour, repeat })).toContain(`RRULE:${rule}`);
  });

  it('names the weekdays, and ends with the last day on the clock of its zone', () => {
    const repeat = repeating('week', { weekdays: [1, 4], until: at(31, 0) });

    // The day ends in Lima at 5:00 UTC of the next one.
    expect(linesOf({ ...event, repeat })).toContain(
      'RRULE:FREQ=WEEKLY;INTERVAL=1;UNTIL=20260901T045959Z;BYDAY=MO,TH'
    );
  });

  it('escapes the text and breaks long lines between characters', () => {
    const notes = `Traer: café, té; y\npan ${'ñ🎂'.repeat(40)}`;
    const sent = { ...event, notes, location: 'Av. Sol 3, Lima', link: 'meet.example/abc' };

    expect(linesOf(sent)).toEqual(
      expect.arrayContaining([
        String.raw`LOCATION:Av. Sol 3\, Lima`,
        String.raw`DESCRIPTION:Traer: café\, té\; y\npan ${'ñ🎂'.repeat(40)}\n\nhttps://meet.example/abc`,
        'URL:https://meet.example/abc',
      ])
    );

    const sizes = invitationOf(sent, [], { now })
      .split('\r\n')
      .map((line) => Buffer.byteLength(line));
    expect(Math.max(...sizes)).toBeLessThanOrEqual(75);
  });
});

describe('the event sheet', () => {
  beforeEach(() => {
    sharing.shareAsync.mockClear();
    jest
      .spyOn(Alert, 'alert')
      .mockClear()
      .mockImplementation(() => {});
  });

  it('shares the saved event as a calendar file', async () => {
    const user = userEvent.setup();
    const store = await freshStore(now);
    await store.addEvent(meeting);
    await renderWith(store, <Shell />);

    const [saved] = await screen.findAllByRole('button', { name: /^Revisión de diseño, / });
    await user.press(saved!);
    await user.press(screen.getByRole('button', { name: 'Editar' }));
    await user.press(screen.getByRole('button', { name: 'Enviar invitación' }));

    await waitFor(() => expect(sharing.shareAsync).toHaveBeenCalled());
    const [uri, options] = sharing.shareAsync.mock.lastCall!;
    expect(uri).toMatch(/\/revision-de-diseno\.ics$/);
    expect(options).toMatchObject({ mimeType: 'text/calendar' });
    expect(await new File(uri).text()).toContain('DTSTART:20260827T200000Z');
  });

  it('asks to save the changes before it shares', async () => {
    const user = userEvent.setup();
    const store = await freshStore(now);
    await store.addEvent(meeting);
    await renderWith(store, <Shell />);

    const [saved] = await screen.findAllByRole('button', { name: /^Revisión de diseño, / });
    await user.press(saved!);
    await user.press(screen.getByRole('button', { name: 'Editar' }));
    await user.type(screen.getByLabelText('Título'), ' final');
    await user.press(screen.getByRole('button', { name: 'Enviar invitación' }));

    expect(jest.mocked(Alert.alert).mock.lastCall?.[0]).toBe('Guarda los cambios primero');
    expect(sharing.shareAsync).not.toHaveBeenCalled();
  });
});
