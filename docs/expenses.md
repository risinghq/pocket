# Expenses

`@rising/expenses` holds the expense model, its totals and its SQLite store.
atomic keeps its data in it, and the Worker takes the sync types from it. It is
plain TypeScript and imports nothing from Expo or React Native, so its tests run
in Node. Periods and repeats come from [`@rising/dates`](dates.md), and the
database from [`@rising/store`](store.md).

## Model

| Type          | Holds                                                                                                                                                                                                       |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Category`    | A name, an emoji and a `#RRGGBB` color, for expenses or income. `position` orders the pickers. An archived one leaves them.                                                                                 |
| `Transaction` | A positive `amount` in cents, its `kind`, a category, a note and `at` in epoch milliseconds.                                                                                                                |
| `Budget`      | An amount per `week` or `month`, for one category or, with a null `categoryId`, for every expense.                                                                                                          |
| `Recurring`   | A transaction to record on `start` and again every `day`, `week`, `month` or `year` after it.                                                                                                               |
| `Settings`    | The first day of the week, the currency code, whether onboarding is done, which haptics play (`off`, `essential` or `all`) and whether the app lock is on. `defaultSettings` fills in what was never saved. |

Money is a whole number of cents everywhere. `parseCents` reads what the number
pad typed, and `fromCents` gives the value `Amount` displays. `toCents` exists
only to convert old float amounts.

`defaultCategories` is the list a new install starts with. Their ids are the
ones the old AsyncStorage app stored, so imported transactions keep their
category.

## Totals

`totalIn`, `totalsByCategory` and `totalsByBucket` sum transactions inside a
span. `budgetStatus` gives a budget's spent, left, share and the elapsed part of
its current period, which the budget meter draws as its pace tick.

## Recurring transactions

A rule's occurrences fall on the days [`@rising/dates`](dates.md#repeats) gives
for its `start` and `every`. `addRecurring` saves a rule and records the
occurrences already due, so a rule that starts now records its first transaction
at once. `applyRecurring` records every occurrence due by `now` and returns how
many it recorded. The app calls it before each snapshot load.

- An occurrence is a plain transaction with the id
  `occurrenceId(ruleId, index)`. Two devices that record the same occurrence
  write the same record, so sync merges them.
- The store keeps `applied`, the number of occurrences this device has recorded,
  in a column that never syncs. An occurrence is inserted only when its id is
  new and stamped with the rule's `updated_at`, so an edit or a deletion of it
  is newer and wins over another device's copy.
- `updateRecurring` changes the kind, amount, category and note. `start` and
  `every` never change, because they fix the occurrence ids.
- `deleteRecurring` stops future occurrences. The recorded ones stay.

## Store

`openStore(db, { newId })` prepares the database and returns the reads and
writes. The app passes an `expo-sqlite` database and `expo-crypto`'s
`randomUUID`:

```ts
import { openDatabaseAsync } from 'expo-sqlite';
import { randomUUID } from 'expo-crypto';
import { openStore } from '@rising/expenses';

const store = await openStore(await openDatabaseAsync('atomic.db'), {
  newId: randomUUID,
});
```

Each subject has its own file in [`storage/`](../packages/expenses/src/storage):
categories, transactions, budgets, recurring rules, settings and sync. The
records that sync share
[`syncedTable.ts`](../packages/expenses/src/storage/syncedTable.ts), which owns
the columns described under [Sync](#sync), and `store.ts` puts the parts
together.

The schema enforces what the types promise: a positive amount, a known category
and one budget per category plus one overall. `setBudget` replaces the budget
the category had. Bulk writes go out as multi-row inserts of up to 500 rows.

### Sync

Every category, transaction, budget, recurring and setting row carries
`updated_at`, the time of its last write, and `dirty`, set until a sync sends
it. Records also carry `deleted`: a deletion keeps the row as a tombstone, so it
reaches the other devices, and every read skips it. `now` in the store options
sets the clock; it defaults to `Date.now`.

A sync runs three calls ([`sync.ts`](../packages/expenses/src/sync.ts) holds the
types):

```ts
const pushed = await store.pendingChanges();
const { pulled, cursor } = await server.sync(await store.syncCursor(), pushed);

await store.completeSync({ pushed, pulled, cursor });
```

- `pendingChanges` returns the dirty records. Of the settings, only
  `syncedSettings` (`currency` and `weekStart`) leave the device.
- `completeSync` runs in one transaction. It clears `dirty` on each sent record
  that was not written again during the sync, writes each received record only
  when its `updated_at` is newer than the local one, and saves the cursor.
- The default categories are seeded with `updated_at` 0 and are not dirty: every
  device has them, so they travel only after an edit.
- A budget's id is `budgetId(categoryId)`, so two devices that set the budget of
  one category write the same record.
- `eraseAll` deletes the rows outright and forgets the cursor.
- `forgetSync` marks every row dirty and forgets the cursor, so the next account
  the device signs in to receives everything it holds.

### Migrations

[`migrations.ts`](../packages/expenses/src/storage/migrations.ts) lists the
schema's versions. See [how migrations run](store.md#migrations) before you add
one.

### The AsyncStorage import

The first version of the app kept its data in AsyncStorage under `user`,
`transactions` and `budgetCategories`. On start, the app calls
`importLegacy(store, AsyncStorage)`:

1. It reads the three keys and converts them: float amounts become cents, an
   unknown category becomes Otros, and each budget becomes a monthly one. A
   record it cannot read is dropped.
2. It writes the records and the default categories in one transaction.
3. It deletes the three keys, so the store is the only copy.

Deleting the keys, not setting a flag, is what stops a second import: erasing
the data clears the settings, and a flag stored there would bring the old data
back. The import skips records the store already has, so an import that stopped
before step 3 runs again safely.
