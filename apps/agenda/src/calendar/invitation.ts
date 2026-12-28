import { addDays, hour, minute, toUtcDay, type Day } from './dates';
import type { Agenda, CalendarEvent, Repeat } from './model';
import { startOf } from './occurrences';
import { clockOf, momentAt, phoneZone, wallTimeAt, type Zone } from './zones';

/**
 * An event as an iCalendar file (RFC 5545), which every calendar app opens. It
 * names no METHOD: with one, the file must also name an organizer by address.
 */
export function invitationOf(
  event: CalendarEvent,
  marks: Agenda['marks'],
  { now }: { now: number }
): string {
  const zone = event.repeat && !event.allDay ? (event.zone ?? phoneZone()) : null;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//rising.sh//agenda//ES',
    'CALSCALE:GREGORIAN',
    ...(zone ? zoneLines(zone, event) : []),
    'BEGIN:VEVENT',
    `UID:${event.id}`,
    `DTSTAMP:${utcStamp(now)}`,
    ...timeLines(event, marks, zone),
    ...textLines(event),
    `TRANSP:${event.busy ? 'OPAQUE' : 'TRANSPARENT'}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return lines.map((line) => `${fold(line)}\r\n`).join('');
}

/** The address of a link, which people write without its protocol. */
export function webAddress(link: string): string {
  return /^https?:\/\//i.test(link) ? link : `https://${link}`;
}

function textLines({ title, location, notes, link }: CalendarEvent): string[] {
  const address = link && webAddress(link);
  // Some calendar apps drop the URL of a file they import, so the text holds it too.
  const description = [notes, address].filter(Boolean).join('\n\n');

  return [
    `SUMMARY:${escaped(title)}`,
    ...(location ? [`LOCATION:${escaped(location)}`] : []),
    ...(description ? [`DESCRIPTION:${escaped(description)}`] : []),
    ...(address ? [`URL:${address}`] : []),
  ];
}

function timeLines(event: CalendarEvent, marks: Agenda['marks'], zone: Zone | null): string[] {
  const { start, end, repeat, allDay } = event;

  function timeLine(name: string, at: number): string {
    if (allDay) return `${name};VALUE=DATE:${dateStamp(toUtcDay(at))}`;
    return zone ? `${name};TZID=${zone}:${wallStamp(wallIn(zone, at))}` : `${name}:${utcStamp(at)}`;
  }

  const times = [timeLine('DTSTART', start), timeLine('DTEND', end)];
  if (!repeat) return times;

  const skipped = marks
    .filter(({ eventId, mark }) => eventId === event.id && mark === 'skipped')
    .map(({ index }) => timeLine('EXDATE', startOf(event, index)));

  return [...times, `RRULE:${ruleOf(event, repeat, new Date(wallIn(zone, start)))}`, ...skipped];
}

const frequencies: Record<Repeat['every'], string> = {
  day: 'DAILY',
  week: 'WEEKLY',
  month: 'MONTHLY',
  year: 'YEARLY',
};

const weekdayCodes = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

function ruleOf(event: CalendarEvent, repeat: Repeat, first: Date): string {
  const { every, interval, weekdays, count, until } = repeat;
  const codes = weekdays.map((weekday) => weekdayCodes[weekday]);

  return [
    `FREQ=${frequencies[every]}`,
    `INTERVAL=${interval}`,
    ...(count === null ? [] : [`COUNT=${count}`]),
    ...(until === null ? [] : [`UNTIL=${untilStamp(event, until)}`]),
    ...(codes.length > 0 ? [`BYDAY=${codes.join(',')}`] : []),
    ...lateDates(every, first),
  ].join(';');
}

/** The last day of a rule, as a date for whole days and otherwise as the last UTC second of it. */
function untilStamp({ allDay, zone }: CalendarEvent, until: Day): string {
  if (allDay) return dateStamp(toUtcDay(until));
  return utcStamp(momentAt(zone, { day: addDays(until, 1), minutes: 0 }) - 1000);
}

/**
 * agenda moves a date a month does not have to that month's last. iCalendar
 * leaves such a month out, unless the rule asks for the last of several dates.
 */
function lateDates(every: Repeat['every'], first: Date): string[] {
  const date = first.getUTCDate();
  const leapDay = every === 'year' && date === 29 && first.getUTCMonth() === 1;
  if (!leapDay && (every !== 'month' || date <= 28)) return [];

  const dates = [28, 29, 30, 31].filter((each) => each <= date);
  return [...(leapDay ? ['BYMONTH=2'] : []), `BYMONTHDAY=${dates.join(',')}`, 'BYSETPOS=-1'];
}

const year = 365 * 24 * hour;

// Calendar apps know the zone by its name. The changes serve those that do not.
const changesWritten = 5 * year;

/** What the clock of a zone does from the start of a series. */
function zoneLines(zone: Zone, { start }: CalendarEvent): string[] {
  const from = start - 24 * hour;
  const { offset, changes } = clockOf(zone, from, start + changesWritten);
  const usual = Math.min(offset, ...changes.map(({ after }) => after));

  const periods = [{ at: from, before: offset, after: offset }, ...changes];
  const lines = periods.flatMap(({ at, before, after }) => {
    const name = after > usual ? 'DAYLIGHT' : 'STANDARD';
    return [
      `BEGIN:${name}`,
      `DTSTART:${wallStamp(at + before)}`,
      `TZOFFSETFROM:${offsetStamp(before)}`,
      `TZOFFSETTO:${offsetStamp(after)}`,
      `END:${name}`,
    ];
  });

  return ['BEGIN:VTIMEZONE', `TZID:${zone}`, ...lines, 'END:VTIMEZONE'];
}

/** What a zone's clock reads, as the UTC moment that reads the same. */
function wallIn(zone: Zone | null, at: number): number {
  const { day, minutes } = wallTimeAt(zone, at);
  return toUtcDay(day) + minutes * minute;
}

function utcStamp(at: number): string {
  return `${wallStamp(at)}Z`;
}

/** `20260827T150000` */
function wallStamp(wall: number): string {
  return new Date(wall).toISOString().slice(0, 19).replaceAll(/[-:]/g, '');
}

/** `20260827` */
function dateStamp(utcDay: number): string {
  return wallStamp(utcDay).slice(0, 8);
}

/** `-0500` */
function offsetStamp(offset: number): string {
  const total = Math.round(Math.abs(offset) / minute);
  const [hours, minutes] = [Math.floor(total / 60), total % 60].map((part) =>
    String(part).padStart(2, '0')
  );

  return `${offset < 0 ? '-' : '+'}${hours}${minutes}`;
}

function escaped(text: string): string {
  return text.replaceAll(/[\\;,]/g, String.raw`\$&`).replaceAll(/\r\n?|\n/g, String.raw`\n`);
}

const longestLine = 75;

/** Breaks a line at 75 bytes of UTF-8, between characters. A space opens each part that follows. */
function fold(line: string): string {
  let folded = '';
  let length = 0;

  for (const character of line) {
    const size = bytesOf(character);

    if (length + size > longestLine) {
      folded += '\r\n ';
      length = 1;
    }

    folded += character;
    length += size;
  }

  return folded;
}

function bytesOf(character: string): number {
  const code = character.codePointAt(0) ?? 0;
  if (code < 0x80) return 1;
  if (code < 0x800) return 2;
  return code < 0x10000 ? 3 : 4;
}
