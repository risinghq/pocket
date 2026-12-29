import { toneNames, type Tone } from '@rising/ui';
import { plain } from './format';
import type { CalendarEvent } from './model';
import { subjectWord } from './shortName';

/** Grey is left for what has no color of its own. */
const tones = toneNames.filter((tone) => tone !== 'grey');

/**
 * The color of what an event is about. The same subject always takes the same
 * one, so a person learns to find it at a glance.
 */
export function subjectTone({
  kind,
  title,
  shortName,
}: Pick<CalendarEvent, 'kind' | 'title' | 'shortName'>): Tone {
  if (kind === 'birthday') return 'purple';

  let hash = 0;
  for (const letter of plain(shortName || subjectWord(title))) {
    hash = (hash * 31 + letter.charCodeAt(0)) % 65_521;
  }
  return tones[hash % tones.length]!;
}
