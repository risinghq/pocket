import { readSettings, type Database } from '@rising/store';
import { defaultSettings, type Settings } from '../model';
import { syncedSettings, type SettingChange } from '../sync';
import { insertRows, markRowsSent } from './rows';

type SettingRow = { key: string; value: string; updated_at: number };

export function settingsStore(db: Database, now: () => number) {
  async function settings(): Promise<Settings> {
    return readSettings(db, defaultSettings);
  }

  async function updateSettings(patch: Partial<Settings>): Promise<Settings> {
    const updatedAt = now();
    const rows = Object.entries(patch)
      .filter(([, value]) => value !== undefined)
      .map(([key, value]) => ({
        key,
        value: JSON.stringify(value),
        updated_at: updatedAt,
        dirty: 1,
      }));

    await insertRows(db, 'settings', rows, {
      conflict: `ON CONFLICT (key) DO UPDATE
        SET value = excluded.value, updated_at = excluded.updated_at, dirty = 1`,
    });

    return settings();
  }

  return { settings, updateSettings };
}

/** The part of the settings table that sync reads and writes. */
export function settingsSync(db: Database) {
  /** The shared settings this device changed since they were last sent. */
  async function pending(): Promise<SettingChange[]> {
    const rows = await db.getAllAsync<SettingRow>(
      `SELECT key, value, updated_at FROM settings
       WHERE dirty = 1 AND key IN (${syncedSettings.map(() => '?').join(', ')})`,
      [...syncedSettings]
    );

    return rows.map((row) => ({ key: row.key, value: row.value, updatedAt: row.updated_at }));
  }

  async function markSent(sent: readonly SettingChange[]): Promise<void> {
    await markRowsSent(
      db,
      'settings',
      'key',
      sent.map((setting) => [setting.key, setting.updatedAt])
    );
  }

  /** Writes received settings, each only when it is newer than the local one. */
  async function merge(received: readonly SettingChange[]): Promise<void> {
    const shared: readonly string[] = syncedSettings;
    const rows = received
      .filter((setting) => shared.includes(setting.key))
      .map((setting) => ({
        key: setting.key,
        value: setting.value,
        updated_at: setting.updatedAt,
        dirty: 0,
      }));

    await insertRows(db, 'settings', rows, {
      conflict: `ON CONFLICT (key) DO UPDATE
        SET value = excluded.value, updated_at = excluded.updated_at, dirty = 0
        WHERE excluded.updated_at > settings.updated_at`,
    });
  }

  return { pending, markSent, merge };
}
