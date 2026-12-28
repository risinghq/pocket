import { prepareDatabase, type Database } from '@rising/store';
import type { Budget, Settings, Transaction } from '../model';
import { budgetId } from '../sync';
import { budgetMapping, budgetStore } from './budgets';
import { categoryMapping, categoryStore } from './categories';
import { migrations } from './migrations';
import { recurringMapping, recurringStore } from './recurring';
import { settingsStore, settingsSync } from './settings';
import { syncedTable } from './syncedTable';
import { syncStore } from './syncStore';
import { transactionMapping, transactionStore } from './transactions';

/** Records written in one go by an import. */
export type ImportRecords = {
  transactions: Transaction[];
  budgets: Budget[];
  settings: Partial<Settings>;
};

export type StoreOptions = {
  /** Makes the id of a new record; the app passes `expo-crypto`'s `randomUUID`. */
  newId: () => string;

  /** The time a write is stamped with, in epoch milliseconds. */
  now?: () => number;
};

export type Store = Awaited<ReturnType<typeof openStore>>;

/** Prepares the database and returns the reads and writes the app uses. */
export async function openStore(db: Database, { newId, now = Date.now }: StoreOptions) {
  await prepareDatabase(db, migrations);

  const categoryTable = syncedTable(db, now, categoryMapping);
  const transactionTable = syncedTable(db, now, transactionMapping);
  const budgetTable = syncedTable(db, now, budgetMapping);
  const recurringTable = syncedTable(db, now, recurringMapping);

  const categories = categoryStore(db, categoryTable, newId);
  const settings = settingsStore(db, now);

  /**
   * Writes imported records with the default categories in one transaction.
   * A record whose id or category budget already exists is skipped, so an
   * import that ran before can run again.
   */
  async function importRecords(records: ImportRecords): Promise<void> {
    const budgets = records.budgets.map((budget) => ({
      ...budget,
      id: budgetId(budget.categoryId),
    }));

    await db.withTransactionAsync(async () => {
      await categories.seedCategories();

      await transactionTable.insert(records.transactions, { existing: 'keep' });
      await budgetTable.insert(budgets, { existing: 'keep' });

      await settings.updateSettings(records.settings);
    });
  }

  /** Deletes every record and setting, and forgets the sync position. */
  async function eraseAll(): Promise<void> {
    await db.withTransactionAsync(async () => {
      await db.execAsync(
        `DELETE FROM budgets; DELETE FROM transactions; DELETE FROM recurring;
         DELETE FROM categories; DELETE FROM settings; DELETE FROM sync;`
      );
    });
  }

  return {
    ...categories,
    ...transactionStore(transactionTable, newId),
    ...budgetStore(budgetTable),
    ...recurringStore(db, recurringTable, transactionTable, { newId, now }),
    ...settings,
    ...syncStore(db, {
      categories: categoryTable,
      transactions: transactionTable,
      budgets: budgetTable,
      recurring: recurringTable,
      settings: settingsSync(db),
    }),
    importRecords,
    eraseAll,
  };
}
