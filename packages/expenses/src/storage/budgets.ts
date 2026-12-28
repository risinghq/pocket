import type { Budget, BudgetPeriod } from '../model';
import { budgetId } from '../sync';
import type { Mapping, SyncedTable } from './syncedTable';

type BudgetRow = {
  id: string;
  category_id: string | null;
  amount: number;
  period: BudgetPeriod;
};

export type NewBudget = Omit<Budget, 'id'>;

export const budgetMapping: Mapping<Budget, BudgetRow> = {
  name: 'budgets',

  toRow: (budget) => ({
    id: budget.id,
    category_id: budget.categoryId,
    amount: budget.amount,
    period: budget.period,
  }),

  fromRow: (row) => ({
    id: row.id,
    categoryId: row.category_id,
    amount: row.amount,
    period: row.period,
  }),
};

export function budgetStore(table: SyncedTable<Budget, BudgetRow>) {
  /** The overall budget first, then one for each category that has it. */
  async function budgets(): Promise<Budget[]> {
    return table.select('ORDER BY category_id IS NOT NULL, id');
  }

  /** Sets the budget of a category, or the overall one, replacing any it had. */
  async function setBudget(input: NewBudget): Promise<Budget> {
    const budget: Budget = { ...input, id: budgetId(input.categoryId) };

    await table.insert([budget], { existing: 'replace' });

    return budget;
  }

  async function deleteBudget(id: string): Promise<void> {
    await table.bury(id);
  }

  return { budgets, setBudget, deleteBudget };
}
