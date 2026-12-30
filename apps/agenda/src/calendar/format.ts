import type { WeekStart } from '@rising/dates';
import { addDays, dayOf, daysBetween, hour, minuteOfDay, type Day } from './dates';
import type { CalendarEvent, Repeat, Weekday } from './model';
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

export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** "lun, mié y vie". */
export function listed(items: readonly string[]): string {
  if (items.length < 2) return items.join('');
  return `${items.slice(0, -1).join(', ')} y ${items.at(-1)}`;
}

/** "sin eventos", "1 evento" or "5 eventos". */
export function countLabel(count: number): string {
  if (count === 0) return 'sin eventos';
  return count === 1 ? '1 evento' : `${count} eventos`;
}

export function monthName(at: number): string {
  return months[new Date(at).getMonth()] ?? '';
}

/** "Ago", for a chip. */
export function shortMonth(at: number): string {
  return capitalize(monthName(at).slice(0, 3));
}

export function weekdayNameOf(weekday: Weekday): string {
  return weekdays[weekday] ?? '';
}

export function weekdayName(at: number): string {
  return weekdayNameOf(new Date(at).getDay());
}

/** "X" for Wednesday, which Spanish calendars keep apart from the M of Tuesday. */
export function weekdayInitial(weekday: Weekday): string {
  return weekday === 3 ? 'X' : weekdayNameOf(weekday).charAt(0).toUpperCase();
}

/** "mar", for a header or a tile. */
export function shortWeekday(at: number): string {
  return weekdayName(at).slice(0, 3);
}

/** The initials over the columns of a month. */
export function weekdayHeaders(weekStart: WeekStart): string[] {
  const days: Weekday[] = weekStart === 1 ? [1, 2, 3, 4, 5, 6, 0] : [0, 1, 2, 3, 4, 5, 6];
  return days.map(weekdayInitial);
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

/** "3:00", where the half of the day is plain from what is around it. */
export function clockLabel(at: number): string {
  return clock(minuteOfDay(at)).time;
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

/** What is left to know about the time of a coming event: when it starts, or when it ends once it has. */
export function nextTimeLabel(occurrence: Occurrence, now: number): string {
  const { event, start, end } = occurrence;
  if (event.kind === 'birthday' || event.allDay) return whenLabel(occurrence);
  if (start > now || end <= start) return timeLabel(start);

  if (dayOf(end) !== dayOf(now)) return `Hasta el ${shortDateLabel(end)}`;
  const isOne = Math.floor(minuteOfDay(end) / 60) % 12 === 1;
  return `Hasta ${isOne ? 'la' : 'las'} ${timeLabel(end)}`;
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

/** "Cada 2 semanas". */
export function paceLabel({ every, interval }: Repeat): string {
  const { one, many } = units[every];
  return interval === 1 ? one : `Cada ${interval} ${many}`;
}

const workingDays = [1, 2, 3, 4, 5];

/** "Cada semana: lun, mié y vie", or "De lunes a viernes". */
function rhythmLabel(repeat: Repeat): string {
  const { interval, weekdays: days } = repeat;

  if (days.length === 0) return paceLabel(repeat);
  if (interval === 1 && days.join() === workingDays.join()) return 'De lunes a viernes';

  const names = days.map((day) => weekdayNameOf(day).slice(0, 3));
  return `${paceLabel(repeat)}: ${listed(names)}`;
}

/** "Cada 2 semanas, 5 veces", or "Cada día, hasta el 12 de ago de 2026". */
export function repeatLabel(repeat: Repeat | null): string {
  if (!repeat) return 'No se repite';

  const { count, until } = repeat;
  const rhythm = rhythmLabel(repeat);

  if (count) return `${rhythm}, ${count} veces`;
  if (until === null) return rhythm;
  return `${rhythm}, hasta el ${shortDateLabel(until)} de ${new Date(until).getFullYear()}`;
}

/** "12 de ago", for a tile. */
export function shortDateLabel(at: number): string {
  return `${new Date(at).getDate()} de ${monthName(at).slice(0, 3)}`;
}

const reminderNames = new Map([
  [0, 'A la hora'],
  [60, '1 hora antes'],
  [2 * 60, '2 horas antes'],
  [24 * 60, '1 día antes'],
  [-9 * 60, 'Ese día a las 9:00 a. m.'],
  [15 * 60, 'El día anterior a las 9:00 a. m.'],
  [(7 * 24 - 9) * 60, 'Una semana antes a las 9:00 a. m.'],
]);

export function reminderLabel(reminder: number): string {
  return reminderNames.get(reminder) ?? `${reminder} minutos antes`;
}

/** "10 minutos antes y 1 día antes". */
export function remindersLabel(reminders: readonly number[]): string {
  if (reminders.length === 0) return 'Sin aviso';
  return capitalize(listed(reminders.map((each) => reminderLabel(each).toLowerCase())));
}
