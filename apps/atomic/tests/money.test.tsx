import { describe, expect, it, jest } from '@jest/globals';
import { screen, userEvent } from '@testing-library/react-native';
import { useState } from 'react';
import { Text } from 'react-native';
import { Amount } from '../src/money/Amount';
import { applyKey } from '../src/money/amountInput';
import { BudgetCard } from '../src/money/BudgetCard';
import { BudgetMeter } from '../src/money/BudgetMeter';
import { CategoryPicker } from '../src/money/CategoryPicker';
import { NumberPad } from '../src/money/NumberPad';
import { TransactionRow } from '../src/money/TransactionRow';
import { renderThemed as render } from './render';

describe('Amount', () => {
  it('reads a signed income with its symbol', async () => {
    await render(<Amount value={12.7} tone="income" sign="always" />);

    expect(screen.getByLabelText('+S/ 12.70')).toBeOnTheScreen();
  });

  it('reads a large amount as one value', async () => {
    await render(<Amount value={-137.45} variant="display" />);

    expect(screen.getByLabelText('-S/ 137.45')).toBeOnTheScreen();
  });
});

function AmountEntry({ onSave }: { onSave: (text: string) => void }) {
  const [text, setText] = useState('');

  return (
    <>
      <Text>{text || '0'}</Text>
      <NumberPad
        decimalSeparator=","
        onKey={(key) => setText((current) => applyKey(current, key))}
        onConfirm={() => onSave(text)}
        canConfirm={text !== ''}
      />
    </>
  );
}

describe('NumberPad', () => {
  it('types an amount with the local separator and saves it', async () => {
    const user = userEvent.setup();
    const onSave = jest.fn();
    await render(<AmountEntry onSave={onSave} />);

    await user.press(screen.getByRole('button', { name: '7' }));
    await user.press(screen.getByRole('button', { name: ',' }));
    await user.press(screen.getByRole('button', { name: '5' }));

    expect(screen.getByText('7.5')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Confirmar' }));

    expect(onSave).toHaveBeenCalledWith('7.5');
  });

  it('cannot confirm before an amount is typed', async () => {
    const user = userEvent.setup();
    const onSave = jest.fn();
    await render(<AmountEntry onSave={onSave} />);
    const confirm = screen.getByRole('button', { name: 'Confirmar' });

    await user.press(confirm);

    expect(confirm).toBeDisabled();
    expect(onSave).not.toHaveBeenCalled();
  });
});

const categories = [
  { id: 'food', name: 'Comida', emoji: '🍜', color: '#FF9F43' },
  { id: 'taxi', name: 'Taxi', emoji: '🚕', color: '#FDCC41' },
  { id: 'home', name: 'Casa', emoji: '🏠', color: '#4F8EF7' },
];

function CategoryField() {
  const [selected, setSelected] = useState('taxi');

  return <CategoryPicker categories={categories} selected={selected} onSelect={setSelected} />;
}

describe('CategoryPicker', () => {
  it('moves the check to the pressed category', async () => {
    const user = userEvent.setup();
    await render(<CategoryField />);
    expect(screen.getByRole('radio', { name: 'Taxi' })).toBeChecked();

    await user.press(screen.getByRole('radio', { name: 'Casa' }));

    expect(screen.getByRole('radio', { name: 'Casa' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Taxi' })).not.toBeChecked();
  });
});

describe('BudgetMeter', () => {
  it('reports the filled share, capped at the whole bar', async () => {
    await render(
      <BudgetMeter
        label="General"
        segments={[
          { key: 'a', share: 0.5, color: '#FF9F43' },
          { key: 'b', share: 0.7, color: '#4F8EF7' },
        ]}
      />
    );

    expect(screen.getByRole('progressbar', { name: 'General' })).toHaveAccessibilityValue({
      now: 100,
    });
  });
});

describe('BudgetCard', () => {
  it('shows what is left', async () => {
    await render(<BudgetCard name="Comida" emoji="🍜" color="#FF9F43" spent={60} amount={100} />);

    expect(screen.getByLabelText('S/ 40.00')).toBeOnTheScreen();
    expect(screen.getByText('restante')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Excedido')).not.toBeOnTheScreen();
  });

  it('warns how far over the budget is', async () => {
    await render(<BudgetCard name="Ocio" emoji="🎬" color="#FF6B5E" spent={130} amount={100} />);

    expect(screen.getByLabelText('S/ 30.00')).toBeOnTheScreen();
    expect(screen.getByText('excedido')).toBeOnTheScreen();
    expect(screen.getByLabelText('Excedido')).toBeOnTheScreen();
  });
});

describe('TransactionRow', () => {
  it('stays pressable with only a long-press handler', async () => {
    await render(
      <>
        <TransactionRow
          title="Taxi"
          emoji="🚕"
          color="#FDCC41"
          amount={-5.8}
          onLongPress={() => {}}
        />
        <TransactionRow title="Bus" emoji="🚌" color="#FDCC41" amount={-1.5} />
      </>
    );

    expect(screen.getByRole('button', { name: 'Taxi' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Bus' })).toBeDisabled();
  });
});
