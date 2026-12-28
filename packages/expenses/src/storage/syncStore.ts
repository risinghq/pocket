import type { Database } from '@rising/store';
import type { Changes, SyncResult } from '../sync';

/** How sync reads and writes the records of one kind. */
type Synced<Change> = {
  pending: () => Promise<Change[]>;
  markSent: (sent: readonly Change[]) => Promise<void>;
  merge: (received: readonly Change[]) => Promise<void>;
};

export type SyncedTables = { [Name in keyof Changes]: Synced<Changes[Name][number]> };

export function syncStore(db: Database, tables: SyncedTables) {
  /** The records this device changed since they were last sent. */
  async function pendingChanges(): Promise<Changes> {
    const [categories, transactions, budgets, recurring, settings] = await Promise.all([
      tables.categories.pending(),
      tables.transactions.pending(),
      tables.budgets.pending(),
      tables.recurring.pending(),
      tables.settings.pending(),
    ]);

    return { categories, transactions, budgets, recurring, settings };
  }

  /** The server position the last sync ended at, or null before the first one. */
  async function syncCursor(): Promise<string | null> {
    const row = await db.getFirstAsync<{ value: string }>(
      "SELECT value FROM sync WHERE key = 'cursor'",
      []
    );

    return row?.value ?? null;
  }

  /**
   * Records a finished sync in one transaction. A sent record stays dirty when
   * it changed again while the sync ran. A received record replaces the local
   * one only when it is newer, so the later edit wins on every device.
   */
  async function completeSync({ pushed, pulled, cursor }: SyncResult): Promise<void> {
    await db.withTransactionAsync(async () => {
      await tables.categories.markSent(pushed.categories);
      await tables.transactions.markSent(pushed.transactions);
      await tables.budgets.markSent(pushed.budgets);
      await tables.recurring.markSent(pushed.recurring);
      await tables.settings.markSent(pushed.settings);

      // Categories go first: the other records reference them.
      await tables.categories.merge(pulled.categories);
      await tables.transactions.merge(pulled.transactions);
      await tables.budgets.merge(pulled.budgets);
      await tables.recurring.merge(pulled.recurring);
      await tables.settings.merge(pulled.settings);

      await db.runAsync(
        `INSERT INTO sync (key, value) VALUES ('cursor', ?)
         ON CONFLICT (key) DO UPDATE SET value = excluded.value`,
        [cursor]
      );
    });
  }

  /**
   * Leaves the account this device synced with: forgets the server position
   * and marks every record unsent, so the next account it syncs with receives
   * all of it.
   */
  async function forgetSync(): Promise<void> {
    await db.withTransactionAsync(async () => {
      await db.execAsync(
        `UPDATE categories SET dirty = 1; UPDATE transactions SET dirty = 1;
         UPDATE budgets SET dirty = 1; UPDATE recurring SET dirty = 1;
         UPDATE settings SET dirty = 1; DELETE FROM sync;`
      );
    });
  }

  return { pendingChanges, syncCursor, completeSync, forgetSync };
}
