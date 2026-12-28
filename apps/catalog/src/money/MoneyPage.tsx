import { BudgetDemo } from './BudgetDemo';
import { CategoryDemo } from './CategoryDemo';
import { EntryDemo } from './EntryDemo';
import { LogDemo } from './LogDemo';

export function MoneyPage() {
  return (
    <>
      <LogDemo />
      <EntryDemo />
      <CategoryDemo />
      <BudgetDemo />
    </>
  );
}
