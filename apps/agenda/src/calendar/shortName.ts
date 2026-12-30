import type { CalendarEvent } from './model';

/** The most letters a day of the month or a column of the week has room for. */
export const longestShortName = 8;

/** What people call a long word when they say it short. */
const familiar = new Map([
  ['administración', 'admin'],
  ['bicicleta', 'bici'],
  ['cumpleaños', 'cumple'],
  ['entrenamiento', 'entreno'],
  ['exposición', 'expo'],
  ['fisioterapia', 'fisio'],
  ['fotografía', 'foto'],
  ['fotografías', 'fotos'],
  ['gimnasio', 'gym'],
  ['laboratorio', 'lab'],
  ['matemática', 'mate'],
  ['matemáticas', 'mate'],
  ['odontólogo', 'dentista'],
  ['odontóloga', 'dentista'],
  ['peluquería', 'pelu'],
  ['presentación', 'expo'],
  ['programación', 'progra'],
  ['psicología', 'psico'],
  ['supermercado', 'súper'],
  ['universidad', 'uni'],
  ['videollamada', 'llamada'],
]);

const articles = new Set(['el', 'la', 'los', 'las', 'un', 'una']);
/** Words that promise another one after them. */
const connectors = new Set([...articles, 'a', 'al', 'con', 'de', 'del', 'en', 'para', 'por', 'y']);

/** The familiar form of a word, with its capital, when there is one that fits. */
function familiarForm(word: string, longest: number): string | undefined {
  const form = familiar.get(word.toLowerCase());
  if (!form || form.length > longest) return undefined;

  const isCapital = word.charAt(0) !== word.charAt(0).toLowerCase();
  return isCapital ? form.charAt(0).toUpperCase() + form.slice(1) : form;
}

/**
 * A word in the room there is: whole, or as people say it short, or cut after a
 * consonant with a period, as "Entrevista" is "Entrev.".
 */
export function abbreviated(word: string, longest = longestShortName): string {
  const letters = [...word];
  if (letters.length <= longest) return word;

  const form = familiarForm(word, longest);
  if (form) return form;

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
