import type { Database, SqlValue } from '@rising/store';

export type Row = Record<string, SqlValue>;

// SQLite binds at most 32766 values in one statement. Rows here have at most
// eleven columns, so 500 rows stay well under it.
const ROWS_PER_STATEMENT = 500;

/**
 * Inserts rows that share their columns, in as few statements as the
 * bound-value limit allows. The statements go out together; one connection runs
 * them in order.
 */
export async function insertRows(
  db: Database,
  table: string,
  rows: readonly Row[],
  { verb = 'INSERT', conflict = '' }: { verb?: string; conflict?: string } = {}
): Promise<void> {
  const [first] = rows;
  if (!first) return;

  const columns = Object.keys(first);
  const values = `(${columns.map(() => '?').join(', ')})`;

  await Promise.all(
    chunk(rows, ROWS_PER_STATEMENT).map((part) =>
      db.runAsync(
        `${verb} INTO ${table} (${columns.join(', ')}) VALUES ${part.map(() => values).join(', ')}
         ${conflict}`,
        part.flatMap((row) => Object.values(row))
      )
    )
  );
}

/** Clears `dirty` on each `[key, updatedAt]` pair that still holds that stamp. */
export async function markRowsSent(
  db: Database,
  table: string,
  key: string,
  sent: readonly [string, number][]
): Promise<void> {
  await Promise.all(
    chunk(sent, ROWS_PER_STATEMENT).map((part) =>
      db.runAsync(
        `UPDATE ${table} SET dirty = 0
         WHERE (${key}, updated_at) IN (VALUES ${part.map(() => '(?, ?)').join(', ')})`,
        part.flat()
      )
    )
  );
}

function chunk<T>(items: readonly T[], size: number): T[][] {
  const parts: T[][] = [];

  for (let start = 0; start < items.length; start += size) {
    parts.push(items.slice(start, start + size));
  }

  return parts;
}
