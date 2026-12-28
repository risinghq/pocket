import type { Database, SqlValue } from '@rising/store';
import type { Stamp } from '../sync';
import { insertRows, markRowsSent, type Row } from './rows';

type StampRow = { updated_at: number; deleted: number };

/** How a record maps to its row, without the columns `syncedTable` writes itself. */
export type Mapping<Item, ItemRow> = {
  name: string;
  toRow: (item: Item) => ItemRow;
  fromRow: (row: ItemRow) => Item;
};

type InsertOptions = {
  /** What happens to a record whose id exists. It fails unless this says otherwise. */
  existing?: 'keep' | 'replace';

  /** The time the record is stamped with, for one that was not written just now. */
  updatedAt?: number;

  /** Whether the next sync sends it. */
  dirty?: boolean;
};

export type SyncedTable<Item extends object, ItemRow> = ReturnType<
  typeof syncedTable<Item, ItemRow & RowWithId>
>;

type RowWithId = Row & { id: string };

/**
 * A table of records that sync. Every row also holds `updated_at`, `deleted`
 * and `dirty`.
 *
 * Reads skip deleted records. Every write stamps the record with `now` and
 * marks it dirty, so the next sync sends it. A deletion keeps the record as a
 * tombstone, so the deletion reaches the other devices.
 */
export function syncedTable<Item extends object, ItemRow extends RowWithId>(
  db: Database,
  now: () => number,
  { name, toRow, fromRow }: Mapping<Item, ItemRow>
) {
  /** The records `rest` keeps, in its order: `AND …` conditions, then `ORDER BY`. */
  async function select(rest: string, params: SqlValue[] = []): Promise<Item[]> {
    const rows = await db.getAllAsync<ItemRow>(
      `SELECT * FROM ${name} WHERE deleted = 0 ${rest}`,
      params
    );

    return rows.map(fromRow);
  }

  async function insert(
    items: readonly Item[],
    { existing, updatedAt = now(), dirty = true }: InsertOptions = {}
  ): Promise<void> {
    const rows = items.map((item) => ({
      ...toRow(item),
      updated_at: updatedAt,
      deleted: 0,
      dirty: dirty ? 1 : 0,
    }));

    await insertRows(db, name, rows, {
      verb: existing === 'keep' ? 'INSERT OR IGNORE' : 'INSERT',
      conflict: existing === 'replace' ? overwrite(rows) : '',
    });
  }

  /** Writes the given columns of the record `id`. */
  async function update({ id, ...columns }: { id: string } & Row): Promise<void> {
    const assignments = Object.keys(columns).map((column) => `${column} = ?`);

    await db.runAsync(
      `UPDATE ${name} SET ${assignments.join(', ')}, updated_at = ?, dirty = 1 WHERE id = ?`,
      [...Object.values(columns), now(), id]
    );
  }

  async function bury(id: string): Promise<void> {
    await db.runAsync(`UPDATE ${name} SET deleted = 1, updated_at = ?, dirty = 1 WHERE id = ?`, [
      now(),
      id,
    ]);
  }

  /** The records this device changed since they were last sent, deleted ones included. */
  async function pending(): Promise<(Item & Stamp)[]> {
    const rows = await db.getAllAsync<ItemRow & StampRow>(
      `SELECT * FROM ${name} WHERE dirty = 1`,
      []
    );

    return rows.map((row) =>
      Object.assign(fromRow(row), { updatedAt: row.updated_at, deleted: row.deleted === 1 })
    );
  }

  /** A record that changed again since it was sent stays pending. */
  async function markSent(sent: readonly ({ id: string } & Stamp)[]): Promise<void> {
    await markRowsSent(
      db,
      name,
      'id',
      sent.map((record) => [record.id, record.updatedAt])
    );
  }

  /** Writes received records, each only when it is newer than the local one. */
  async function merge(received: readonly (Item & Stamp)[]): Promise<void> {
    const rows = received.map((record) => ({
      ...toRow(record),
      updated_at: record.updatedAt,
      deleted: record.deleted ? 1 : 0,
      dirty: 0,
    }));

    await insertRows(db, name, rows, {
      conflict: `${overwrite(rows)} WHERE excluded.updated_at > ${name}.updated_at`,
    });
  }

  return { select, insert, update, bury, pending, markSent, merge };
}

/** An upsert that overwrites every column with the incoming row. */
function overwrite([row = {}]: readonly Row[]): string {
  const assignments = Object.keys(row)
    .filter((column) => column !== 'id')
    .map((column) => `${column} = excluded.${column}`);

  return `ON CONFLICT (id) DO UPDATE SET ${assignments.join(', ')}`;
}
