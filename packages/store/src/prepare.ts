import type { Database } from './database';

/**
 * Sets the connection up and brings the schema to the last of `migrations`.
 * SQLite's `user_version` holds how many of them have run, so the list only
 * ever grows at its end.
 */
export async function prepareDatabase(db: Database, migrations: readonly string[]): Promise<void> {
  // A connection starts with foreign keys off, and the pragma does nothing
  // inside a transaction, so it is set here before any migration runs.
  await db.execAsync('PRAGMA foreign_keys = ON');

  // WAL syncs the disk at checkpoints instead of twice per commit, and NORMAL
  // keeps every commit across an app crash.
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL');

  await migrate(db, migrations);
}

async function migrate(db: Database, migrations: readonly string[]): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version', []);
  const current = row?.user_version ?? 0;

  for (let version = current; version < migrations.length; version += 1) {
    // oxlint-disable-next-line no-await-in-loop -- each migration builds on the schema the last one left.
    await db.withTransactionAsync(async () => {
      await db.execAsync(migrations[version] ?? '');
      await db.execAsync(`PRAGMA user_version = ${version + 1}`);
    });
  }
}
