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

const tagOrEntity = /<\/?[a-z][^>]*>|&(?:nbsp|lt|gt|quot|#39|amp);/gi;
const lineEnd = /^<(?:br\s*\/?|\/(?:p|div|li))>$/i;

/** What a tag or an entity says in plain text. */
function textOf(markup: string): string {
  if (lineEnd.test(markup)) return '\n';
  return entities[markup.toLowerCase()] ?? '';
}

/**
 * The notes as plain text. Google keeps the notes of its events as HTML, and
 * the phone hands them over as they are.
 */
export function readableNotes({ notes, phone }: Pick<CalendarEvent, 'notes' | 'phone'>): string {
  if (!phone) return notes;

  return notes
    .replaceAll(tagOrEntity, textOf)
    .replaceAll(/\n{3,}/g, '\n\n')
    .trim();
}

/** The video call of an event. Other apps write it in the place or in the notes. */
export function callOf(event: Pick<CalendarEvent, 'link' | 'location' | 'notes'>): string {
  if (event.link) return event.link;

  const written = `${event.location} ${event.notes}`.match(addresses) ?? [];
  return written.find((address) => callName(address) !== unknownCall) ?? '';
}
