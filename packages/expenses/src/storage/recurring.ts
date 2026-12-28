import { occurrenceAt, occurrencesDue, type Every } from '@rising/dates';
import type { Database } from '@rising/store';
import type { Kind, Recurring, Transaction } from '../model';
import type { Mapping, SyncedTable } from './syncedTable';
import type { TransactionRow } from './transactions';

type RecurringRow = {
  id: string;
  kind: Kind;
  amount: number;
  category_id: string;
  note: string;
  every: Every;
  start: number;
};

/** What only this device knows of a rule: how many occurrences it recorded. */
type Progress = { applied: number; updated_at: number };

export type NewRecurring = Omit<Recurring, 'id'>;

export const recurringMapping: Mapping<Recurring, RecurringRow> = {
  name: 'recurring',

  toRow: (rule) => ({
    id: rule.id,
    kind: rule.kind,
    amount: rule.amount,
    category_id: rule.categoryId,
    note: rule.note,
    every: rule.every,
    start: rule.start,
  }),

  fromRow: (row) => ({
    id: row.id,
    kind: row.kind,
    amount: row.amount,
    categoryId: row.category_id,
    note: row.note,
    every: row.every,
    start: row.start,
  }),
};

export function recurringStore(
  db: Database,
  table: SyncedTable<Recurring, RecurringRow>,
  transactions: SyncedTable<Transaction, TransactionRow>,
  { newId, now }: { newId: () => string; now: () => number }
) {
  /** Recurring transactions, by their first occurrence. */
  async function recurring(): Promise<Recurring[]> {
    return table.select('ORDER BY start, id');
  }

  /** Saves a recurring transaction and records the occurrences already due. */
  async function addRecurring(input: NewRecurring): Promise<Recurring> {
    const rule: Recurring = { ...input, id: newId() };

    await table.insert([rule]);
    await applyRecurring();

    return rule;
  }

  /**
   * Changes the amount, category or note of the occurrences still to come.
   * `start` and `every` never change, because they fix the occurrence ids.
   */
  async function updateRecurring(rule: Recurring): Promise<void> {
    await table.update({
      id: rule.id,
      kind: rule.kind,
      amount: rule.amount,
      category_id: rule.categoryId,
      note: rule.note,
    });
  }

  /** Stops a recurring transaction. The occurrences it recorded stay. */
  async function deleteRecurring(id: string): Promise<void> {
    await table.bury(id);
  }

  /**
   * Records every occurrence due by now as a transaction, and returns how
   * many it recorded.
   *
   * An occurrence carries its rule's stamp, so an edit or a deletion of it
   * wins over the copy another device records, and that copy wins over
   * nothing. A deleted occurrence keeps its tombstone and is not recorded
   * again.
   */
  async function applyRecurring(): Promise<number> {
    const at = now();
    let recorded = 0;

    await db.withTransactionAsync(async () => {
      const rows = await db.getAllAsync<RecurringRow & Progress>(
        'SELECT * FROM recurring WHERE deleted = 0',
        []
      );

      for (const row of rows) {
        const rule = recurringMapping.fromRow(row);
        const due = occurrencesDue(rule, row.applied, at);

        if (due.length === 0) continue;

        // oxlint-disable-next-line no-await-in-loop -- one connection runs the writes in order anyway.
        await transactions.insert(
          due.map((index) => occurrenceOf(rule, index)),
          { existing: 'keep', updatedAt: row.updated_at }
        );
        // oxlint-disable-next-line no-await-in-loop
        await db.runAsync('UPDATE recurring SET applied = ? WHERE id = ?', [
          row.applied + due.length,
          rule.id,
        ]);

        recorded += due.length;
      }
    });

    return recorded;
  }

  return { recurring, addRecurring, updateRecurring, deleteRecurring, applyRecurring };
}

/**
 * The transaction a rule records for its occurrence `index`. Every device
 * derives the same id, so two devices that record it write the same transaction.
 */
function occurrenceOf(rule: Recurring, index: number): Transaction {
  return {
    id: `repeat:${rule.id}:${index}`,
    kind: rule.kind,
    amount: rule.amount,
    categoryId: rule.categoryId,
    note: rule.note,
    at: occurrenceAt(rule.start, rule.every, index),
  };
}
