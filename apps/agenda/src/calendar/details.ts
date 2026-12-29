import { callName, unknownCall } from './callName';
import type { CalendarEvent } from './model';

const addresses = /https?:\/\/[^\s<>"]+/gi;

const entities: Record<string, string> = {
  '&nbsp;': ' ',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&amp;': '&',
};

/** HTML in pieces: a tag, an entity, or text. A `<` or `&` that starts neither is text. */
const pieces = /<\/?[a-z][^>]*>|&(?:nbsp|lt|gt|quot|#39|amp);|[^<&]+|[<&]/gi;
const tag = /^<\/?[a-z]/i;
const lineEnd = /^<(?:br\s*\/?|\/(?:p|div|li))>$/i;

/** What a piece of HTML says in plain text. */
function textOf(piece: string): string {
  if (lineEnd.test(piece)) return '\n';
  if (tag.test(piece)) return '';
  return entities[piece.toLowerCase()] ?? piece;
}

/**
 * The notes as plain text. Google keeps the notes of its events as HTML, and
 * the phone hands them over as they are.
 */
export function readableNotes({ notes, phone }: Pick<CalendarEvent, 'notes' | 'phone'>): string {
  if (!phone) return notes;

  return Array.from(notes.matchAll(pieces), ([piece]) => textOf(piece))
    .join('')
    .replaceAll(/\n{3,}/g, '\n\n')
    .trim();
}

/** The video call of an event. Other apps write it in the place or in the notes. */
export function callOf(event: Pick<CalendarEvent, 'link' | 'location' | 'notes'>): string {
  if (event.link) return event.link;

  const written = `${event.location} ${event.notes}`.match(addresses) ?? [];
  return written.find((address) => callName(address) !== unknownCall) ?? '';
}
