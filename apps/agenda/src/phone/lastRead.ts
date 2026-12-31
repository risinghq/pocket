import { File, Paths } from 'expo-file-system';
import type { PhoneAgenda } from '../calendar/model';
import type { Reading } from './phoneCalendars';
import { eventsIn, nothing } from './phoneReader';

/**
 * What the last use of agenda read. It is in the cache, which backups leave out
 * and the system may empty. Change the number in its name with the shape of
 * `PhoneAgenda`, so a new version does not open what an old one wrote.
 */
function lastReadFile(): File {
  return new File(Paths.cache, 'phone-calendars-1.json');
}

/** What of the last read `reading` asks for, or nothing when there is none. */
export function lastRead(reading: Reading): PhoneAgenda {
  try {
    const file = lastReadFile();
    if (!file.exists) return nothing;

    const phone: PhoneAgenda = JSON.parse(file.textSync());
    return { ...phone, events: eventsIn(phone.events, reading) };
  } catch (error) {
    // The calendars are read again anyway.
    console.warn(error);
    return nothing;
  }
}

/** Keeps `phone` for the next start. */
export function keepLastRead(phone: PhoneAgenda): void {
  try {
    lastReadFile().writeSync(JSON.stringify(phone));
  } catch (error) {
    // Without it the next start only shows the calendars later.
    console.warn(error);
  }
}

export function forgetLastRead(): void {
  const file = lastReadFile();
  if (file.exists) file.delete();
}
