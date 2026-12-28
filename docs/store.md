# Store

`@rising/store` is what every app's SQLite store starts from. It knows no app's
tables: each app keeps its own schema, reads and writes.

```ts
import {
  prepareDatabase,
  readSettings,
  writeSettings,
  type Database,
} from '@rising/store';

export async function openStore(db: Database) {
  await prepareDatabase(db, migrations);

  return {
    settings: () => readSettings(db, defaultSettings),
    updateSettings: (change: Partial<Settings>) => writeSettings(db, change),
  };
}
```

`prepareDatabase` turns on foreign keys, sets WAL journaling with
`synchronous = NORMAL` and runs the migrations.

## Migrations

An app lists one SQL script per schema version, and SQLite's `user_version`
records how many have run. Add a change as a new entry at the end. Never edit
one that has shipped: installed databases have already run it.

## Settings

`readSettings` and `writeSettings` use a table the app's first migration
creates, with one JSON value per key:

```sql
CREATE TABLE settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL)
```

The defaults fill in what was never saved, and a saved key that is not among
them is ignored. The settings of atomic sync, so [its store](expenses.md#sync)
writes them itself.

## The database

The package depends only on the `Database` interface, the five methods it calls
on expo-sqlite's `SQLiteDatabase`. A type test fails the typecheck if
expo-sqlite's database stops fitting it.

The apps' tests pass `memoryDatabase` from `@rising/store/testing`
([`memory-database.ts`](../packages/store/testing/memory-database.ts)), an
in-memory `node:sqlite` database behind the same methods, so they run real SQL.
It needs Node, so app code never imports it.
