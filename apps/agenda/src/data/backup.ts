import type { Database } from '@rising/store';
import type { Attachment, StoredAgenda } from '../calendar/model';
import { migrations, openStore, type Store } from './store';

/** SQLite's mark for whose file it is: "agnd" in ASCII. */
const applicationId = 0x61676e64;

/** Why a file cannot be restored: it is not a copy of agenda, or a later agenda made it. */
export type BackupProblem = 'foreign' | 'newer';

export class BackupError extends Error {
  constructor(readonly problem: BackupProblem) {
    super(`The backup is ${problem}.`);
  }
}

function openCopy(db: Database): Promise<Store> {
  return openStore(db, {
    newId: () => {
      throw new Error('A backup only holds rows that have an id.');
    },
  });
}

/** Each file once, however many events share it. */
function attachmentsOf({ events }: StoredAgenda): Attachment[] {
  const byId = new Map(
    events.flatMap(({ attachments }) => attachments.map((one) => [one.id, one]))
  );
  return [...byId.values()];
}

/** Writes `agenda` and its files to the empty database `db`. A file `read` gives null for is left out. */
export async function writeBackup(
  db: Database,
  agenda: StoredAgenda,
  read: (attachment: Attachment) => Promise<Uint8Array | null>
): Promise<void> {
  const copy = await openCopy(db);
  await copy.replaceAll(agenda);

  await db.execAsync(`
    CREATE TABLE backup_files (id TEXT PRIMARY KEY NOT NULL, content BLOB NOT NULL);
    PRAGMA application_id = ${applicationId};
  `);

  for (const attachment of attachmentsOf(agenda)) {
    // oxlint-disable-next-line no-await-in-loop -- one file in memory at a time.
    const content = await read(attachment);
    if (!content) continue;

    // oxlint-disable-next-line no-await-in-loop -- as above.
    await db.runAsync('INSERT INTO backup_files (id, content) VALUES (?, ?)', [
      attachment.id,
      content,
    ]);
  }
}

/** The number a pragma holds, or a `BackupError` when the file is no database at all. */
async function pragma(db: Database, name: 'application_id' | 'user_version'): Promise<number> {
  try {
    const row = await db.getFirstAsync<Record<string, number>>(`PRAGMA ${name}`, []);
    return row?.[name] ?? 0;
  } catch {
    throw new BackupError('foreign');
  }
}

/** What a backup holds. An older one is brought to today's schema first. */
export async function readBackup(db: Database): Promise<StoredAgenda> {
  if ((await pragma(db, 'application_id')) !== applicationId) throw new BackupError('foreign');
  if ((await pragma(db, 'user_version')) > migrations.length) throw new BackupError('newer');

  return (await openCopy(db)).load();
}

/** Hands each file of a backup to `keep`. */
export async function readBackupFiles(
  db: Database,
  agenda: StoredAgenda,
  keep: (attachment: Attachment, content: Uint8Array) => Promise<void>
): Promise<void> {
  for (const attachment of attachmentsOf(agenda)) {
    // oxlint-disable-next-line no-await-in-loop -- one file in memory at a time.
    const row = await db.getFirstAsync<{ content: Uint8Array }>(
      'SELECT content FROM backup_files WHERE id = ?',
      [attachment.id]
    );

    // oxlint-disable-next-line no-await-in-loop -- as above.
    if (row) await keep(attachment, row.content);
  }
}
