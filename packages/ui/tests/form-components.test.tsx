import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, screen, userEvent, waitFor } from '@testing-library/react-native';
import { useState } from 'react';
import { Text } from 'react-native';
import {
  AvatarStack,
  ChipRow,
  FieldInput,
  FieldRow,
  PageSheet,
  PersonChip,
  Wheel,
  type ChipOption,
} from '../src';
import { render } from './render';

const calendars: ChipOption<string>[] = [
  { value: 'work', label: 'Trabajo' },
  { value: 'home', label: 'Familia' },
];

function CalendarChoice({ onChange }: { onChange: (value: string) => void }) {
  const [value, setValue] = useState('work');

  return (
    <ChipRow
      label="Calendario"
      options={calendars}
      value={value}
      onChange={(next) => {
        setValue(next);
        onChange(next);
      }}
    />
  );
}

describe('ChipRow', () => {
  it('moves the choice, and reports only a change', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    await render(<CalendarChoice onChange={onChange} />);

    await user.press(screen.getByRole('radio', { name: 'Trabajo' }));
    await user.press(screen.getByRole('radio', { name: 'Familia' }));

    expect(onChange.mock.calls).toEqual([['home']]);
    expect(screen.getByRole('radio', { name: 'Familia' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Trabajo' })).not.toBeChecked();
  });
});

function RepeatField() {
  const [open, setOpen] = useState(false);

  return (
    <FieldRow icon="repeat" title="No se repite" expanded={open} onPress={() => setOpen(!open)}>
      <Text>Cada semana</Text>
    </FieldRow>
  );
}

describe('FieldRow', () => {
  it('opens and closes its choices', async () => {
    const user = userEvent.setup();
    await render(<RepeatField />);
    const row = screen.getByRole('button', { name: 'No se repite' });
    expect(row).toBeCollapsed();

    await user.press(row);
    expect(row).toBeExpanded();
    expect(screen.getByText('Cada semana')).toBeOnTheScreen();

    await user.press(row);
    expect(row).toBeCollapsed();
    await waitFor(() => expect(screen.queryByText('Cada semana')).toBeNull());
  });
});

describe('FieldInput', () => {
  it('is named by its placeholder', async () => {
    const user = userEvent.setup();
    const onChangeText = jest.fn();
    await render(
      <FieldInput icon="location-outline" placeholder="Agregar lugar" onChangeText={onChangeText} />
    );

    await user.type(screen.getByLabelText('Agregar lugar'), 'Lima');

    expect(onChangeText).toHaveBeenLastCalledWith('Lima');
  });
});

const minutes = ['00', '15', '30', '45'].map((value) => ({ value, label: value }));

function MinuteWheel() {
  const [minute, setMinute] = useState('15');

  return <Wheel label="Minutos" options={minutes} value={minute} onChange={setMinute} />;
}

describe('Wheel', () => {
  it('steps with a screen reader and stops at its ends', async () => {
    await render(<MinuteWheel />);
    const wheel = screen.getByRole('adjustable', { name: 'Minutos' });
    const step = (actionName: string) =>
      fireEvent(wheel, 'accessibilityAction', { nativeEvent: { actionName } });

    await step('decrement');
    await step('decrement');
    expect(wheel).toHaveAccessibilityValue({ text: '00' });

    await step('increment');
    expect(wheel).toHaveAccessibilityValue({ text: '15' });
  });
});

describe('AvatarStack', () => {
  it('counts the people it has no room for', async () => {
    await render(<AvatarStack names={['Ana Ruiz', 'Luis Paz', 'Eva Soto', 'Raúl Díaz', 'Mar']} />);

    expect(screen.getByLabelText('Eva Soto')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Raúl Díaz')).toBeNull();
    expect(screen.getByText('+2')).toBeOnTheScreen();
  });
});

describe('PersonChip', () => {
  it('names who its button removes', async () => {
    const user = userEvent.setup();
    const onRemove = jest.fn();
    await render(<PersonChip name="Ana Ruiz" onRemove={onRemove} />);

    await user.press(screen.getByRole('button', { name: 'Quitar a Ana Ruiz' }));

    expect(onRemove).toHaveBeenCalledTimes(1);
  });
});

describe('PageSheet', () => {
  it('shows its title and closes from the header', async () => {
    const user = userEvent.setup();
    const onClose = jest.fn();
    await render(
      <PageSheet visible onClose={onClose} closeLabel="Descartar" title="Nuevo evento">
        <Text>Contenido</Text>
      </PageSheet>
    );
    expect(screen.getByRole('header', { name: 'Nuevo evento' })).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Descartar' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
