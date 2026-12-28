import { prepareDatabase, type Database } from '@rising/store';

export interface Note {
  id: string;
  text: string;
  createdAt: number;
}

// Each entry moves the schema one version forward. Append; never edit an entry
// that has shipped, because installed databases have already run it.
export const migrations: readonly string[] = [
  `
  CREATE TABLE notes (
    id TEXT PRIMARY KEY NOT NULL,
    text TEXT NOT NULL,
    createdAt INTEGER NOT NULL
  );
  `,
];

export interface StoreOptions {
  newId: () => string;
  now?: () => number;
}

export async function openStore(db: Database, { newId, now = Date.now }: StoreOptions) {
  await prepareDatabase(db, migrations);

  /** Every note, newest first. */
  function notes(): Promise<Note[]> {
    return db.getAllAsync<Note>(
      'SELECT id, text, createdAt FROM notes ORDER BY createdAt DESC, id DESC',
      []
    );
  }

  async function addNote(text: string): Promise<void> {
    await db.runAsync('INSERT INTO notes (id, text, createdAt) VALUES (?, ?, ?)', [
      newId(),
      text,
      now(),
    ]);
  }

  return { notes, addNote };
}

export type Store = Awaited<ReturnType<typeof openStore>>;
