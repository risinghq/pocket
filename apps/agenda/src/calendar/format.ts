import type { WeekStart } from '@rising/dates';
import { addDays, dayOf, daysBetween, hour, minuteOfDay, type Day } from './dates';
import type { CalendarEvent, Repeat } from './model';
import type { Occurrence } from './occurrences';

// Written out rather than read from Intl, whose Spanish differs between the
// iOS, Android and Node versions of its data.
const months = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];
const weekdays = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

/** Text without accents or capitals, so a search finds "dia" in "Día". */
export function plain(text: string): string {
  return text
    .normalize('NFD')
    .replaceAll(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function monthName(at: number): string {
  return months[new Date(at).getMonth()] ?? '';
}

/** "Ago", for a chip. */
export function shortMonth(at: number): string {
  return capitalize(monthName(at).slice(0, 3));
}

export function weekdayName(at: number): string {
  return weekdays[new Date(at).getDay()] ?? '';
}

/** "mar", for a header or a tile. */
export function shortWeekday(at: number): string {
  return weekdayName(at).slice(0, 3);
}

export function weekdayHeaders(weekStart: WeekStart): string[] {
  const names = weekdays.map((name) => capitalize(name.slice(0, 3)));
  return weekStart === 1 ? [...names.slice(1), ...names.slice(0, 1)] : names;
}

/** "mar, 12 de agosto", with the year when it is not `now`'s. */
export function dateLabel(at: number, now: number): string {
  const date = new Date(at);
  const year = date.getFullYear();
  const suffix = year === new Date(now).getFullYear() ? '' : ` de ${year}`;

  return `${shortWeekday(at)}, ${date.getDate()} de ${monthName(at)}${suffix}`;
}

/** "Hoy", "Mañana", or the date. */
export function dayLabel(at: number, now: number): string {
  const distance = daysBetween(dayOf(now), dayOf(at));

  if (distance === 0) return 'Hoy';
  if (distance === 1) return 'Mañana';
  return capitalize(dateLabel(at, now));
}

function clock(minutes: number): { time: string; half: string } {
  const hours = Math.floor(minutes / 60);
  const time = `${hours % 12 || 12}:${String(minutes % 60).padStart(2, '0')}`;

  return { time, half: hours < 12 ? 'a. m.' : 'p. m.' };
}

/** "3:00 p. m." */
export function timeLabel(at: number): string {
  const { time, half } = clock(minuteOfDay(at));
  return `${time} ${half}`;
}

/** "3 p. m.", for the hours beside the time grid. */
export function hourLabel(hourOfDay: number): string {
  return `${hourOfDay % 12 || 12} ${hourOfDay < 12 ? 'a. m.' : 'p. m.'}`;
}

/**
 * "3:00 – 4:00 p. m.": the half of the day shows once when both ends share it.
 * A range of a day or more names its last day.
 */
export function rangeLabel(start: number, end: number): string {
  if (end <= start) return timeLabel(start);
  if (end - start >= 24 * hour)
    return `${timeLabel(start)} – ${shortDateLabel(end)}, ${timeLabel(end)}`;

  const from = clock(minuteOfDay(start));
  const to = clock(minuteOfDay(end));
  const sameHalf = from.half === to.half && dayOf(start) === dayOf(end);

  return `${sameHalf ? from.time : `${from.time} ${from.half}`} – ${to.time} ${to.half}`;
}

/** When an occurrence happens, without its day. */
export function whenLabel({ event, start, end }: Occurrence): string {
  if (event.kind === 'birthday') return 'Cumpleaños';
  if (!event.allDay) return rangeLabel(start, end);

  const days = daysBetween(start, end);
  return days > 1 ? `Todo el día, ${days} días` : 'Todo el día';
}

/** What a screen reader says for an occurrence in a day or a week. */
export function spokenLabel(occurrence: Occurrence): string {
  const { event, done } = occurrence;
  const parts = [event.title, whenLabel(occurrence)];

  if (done) parts.push('hecha');
  if (!event.busy) parts.push('libre');

  return parts.join(', ');
}

/** The last day of an all-day span, whose `end` is the midnight after it. */
export function lastDayOf(event: Pick<CalendarEvent, 'end' | 'allDay'>): Day {
  return event.allDay ? addDays(event.end, -1) : dayOf(event.end);
}

const units: Record<Repeat['every'], { one: string; many: string }> = {
  day: { one: 'Cada día', many: 'días' },
  week: { one: 'Cada semana', many: 'semanas' },
  month: { one: 'Cada mes', many: 'meses' },
  year: { one: 'Cada año', many: 'años' },
};

/** "Cada 2 semanas, 5 veces". */
export function repeatLabel(repeat: Repeat | null): string {
  if (!repeat) return 'No se repite';

  const { one, many } = units[repeat.every];
  const pace = repeat.interval === 1 ? one : `Cada ${repeat.interval} ${many}`;

  return repeat.count ? `${pace}, ${repeat.count} veces` : pace;
}

/** "12 de ago", for a tile. */
export function shortDateLabel(at: number): string {
  return `${new Date(at).getDate()} de ${monthName(at).slice(0, 3)}`;
}

const reminders = new Map<number | null, string>([
  [null, 'Sin aviso'],
  [0, 'A la hora'],
  [60, '1 hora antes'],
  [24 * 60, '1 día antes'],
  [-9 * 60, 'Ese día a las 9:00 a. m.'],
  [15 * 60, 'El día anterior a las 9:00 a. m.'],
]);

export function reminderLabel(reminder: number | null): string {
  return reminders.get(reminder) ?? `${reminder} minutos antes`;
}
