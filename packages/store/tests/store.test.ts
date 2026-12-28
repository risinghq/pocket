import { beforeEach, describe, expect, it } from 'vitest';
import { prepareDatabase, readSettings, writeSettings, type Database } from '../src';
import { memoryDatabase } from '../testing/memory-database';

const settingsTable = 'CREATE TABLE settings (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL)';

let db: Database;

beforeEach(() => {
  db = memoryDatabase();
});

describe('prepareDatabase', () => {
  it('runs only the migrations a database has not run yet', async () => {
    await prepareDatabase(db, [settingsTable]);
    await writeSettings(db, { name: 'Ana' });

    await prepareDatabase(db, [settingsTable, 'ALTER TABLE settings ADD COLUMN note TEXT']);

    expect(await db.getAllAsync('SELECT key, value, note FROM settings', [])).toEqual([
      { key: 'name', value: '"Ana"', note: null },
    ]);
  });

  it('leaves the schema at the last migration that worked', async () => {
    const broken = 'CREATE TABLE half (id TEXT); CREATE TABLE settings (id TEXT)';

    await expect(prepareDatabase(db, [settingsTable, broken])).rejects.toThrow();

    expect(await db.getFirstAsync('PRAGMA user_version', [])).toEqual({ user_version: 1 });
    expect(
      await db.getFirstAsync("SELECT name FROM sqlite_master WHERE name = 'half'", [])
    ).toBeNull();
  });
});

describe('settings', () => {
  const defaults = { minutes: 5, focus: 'read' as string | null, sound: true };

  beforeEach(() => prepareDatabase(db, [settingsTable]));

  it('fills in what was never saved and keeps a saved null', async () => {
    await writeSettings(db, { minutes: 10, focus: null, sound: undefined });

    expect(await readSettings(db, defaults)).toEqual({ minutes: 10, focus: null, sound: true });
  });

  it('leaves out a saved key the app no longer has', async () => {
    await writeSettings(db, { minutes: 10, retired: 1 });

    expect(await readSettings(db, defaults)).toEqual({ ...defaults, minutes: 10 });
  });
});
