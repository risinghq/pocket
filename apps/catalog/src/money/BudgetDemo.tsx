import { space } from '@rising/ui';
import { BudgetCard, BudgetSummaryCard } from '@rising/ui/money';
import { StyleSheet, View } from 'react-native';
import { Demo } from '../Demo';
import { food, fun, transport } from './categories';

const budgets = [
  { ...food, spent: 186.4, amount: 400 },
  { ...transport, spent: 142, amount: 180 },
  { ...fun, spent: 131.5, amount: 120 },
];

const total = budgets.reduce((sum, budget) => sum + budget.amount, 0);
const spent = budgets.reduce((sum, budget) => sum + budget.spent, 0);

const DAYS_LEFT = 5;
const MONTH_DAYS = 30;
const tick = (MONTH_DAYS - DAYS_LEFT) / MONTH_DAYS;

export function BudgetDemo() {
  return (
    <Demo title="Presupuestos">
      <BudgetSummaryCard
        trailing="Noviembre"
        spent={spent}
        amount={total}
        tick={tick}
        segments={budgets.map((budget) => ({
          key: budget.id,
          share: budget.spent / total,
          color: budget.color,
        }))}
        status={`Gastaste S/ ${spent.toFixed(2)} de S/ ${total} · se renueva en ${DAYS_LEFT} días`}
      />
      <View style={styles.cards}>
        {budgets.map(({ id, ...budget }) => (
          <BudgetCard key={id} {...budget} tick={tick} status={budgetStatus(budget)} />
        ))}
      </View>
    </Demo>
  );
}

function budgetStatus(budget: { spent: number; amount: number }): string {
  const left = budget.amount - budget.spent;
  if (left < 0) return `Se renueva en ${DAYS_LEFT} días`;

  return `S/ ${(left / DAYS_LEFT).toFixed(2)} por día`;
}

const styles = StyleSheet.create({
  cards: { gap: space.md },
});
