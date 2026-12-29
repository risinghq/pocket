import { describe, expect, it } from '@jest/globals';
import { callOf, readableNotes } from '../src/calendar/details';

const phone = { id: '7', inSeries: false, editable: true };

describe('the notes of an event', () => {
  it('reads the HTML of a phone event as plain text', () => {
    const notes = '<p>Traer:<br>café &amp; <b>pan</b></p><ul><li>Uno</li><li>Dos</li></ul>';

    expect(readableNotes({ notes, phone })).toBe('Traer:\ncafé & pan\nUno\nDos');
  });

  it('leaves what the person wrote in agenda as it is', () => {
    expect(readableNotes({ notes: 'a <b> c' })).toBe('a <b> c');
  });
});

describe('the video call of an event', () => {
  const none = { link: '', location: '', notes: '' };

  it.each([
    [{ ...none, link: 'meet.example/abc' }, 'meet.example/abc'],
    [{ ...none, location: 'https://us02web.zoom.us/j/1' }, 'https://us02web.zoom.us/j/1'],
    [
      {
        ...none,
        notes: 'Guía: https://example.com/a <a href="https://meet.google.com/abc">Meet</a>',
      },
      'https://meet.google.com/abc',
    ],
    [{ ...none, notes: 'https://example.com/a' }, ''],
  ])('is found in %j', (event, call) => {
    expect(callOf(event)).toBe(call);
  });
});
