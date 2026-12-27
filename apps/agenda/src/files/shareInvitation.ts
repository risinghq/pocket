import { File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';
import { plain } from '../calendar/format';

/** `revision-de-diseno.ics`, a name every app that receives the file accepts. */
function fileName(title: string): string {
  const words = plain(title).match(/[a-z0-9]+/g) ?? ['evento'];
  return `${words.join('-').slice(0, 60)}.ics`;
}

/** Writes an invitation to the cache and opens the system's share sheet on it. */
export async function shareInvitation(title: string, invitation: string): Promise<void> {
  const file = new File(Paths.cache, fileName(title));
  await file.write(invitation);

  await shareAsync(file.uri, {
    mimeType: 'text/calendar',
    UTI: 'com.apple.ical.ics',
    dialogTitle: 'Enviar invitación',
  });
}
