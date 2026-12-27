import { randomUUID } from 'expo-crypto';
import { getDocumentAsync, type DocumentPickerAsset } from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import type { Attachment, CalendarEvent } from '../calendar/model';

/** Every attachment has a folder of its own here, so its file keeps the name it came with. */
function shelf(): Directory {
  return new Directory(Paths.document, 'attachments');
}

/** Moves a picked file out of the cache, which the system may empty. */
async function keep({ uri, name, mimeType }: DocumentPickerAsset): Promise<Attachment> {
  const attachment = { id: randomUUID(), name: name.replaceAll('/', '-'), type: mimeType ?? null };
  const folder = new Directory(shelf(), attachment.id);

  folder.create({ intermediates: true });
  await new File(uri).move(new File(folder, attachment.name));

  return attachment;
}

/** Asks the person for files and keeps a copy of each. */
export async function pickAttachments(): Promise<Attachment[]> {
  const picked = await getDocumentAsync({ multiple: true });
  return picked.canceled ? [] : Promise.all(picked.assets.map(keep));
}

/** Shows a file in the app the phone has for its type. */
export async function openAttachment({ id, name, type }: Attachment): Promise<void> {
  await new File(shelf(), id, name).preview({ mimeType: type ?? undefined });
}

/** Deletes the files no event holds: those of deleted events and of forms that were not saved. */
export function sweepAttachments(events: readonly CalendarEvent[]): void {
  if (!shelf().exists) return;

  const held = new Set(events.flatMap(({ attachments }) => attachments.map(({ id }) => id)));

  for (const folder of shelf().list()) {
    if (!held.has(folder.name)) folder.delete();
  }
}
