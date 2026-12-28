import type { Database } from './database';

/**
 * The settings saved in the app's `settings (key, value)` table, where a value
 * is JSON. `defaults` fills in what was never saved, and names the settings the
 * app has: a stored key it no longer knows is left out.
 */
export async function readSettings<T extends object>(db: Database, defaults: T): Promise<T> {
  const rows = await db.getAllAsync<{ key: string; value: string }>(
    'SELECT key, value FROM settings',
    []
  );
  const saved = rows
    .filter((row) => row.key in defaults)
    .map((row) => [row.key, JSON.parse(row.value)]);

  return { ...defaults, ...Object.fromEntries(saved) };
}

/** Saves the settings in `change`, all of them or none. */
export async function writeSettings(db: Database, change: object): Promise<void> {
  await db.withTransactionAsync(async () => {
    for (const [key, value] of Object.entries(change)) {
      if (value === undefined) continue;

      // oxlint-disable-next-line no-await-in-loop -- the writes share one transaction.
      await db.runAsync(
        `INSERT INTO settings (key, value) VALUES (?, ?)
         ON CONFLICT (key) DO UPDATE SET value = excluded.value`,
        [key, JSON.stringify(value)]
      );
    }
  });
}
