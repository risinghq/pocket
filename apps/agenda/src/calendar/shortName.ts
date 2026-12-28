import type { CalendarEvent } from './model';

/** The most letters a day of the month or a column of the week has room for. */
export const longestShortName = 7;

const articles = new Set(['el', 'la', 'los', 'las', 'un', 'una']);

/** A word as Spanish shortens it: cut after a consonant, with a period. "Desayuno" is "Desay.". */
export function abbreviated(word: string): string {
  const letters = [...word];
  if (letters.length <= longestShortName) return word;

  const start = letters.slice(0, longestShortName - 1).join('');
  const cut = start.replace(/[aeiouáéíóúü]+$/iu, '');

  return `${cut || start}.`;
}

/** The first word of a title that says something, short enough for a badge. */
export function shortened(title: string): string {
  const words = title.trim().split(/\s+/);
  const word = words.find((each) => !articles.has(each.toLowerCase())) ?? words[0] ?? '';

  return abbreviated(word);
}

/** What stands for an event where its title does not fit: the name the person gave, or one from its title. */
export function shortNameOf({ shortName, title }: Pick<CalendarEvent, 'shortName' | 'title'>) {
  return shortName || shortened(title);
}
