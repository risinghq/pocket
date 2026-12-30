import { expect, it } from '@jest/globals';
import { callName } from '../src/calendar/callName';
import { shortNameOf, shortWords } from '../src/calendar/shortName';

it.each([
  ['Retro', 'Retro'],
  ['Desayuno', 'Desay.'],
  ['Gimnasio con Luis', 'Gimnas.'],
  ['La reunión', 'Reunión'],
  ['El', 'El'],
])('shortens "%s" to "%s"', (title, short) => {
  expect(shortNameOf({ title, shortName: '' }).toLowerCase()).toBe(short.toLowerCase());
});

it('keeps the short name the person gave', () => {
  expect(shortNameOf({ title: 'Desayuno', shortName: 'Café' })).toBe('Café');
});

it.each([
  [2, ['Llamada']],
  [3, ['Llamada']],
  [4, ['Llamada', 'con', 'el', 'cliente']],
])('gives %i lines to a title without a loose word at the end', (count, lines) => {
  expect(shortWords('Llamada con el cliente', count)).toEqual(lines);
});

it.each([
  ['Semana 8 · Repaso', ['Semana', '8', 'Repaso']],
  ['Física - Taller', ['Física', 'Taller']],
  ['🎂 Ana', ['🎂', 'Ana']],
  ['...', ['...']],
])('gives no line to a mark that stands alone in "%s"', (title, lines) => {
  expect(shortWords(title, 4)).toEqual(lines);
});

it.each([
  ['https://us02web.zoom.us/j/123', 'Zoom'],
  ['meet.google.com/abc-defg', 'Google Meet'],
  ['https://notzoom.us/j/1', 'Videollamada'],
])('names the service of %s', (link, name) => {
  expect(callName(link)).toBe(name);
});
