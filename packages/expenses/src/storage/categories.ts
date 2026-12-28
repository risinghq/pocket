import type { Database } from '@rising/store';
import { defaultCategories } from '../categories';
import type { Category, Kind } from '../model';
import type { Mapping, SyncedTable } from './syncedTable';

type CategoryRow = {
  id: string;
  name: string;
  emoji: string;
  color: string;
  kind: Kind;
  position: number;
  archived: number;
};

export type NewCategory = Pick<Category, 'name' | 'emoji' | 'color' | 'kind'>;

export const categoryMapping: Mapping<Category, CategoryRow> = {
  name: 'categories',

  toRow: (category) => ({
    id: category.id,
    name: category.name,
    emoji: category.emoji,
    color: category.color,
    kind: category.kind,
    position: category.position,
    archived: category.archived ? 1 : 0,
  }),

  fromRow: (row) => ({
    id: row.id,
    name: row.name,
    emoji: row.emoji,
    color: row.color,
    kind: row.kind,
    position: row.position,
    archived: row.archived === 1,
  }),
};

export function categoryStore(
  db: Database,
  table: SyncedTable<Category, CategoryRow>,
  newId: () => string
) {
  async function categories({ archived = false } = {}): Promise<Category[]> {
    return table.select(`${archived ? '' : 'AND archived = 0'} ORDER BY position, id`);
  }

  async function addCategory(input: NewCategory): Promise<Category> {
    const row = await db.getFirstAsync<{ next: number }>(
      'SELECT ifnull(max(position) + 1, 0) AS next FROM categories',
      []
    );
    const category: Category = { ...input, id: newId(), position: row?.next ?? 0, archived: false };

    await table.insert([category]);

    return category;
  }

  async function updateCategory(category: Category): Promise<void> {
    await table.update(categoryMapping.toRow(category));
  }

  /**
   * Adds the default categories when there are none. Every device seeds the
   * same ids, so the defaults are not sent until someone edits them.
   */
  async function seedCategories(): Promise<void> {
    const row = await db.getFirstAsync<{ count: number }>(
      'SELECT count(*) AS count FROM categories',
      []
    );
    if ((row?.count ?? 0) > 0) return;

    await table.insert(defaultCategories, { updatedAt: 0, dirty: false });
  }

  return { categories, addCategory, updateCategory, seedCategories };
}
