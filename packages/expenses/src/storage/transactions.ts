import type { Span } from '@rising/dates';
import type { Kind, Transaction } from '../model';
import type { Mapping, SyncedTable } from './syncedTable';

export type TransactionRow = {
  id: string;
  kind: Kind;
  amount: number;
  category_id: string;
  note: string;
  at: number;
};

export type NewTransaction = Omit<Transaction, 'id'>;

export const transactionMapping: Mapping<Transaction, TransactionRow> = {
  name: 'transactions',

  toRow: (transaction) => ({
    id: transaction.id,
    kind: transaction.kind,
    amount: transaction.amount,
    category_id: transaction.categoryId,
    note: transaction.note,
    at: transaction.at,
  }),

  fromRow: (row) => ({
    id: row.id,
    kind: row.kind,
    amount: row.amount,
    categoryId: row.category_id,
    note: row.note,
    at: row.at,
  }),
};

export function transactionStore(
  table: SyncedTable<Transaction, TransactionRow>,
  newId: () => string
) {
  /** Transactions inside the span, or all of them, newest first. */
  async function transactions(span?: Span): Promise<Transaction[]> {
    const order = 'ORDER BY at DESC, id';
    if (!span) return table.select(order);

    return table.select(`AND at >= ? AND at < ? ${order}`, [
      span.start.getTime(),
      span.end.getTime(),
    ]);
  }

  async function addTransaction(input: NewTransaction): Promise<Transaction> {
    const transaction: Transaction = { ...input, id: newId() };

    await table.insert([transaction]);

    return transaction;
  }

  async function updateTransaction(transaction: Transaction): Promise<void> {
    await table.update(transactionMapping.toRow(transaction));
  }

  async function deleteTransaction(id: string): Promise<void> {
    await table.bury(id);
  }

  return { transactions, addTransaction, updateTransaction, deleteTransaction };
}
