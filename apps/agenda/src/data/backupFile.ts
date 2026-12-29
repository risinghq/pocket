import { getDocumentAsync } from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';
import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';
import { dayOf, toUtcDay } from '../calendar/dates';
import type { StoredAgenda } from '../calendar/model';
import { keepAttachment, readAttachment } from '../files/attachments';
import { readBackup, readBackupFiles, writeBackup } from './backup';

const pickedName = 'picked.db';

/** `agenda-2026-12-28.db` */
function fileName(now: number): string {
  return `agenda-${new Date(toUtcDay(dayOf(now))).toISOString().slice(0, 10)}.db`;
}

/** Where copies are made and read. SQLite adds files of its own beside a database. */
function desk(): Directory {
  return new Directory(Paths.cache, 'backup');
}

function clearDesk(): void {
  if (desk().exists) desk().delete();
  desk().create();
}

/** Opens a database on the desk for `task`. Once closed, all of it is in its one file. */
async function withDatabase<T>(name: string, task: (db: SQLiteDatabase) => Promise<T>): Promise<T> {
  const db = await openDatabaseAsync(name, {}, desk().uri);

  try {
    return await task(db);
  } finally {
    await db.closeAsync();
  }
}

/** Writes everything agenda stores to one file and opens the system's share sheet on it. */
export async function shareBackup(agenda: StoredAgenda, now: number): Promise<void> {
  const name = fileName(now);

  clearDesk();
  await withDatabase(name, (db) => writeBackup(db, agenda, readAttachment));

  await shareAsync(new File(desk(), name).uri, {
    mimeType: 'application/octet-stream',
    UTI: 'public.data',
    dialogTitle: 'Guardar copia',
  });
}

/** Asks for a backup and reads it. Null when the person picks none. */
export async function pickBackup(): Promise<StoredAgenda | null> {
  const picked = await getDocumentAsync();
  const [asset] = picked.assets ?? [];
  if (!asset) return null;

  clearDesk();
  await new File(asset.uri).move(new File(desk(), pickedName));

  return withDatabase(pickedName, readBackup);
}

/** Puts the files of the backup picked last where its events look for them. */
export async function restoreFiles(agenda: StoredAgenda): Promise<void> {
  await withDatabase(pickedName, (db) => readBackupFiles(db, agenda, keepAttachment));
}
