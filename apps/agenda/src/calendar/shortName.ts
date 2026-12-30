import type { CalendarEvent } from './model';

/** The most letters a day of the month or a column of the week has room for. */
export const longestShortName = 7;

const articles = new Set(['el', 'la', 'los', 'las', 'un', 'una']);
/** Words that promise another one after them. */
const connectors = new Set([...articles, 'a', 'al', 'con', 'de', 'del', 'en', 'para', 'por', 'y']);

/** A word as Spanish shortens it: cut after a consonant, with a period. "Desayuno" is "Desay.". */
export function abbreviated(word: string, longest = longestShortName): string {
  const letters = [...word];
  if (letters.length <= longest) return word;

  const start = letters.slice(0, longest - 1).join('');
  const cut = start.replace(/[aeiouáéíóúü]+$/iu, '');

  // One letter says nothing: "Reunión" in four letters is "Reu.", not "R.".
  return `${cut.length > 1 ? cut : start}.`;
}

/** The first word of a title that says something. */
export function subjectWord(title: string): string {
  const words = wordsOf(title);
  return words.find((each) => !articles.has(each.toLowerCase())) ?? words[0] ?? '';
}

/** The words of a title, without the marks that stand alone between them, as in "Semana 8 · Repaso". */
function wordsOf(title: string): string[] {
  const parts = title.trim().split(/\s+/);
  const words = parts.filter((each) => !/^[\p{P}\p{Sm}]+$/u.test(each));

  return words.length > 0 ? words : parts;
}

/** The first words of a title, each short enough for a line of its own. It never ends on a "con" or a "de". */
export function shortWords(title: string, count: number, longest?: number): string[] {
  const words = wordsOf(title).slice(0, count);
  while (words.length > 1 && connectors.has(words.at(-1)!.toLowerCase())) words.pop();

  return words.map((word) => abbreviated(word, longest));
}

/** That word, short enough for a badge. */
export function shortened(title: string, longest?: number): string {
  return abbreviated(subjectWord(title), longest);
}

/** What stands for an event where its title does not fit: the name the person gave, or one from its title. */
export function shortNameOf(
  { shortName, title }: Pick<CalendarEvent, 'shortName' | 'title'>,
  longest?: number
): string {
  return shortName ? abbreviated(shortName, longest) : shortened(title, longest);
}
