import { randomUUID } from 'expo-crypto';
import { getDocumentAsync, type DocumentPickerAsset } from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import type { Attachment, CalendarEvent } from '../calendar/model';

/** Every attachment has a folder of its own here, so its file keeps the name it came with. */
function shelf(): Directory {
  return new Directory(Paths.document, 'attachments');
}

/** Whether `name` stays in the folder it is put in. One from a backup may not. */
function staysInside(name: string): boolean {
  return name !== '' && name !== '.' && name !== '..' && !name.includes('/');
}

function fileOf({ id, name }: Attachment): File {
  if (!staysInside(id) || !staysInside(name)) throw new Error('The attachment has a path as name.');
  return new File(shelf(), id, name);
}

/** Moves a picked file out of the cache, which the system may empty. */
async function keep({ uri, name, mimeType }: DocumentPickerAsset): Promise<Attachment> {
  const attachment = { id: randomUUID(), name: name.replaceAll('/', '-'), type: mimeType ?? null };
  const file = fileOf(attachment);

  file.parentDirectory.create({ intermediates: true });
  await new File(uri).move(file);

  return attachment;
}

/** What a file holds, or null when it is gone. */
export async function readAttachment(attachment: Attachment): Promise<Uint8Array | null> {
  const file = fileOf(attachment);
  return file.exists ? file.bytes() : null;
}

/** Writes the file of an attachment that comes from a backup. */
export async function keepAttachment(attachment: Attachment, content: Uint8Array): Promise<void> {
  const file = fileOf(attachment);

  file.create({ intermediates: true, overwrite: true });
  await file.write(content);
}

/** Asks the person for files and keeps a copy of each. */
export async function pickAttachments(): Promise<Attachment[]> {
  const picked = await getDocumentAsync({ multiple: true });
  return picked.canceled ? [] : Promise.all(picked.assets.map(keep));
}

/** Shows a file in the app the phone has for its type. */
export async function openAttachment(attachment: Attachment): Promise<void> {
  await fileOf(attachment).preview({ mimeType: attachment.type ?? undefined });
}

/** Deletes the files no event holds: those of deleted events and of forms that were not saved. */
export function sweepAttachments(events: readonly CalendarEvent[]): void {
  if (!shelf().exists) return;

  const held = new Set(events.flatMap(({ attachments }) => attachments.map(({ id }) => id)));

  for (const folder of shelf().list()) {
    if (!held.has(folder.name)) folder.delete();
  }
}
